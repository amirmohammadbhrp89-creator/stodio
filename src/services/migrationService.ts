import { doc, getDoc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateStableId } from '../lib/persian';
import { clampString, LIMITS, stripUndefined, validateSafeUrl } from '../lib/validation';
import { Genre, ProductionStatus, ProjectLanguage, ProjectType, VisualStyle } from '../types/studio';

export interface LegacySqliteExportBundle {
  sourceSystem?: string;
  exportedAt?: string;
  projects: Array<{
    id: string | number;
    title: string;
    description?: string;
    genre?: string;
    visual_style?: string;
    language?: string;
    project_type?: string;
    status?: string;
    archived?: boolean;
    episodes?: Array<{
      id: string | number;
      season_number?: number;
      episode_number?: number;
      title: string;
      synopsis?: string;
      duration_seconds?: number;
    }>;
    characters?: Array<{
      id: string | number;
      name: string;
      role?: string;
      age_range?: string;
      description?: string;
      personality?: string;
      appearance_description?: string;
      clothing?: string;
      voice_description?: string;
    }>;
    scenes?: Array<{
      id: string | number;
      episode_id?: string | number;
      scene_number?: number;
      title: string;
      description?: string;
      location?: string;
      time_of_day?: string;
      dialogue?: string;
      narration?: string;
      duration_seconds?: number;
      image_prompt?: string;
      video_prompt?: string;
    }>;
    assets?: Array<{
      id: string | number;
      asset_type?: string;
      title: string;
      url: string;
      provider?: string;
    }>;
  }>;
}

export interface MigrationPreviewResult {
  valid: boolean;
  errors: string[];
  counts: {
    projects: number;
    episodes: number;
    characters: number;
    scenes: number;
    assets: number;
  };
  bundle?: LegacySqliteExportBundle;
}

export interface MigrationExecutionResult {
  importedProjects: number;
  importedEpisodes: number;
  importedCharacters: number;
  importedScenes: number;
  importedAssets: number;
  verifiedProjectIds: string[];
}

const VALID_GENRES = new Set<Genre>(['fantasy', 'adventure', 'comedy', 'drama', 'mystery', 'scifi', 'educational', 'family', 'historical']);
const VALID_STYLES = new Set<VisualStyle>(['cinematic', '2d_animation', '3d_animation', 'anime', 'illustration', 'realistic']);
const VALID_TYPES = new Set<ProjectType>(['animated_film', 'animated_series', 'short_film', 'cinematic_story', 'educational_animation', 'social_media_video']);
const VALID_STATUSES = new Set<ProductionStatus>(['planning', 'scriptwriting', 'storyboarding', 'asset_generation', 'animation', 'audio_production', 'editing', 'completed']);

export function validateLegacyExportJson(rawText: string): MigrationPreviewResult {
  try {
    const parsed = JSON.parse(rawText) as LegacySqliteExportBundle;
    if (!parsed || !Array.isArray(parsed.projects) || parsed.projects.length === 0) {
      return {
        valid: false,
        errors: ['فایل JSON باید شامل آرایه غیرخالی projects باشد.'],
        counts: { projects: 0, episodes: 0, characters: 0, scenes: 0, assets: 0 },
      };
    }

    const errors: string[] = [];
    let episodes = 0;
    let characters = 0;
    let scenes = 0;
    let assets = 0;

    parsed.projects.forEach((p, idx) => {
      if (!p.title || typeof p.title !== 'string') {
        errors.push(`پروژه شماره ${idx + 1} فاقد عنوان معتبر است.`);
      }
      episodes += Array.isArray(p.episodes) ? p.episodes.length : 0;
      characters += Array.isArray(p.characters) ? p.characters.length : 0;
      scenes += Array.isArray(p.scenes) ? p.scenes.length : 0;
      assets += Array.isArray(p.assets) ? p.assets.length : 0;
    });

    return {
      valid: errors.length === 0,
      errors,
      counts: {
        projects: parsed.projects.length,
        episodes,
        characters,
        scenes,
        assets,
      },
      bundle: parsed,
    };
  } catch {
    return {
      valid: false,
      errors: ['ساختار JSON نامعتبر است.'],
      counts: { projects: 0, episodes: 0, characters: 0, scenes: 0, assets: 0 },
    };
  }
}

export async function executeLegacySqliteImport(
  ownerId: string,
  bundle: LegacySqliteExportBundle
): Promise<MigrationExecutionResult> {
  const verifiedProjectIds: string[] = [];
  let importedEpisodes = 0;
  let importedCharacters = 0;
  let importedScenes = 0;
  let importedAssets = 0;

  for (const legacyProj of bundle.projects) {
    const projectId = generateStableId('mig_proj');
    const episodeMap = new Map<string, string>();

    const genre: Genre = VALID_GENRES.has(legacyProj.genre as Genre) ? (legacyProj.genre as Genre) : 'drama';
    const visualStyle: VisualStyle = VALID_STYLES.has(legacyProj.visual_style as VisualStyle)
      ? (legacyProj.visual_style as VisualStyle)
      : 'cinematic';
    const projectType: ProjectType = VALID_TYPES.has(legacyProj.project_type as ProjectType)
      ? (legacyProj.project_type as ProjectType)
      : 'animated_film';
    const status: ProductionStatus = VALID_STATUSES.has(legacyProj.status as ProductionStatus)
      ? (legacyProj.status as ProductionStatus)
      : 'planning';
    const language: ProjectLanguage = legacyProj.language === 'en' ? 'en' : 'fa';

    const eps = Array.isArray(legacyProj.episodes) ? legacyProj.episodes : [];
    const chars = Array.isArray(legacyProj.characters) ? legacyProj.characters : [];
    const scs = Array.isArray(legacyProj.scenes) ? legacyProj.scenes : [];
    const asts = Array.isArray(legacyProj.assets) ? legacyProj.assets : [];
    const validAssets = asts
      .map((a) => ({ asset: a, safeUrl: validateSafeUrl(a.url || '') }))
      .filter((entry) => Boolean(entry.safeUrl));

    try {
      // Create parent project document FIRST so Firestore isProjectOwner(projectId) passes for subcollection writes
      await setDoc(
        doc(db, 'projects', projectId),
        stripUndefined({
          id: projectId,
          ownerId,
          title: clampString(legacyProj.title, LIMITS.TITLE_MAX) || 'پروژه منتقل‌شده',
          description: clampString(legacyProj.description || '', LIMITS.DESC_MAX),
          genre,
          visualStyle,
          language,
          projectType,
          status,
          archived: Boolean(legacyProj.archived),
          episodeCount: eps.length,
          characterCount: chars.length,
          sceneCount: scs.length,
          assetCount: validAssets.length,
          legacySqliteId: String(legacyProj.id ?? ''),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      const subOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

      eps.forEach((ep, idx) => {
        const epId = generateStableId('mig_ep');
        episodeMap.set(String(ep.id), epId);
        importedEpisodes += 1;
        const ref = doc(db, 'projects', projectId, 'episodes', epId);
        const payload = {
          id: epId,
          ownerId,
          projectId,
          seasonNumber: Math.max(1, Math.min(100, Math.round(Number(ep.season_number || 1)))),
          episodeNumber: Math.max(1, Math.min(1000, Math.round(Number(ep.episode_number || idx + 1)))),
          title: clampString(ep.title || `اپیزود ${idx + 1}`, LIMITS.TITLE_MAX),
          synopsis: clampString(ep.synopsis || '', LIMITS.SYNOPSIS_MAX),
          status: 'planning',
          durationSeconds: Math.max(0, Math.round(Number(ep.duration_seconds || 60))),
          legacySqliteId: String(ep.id ?? ''),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        subOps.push((batch) => batch.set(ref, payload));
      });

      chars.forEach((c) => {
        const charId = generateStableId('mig_chr');
        importedCharacters += 1;
        const ref = doc(db, 'projects', projectId, 'characters', charId);
        const payload = stripUndefined({
          id: charId,
          ownerId,
          projectId,
          name: clampString(c.name, LIMITS.CHAR_NAME_MAX) || 'شخصیت',
          role: clampString(c.role || 'شخصیت', LIMITS.CHAR_ROLE_MAX),
          ageRange: c.age_range ? clampString(c.age_range, 60) : undefined,
          description: clampString(c.description || '', 2500),
          personality: clampString(c.personality || '', 1500),
          appearanceDescription: clampString(c.appearance_description || '', 2500),
          clothing: clampString(c.clothing || '', 1500),
          voiceDescription: clampString(c.voice_description || '', 1000),
          consistencyAnchorPrompt: clampString(
            [c.appearance_description, c.clothing].filter(Boolean).join(', '),
            2500
          ),
          referenceImageUrls: [],
          legacySqliteId: String(c.id ?? ''),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        subOps.push((batch) => batch.set(ref, payload));
      });

      scs.forEach((s, idx) => {
        const sceneId = generateStableId('mig_scn');
        importedScenes += 1;
        const mappedEpId = s.episode_id !== undefined ? episodeMap.get(String(s.episode_id)) : undefined;
        const ref = doc(db, 'projects', projectId, 'scenes', sceneId);
        const payload = stripUndefined({
          id: sceneId,
          ownerId,
          projectId,
          episodeId: mappedEpId,
          sceneNumber: Math.max(1, Math.round(Number(s.scene_number || idx + 1))),
          orderIndex: idx,
          title: clampString(s.title || `صحنه ${idx + 1}`, LIMITS.SCENE_TITLE_MAX),
          description: clampString(s.description || '', LIMITS.SCENE_DESC_MAX),
          location: clampString(s.location || 'نامشخص', 200),
          timeOfDay: clampString(s.time_of_day || 'روز', 80),
          characterIds: [],
          dialogue: s.dialogue ? clampString(s.dialogue, 6000) : undefined,
          narration: s.narration ? clampString(s.narration, 4000) : undefined,
          durationSeconds: Math.max(1, Math.min(3600, Math.round(Number(s.duration_seconds || 8)))),
          imagePrompt: s.image_prompt ? clampString(s.image_prompt, LIMITS.PROMPT_MAX) : undefined,
          videoPrompt: s.video_prompt ? clampString(s.video_prompt, LIMITS.PROMPT_MAX) : undefined,
          legacySqliteId: String(s.id ?? ''),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        subOps.push((batch) => batch.set(ref, payload));
      });

      validAssets.forEach(({ asset: a, safeUrl }) => {
        const astId = generateStableId('mig_ast');
        importedAssets += 1;
        const ref = doc(db, 'projects', projectId, 'assets', astId);
        const payload = {
          id: astId,
          ownerId,
          projectId,
          assetType: ['image', 'video', 'audio', 'storyboard', 'script', 'export'].includes(a.asset_type || '')
            ? a.asset_type
            : 'image',
          title: clampString(a.title || 'دارایی منتقل‌شده', LIMITS.SCENE_TITLE_MAX),
          provider: clampString(a.provider || 'sqlite_migration', 80),
          storageAdapter: 'external_url',
          url: safeUrl,
          createdAt: serverTimestamp(),
        };
        subOps.push((batch) => batch.set(ref, payload));
      });

      const actId = generateStableId('act');
      const actRef = doc(db, 'projects', projectId, 'history', actId);
      subOps.push((batch) =>
        batch.set(actRef, {
          id: actId,
          ownerId,
          projectId,
          actionType: 'legacy_migration',
          summary: clampString(
            `انتقال تأییدشده از خروجی SQLite (شناسه پیشین: ${String(legacyProj.id ?? 'نامشخص')})`,
            500
          ),
          createdAt: serverTimestamp(),
        })
      );

      for (let i = 0; i < subOps.length; i += 400) {
        const batch = writeBatch(db);
        subOps.slice(i, i + 400).forEach((fn) => fn(batch));
        await batch.commit();
      }

      // Verify actual persistence on Firestore server
      const verifySnap = await getDoc(doc(db, 'projects', projectId));
      if (verifySnap.exists()) {
        verifiedProjectIds.push(projectId);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `projects/${projectId}`);
    }
  }

  return {
    importedProjects: verifiedProjectIds.length,
    importedEpisodes,
    importedCharacters,
    importedScenes,
    importedAssets,
    verifiedProjectIds,
  };
}
