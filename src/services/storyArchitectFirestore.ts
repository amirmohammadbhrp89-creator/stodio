import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateStableId } from '../lib/persian';
import { clampString, stripUndefined } from '../lib/validation';
import {
  ArchitectEpisode,
  ArchitectPhaseId,
  ArchitectPromptItem,
  ArchitectPromptPackage,
  ArchitectScene,
  ArchitectWorkflowStatus,
  createDefaultConfig,
  createDefaultPhaseStatuses,
  createEmptyWorldBible,
  EpisodePlanSnapshot,
  StoryArchitectPhaseStatuses,
  StoryArchitectProject,
  StoryIdeaVersion,
  StoryProjectConfig,
  StoryWorldBible,
} from '../types/storyArchitect';

function sanitizeScene(s: ArchitectScene, fallbackIdx: number, epNum: number): ArchitectScene {
  return {
    sceneId: clampString(s.sceneId, 128) || `scn_ep${epNum}_${String(fallbackIdx + 1).padStart(2, '0')}`,
    sceneNumber: Math.max(1, Math.min(100, Math.round(s.sceneNumber || fallbackIdx + 1))),
    title: clampString(s.title, 200) || `سکانس ${fallbackIdx + 1}`,
    location: clampString(s.location, 240) || 'نامشخص',
    timeOfDay: clampString(s.timeOfDay, 80) || 'روز',
    visualAction: clampString(s.visualAction, 4000),
    characterMovements: clampString(s.characterMovements, 2500),
    dialogue: clampString(s.dialogue, 6000),
    emotions: clampString(s.emotions, 1200),
    directingNotes: clampString(s.directingNotes, 2000),
    soundAtmosphere: clampString(s.soundAtmosphere, 1500),
    durationSeconds: Math.max(5, Math.min(3600, Math.round(s.durationSeconds || 45))),
  };
}

function sanitizePromptItem(item: ArchitectPromptItem, fallbackStep: number): ArchitectPromptItem {
  return stripUndefined({
    id: clampString(item.id, 128) || generateStableId('pi'),
    category: item.category,
    title: clampString(item.title, 180) || 'پرامپت اجرایی',
    sceneId: item.sceneId ? clampString(item.sceneId, 128) : undefined,
    promptText: clampString(item.promptText, 8000),
    targetDestination: clampString(item.targetDestination, 160) || 'Gemini',
    recommendedTool: clampString(item.recommendedTool, 200) || 'Gemini Text / مدل تخصصی مقصد',
    referenceFiles: (item.referenceFiles || []).slice(0, 12).map((f) => clampString(f, 200)).filter(Boolean),
    executionStep: Math.max(1, Math.min(200, Math.round(item.executionStep || fallbackStep))),
    expectedOutput: clampString(item.expectedOutput, 1000),
    projectIntegrationMethod: clampString(item.projectIntegrationMethod, 1000),
    troubleshootingGuide: clampString(item.troubleshootingGuide, 1200),
    codeTools:
      item.codeTools && item.codeTools.length > 0
        ? item.codeTools.slice(0, 12).map((t) => clampString(t, 80)).filter(Boolean)
        : undefined,
  }) as ArchitectPromptItem;
}

function sanitizeConfig(config: StoryProjectConfig): StoryProjectConfig {
  const episodeCount = Math.max(1, Math.min(60, Math.round(config.episodeCount || 1)));
  const episodeDurationMinutes = Math.max(1, Math.min(300, Math.round(config.episodeDurationMinutes || 20)));
  const totalDurationMinutes = Math.max(
    episodeDurationMinutes,
    Math.min(10000, Math.round(config.totalDurationMinutes || episodeCount * episodeDurationMinutes))
  );
  return stripUndefined({
    format: config.format,
    customFormatLabel: config.customFormatLabel ? clampString(config.customFormatLabel, 120) : undefined,
    episodeCount,
    episodeDurationMinutes,
    totalDurationMinutes,
    customDurationNote: config.customDurationNote ? clampString(config.customDurationNote, 300) : undefined,
    genres: (config.genres && config.genres.length > 0 ? config.genres : ['drama']).slice(0, 6),
    targetAudience: clampString(config.targetAudience || 'smart_suggest', 120),
    storyAtmosphere: clampString(config.storyAtmosphere || 'smart_suggest', 240),
    timePeriod: clampString(config.timePeriod || 'smart_suggest', 160),
    locationSetting: clampString(config.locationSetting || 'smart_suggest', 240),
    narrativeTone: clampString(config.narrativeTone || 'smart_suggest', 160),
    visualStyle: clampString(config.visualStyle || 'smart_suggest', 160),
    language: config.language || 'fa',
    endingType: config.endingType || 'smart_suggest',
    extraNotes: config.extraNotes ? clampString(config.extraNotes, 2000) : undefined,
  }) as StoryProjectConfig;
}

function sanitizeWorldBible(bible: StoryWorldBible): StoryWorldBible {
  return stripUndefined({
    characters: (bible.characters || []).slice(0, 30).map((c, idx) => ({
      id: clampString(c.id, 128) || `bchar_${idx + 1}`,
      name: clampString(c.name, 120) || 'شخصیت',
      role: clampString(c.role, 120),
      appearance: clampString(c.appearance, 1500),
      clothing: clampString(c.clothing, 1000),
      behaviorTraits: clampString(c.behaviorTraits, 1200),
      relationships: clampString(c.relationships, 1200),
      backstory: clampString(c.backstory, 1500),
      arcAcrossEpisodes: clampString(c.arcAcrossEpisodes, 1500),
    })),
    locations: (bible.locations || []).slice(0, 30).map((l, idx) => ({
      id: clampString(l.id, 128) || `bloc_${idx + 1}`,
      name: clampString(l.name, 160) || 'مکان',
      description: clampString(l.description, 1500),
      visualSignature: clampString(l.visualSignature, 1000),
      narrativeRole: clampString(l.narrativeRole, 1000),
    })),
    worldRules: (bible.worldRules || []).slice(0, 30).map((r) => clampString(r, 600)).filter(Boolean),
    timelineEvents: (bible.timelineEvents || []).slice(0, 40).map((t, idx) => ({
      id: clampString(t.id, 128) || `btl_${idx + 1}`,
      orderLabel: clampString(t.orderLabel, 80),
      episodeRef: clampString(t.episodeRef, 80),
      eventTitle: clampString(t.eventTitle, 200),
      impact: clampString(t.impact, 800),
    })),
    majorEvents: (bible.majorEvents || []).slice(0, 30).map((m) => clampString(m, 600)).filter(Boolean),
    consistencyWarnings: (bible.consistencyWarnings || []).slice(0, 30).map((w, idx) => ({
      id: clampString(w.id, 128) || `bwarn_${idx + 1}`,
      severity: w.severity === 'high' || w.severity === 'low' ? w.severity : 'medium',
      category: clampString(w.category, 100),
      description: clampString(w.description, 1000),
      recommendation: clampString(w.recommendation, 1000),
    })),
    lastAuditSummary: bible.lastAuditSummary ? clampString(bible.lastAuditSummary, 2000) : undefined,
    updatedAtIso: bible.updatedAtIso || new Date().toISOString(),
  }) as StoryWorldBible;
}

export async function createArchitectProject(
  ownerId: string,
  input?: {
    title?: string;
    config?: StoryProjectConfig;
    linkedProjectId?: string;
  }
): Promise<StoryArchitectProject> {
  const architectId = generateStableId('arch');
  const path = `users/${ownerId}/storyArchitect/${architectId}`;
  const cleanConfig = sanitizeConfig(input?.config || createDefaultConfig());
  const payload = stripUndefined({
    id: architectId,
    ownerId,
    title: clampString(input?.title || 'پروژه جدید معمار داستان', 180),
    linkedProjectId: input?.linkedProjectId ? clampString(input.linkedProjectId, 128) : undefined,
    currentPhase: 'config' as ArchitectPhaseId,
    phaseStatuses: createDefaultPhaseStatuses(),
    config: cleanConfig,
    ideaVersions: [] as StoryIdeaVersion[],
    episodePlanVersion: 0,
    episodePlanStatus: 'DRAFT' as ArchitectWorkflowStatus,
    episodePlanHistory: [] as EpisodePlanSnapshot[],
    worldBible: sanitizeWorldBible(createEmptyWorldBible()),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'users', ownerId, 'storyArchitect', architectId), payload);
    return payload as unknown as StoryArchitectProject;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateArchitectProject(
  ownerId: string,
  architectId: string,
  updates: Partial<{
    title: string;
    linkedProjectId: string;
    currentPhase: ArchitectPhaseId;
    phaseStatuses: StoryArchitectPhaseStatuses;
    config: StoryProjectConfig;
    currentIdea: StoryIdeaVersion;
    ideaVersions: StoryIdeaVersion[];
    episodePlanVersion: number;
    episodePlanStatus: ArchitectWorkflowStatus;
    episodePlanHistory: EpisodePlanSnapshot[];
    worldBible: StoryWorldBible;
  }>
): Promise<void> {
  const path = `users/${ownerId}/storyArchitect/${architectId}`;
  const payload = stripUndefined({
    title: updates.title !== undefined ? clampString(updates.title, 180) || 'پروژه معمار داستان' : undefined,
    linkedProjectId: updates.linkedProjectId ? clampString(updates.linkedProjectId, 128) : undefined,
    currentPhase: updates.currentPhase,
    phaseStatuses: updates.phaseStatuses,
    config: updates.config ? sanitizeConfig(updates.config) : undefined,
    currentIdea: updates.currentIdea,
    ideaVersions: updates.ideaVersions ? updates.ideaVersions.slice(0, 25) : undefined,
    episodePlanVersion:
      updates.episodePlanVersion !== undefined
        ? Math.max(0, Math.min(1000, Math.round(updates.episodePlanVersion)))
        : undefined,
    episodePlanStatus: updates.episodePlanStatus,
    episodePlanHistory: updates.episodePlanHistory ? updates.episodePlanHistory.slice(0, 15) : undefined,
    worldBible: updates.worldBible ? sanitizeWorldBible(updates.worldBible) : undefined,
    updatedAt: serverTimestamp(),
  });

  try {
    await updateDoc(doc(db, 'users', ownerId, 'storyArchitect', architectId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteArchitectProjectCascade(ownerId: string, architectId: string): Promise<void> {
  const path = `users/${ownerId}/storyArchitect/${architectId}`;
  try {
    for (const sub of ['episodes', 'promptPackages'] as const) {
      const snap = await getDocs(
        query(collection(db, 'users', ownerId, 'storyArchitect', architectId, sub), where('ownerId', '==', ownerId))
      );
      for (let i = 0; i < snap.docs.length; i += 400) {
        const batch = writeBatch(db);
        snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'users', ownerId, 'storyArchitect', architectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function replaceArchitectEpisodes(
  ownerId: string,
  architectId: string,
  episodesInput: Array<{
    episodeNumber: number;
    title: string;
    summary: string;
    mainEvent: string;
    dramaticGoal: string;
    storyProgression: string;
    characterProgression: string;
    prevConnection: string;
    nextConnection: string;
    climax: string;
    endingStyle: 'cliffhanger' | 'standard';
    durationMinutes: number;
  }>
): Promise<ArchitectEpisode[]> {
  const colPath = `users/${ownerId}/storyArchitect/${architectId}/episodes`;
  try {
    const existingSnap = await getDocs(
      query(collection(db, 'users', ownerId, 'storyArchitect', architectId, 'episodes'), where('ownerId', '==', ownerId))
    );

    // Commit deletes first so recreating ep_01..ep_N is evaluated as a fresh create (avoiding createdAt immutability conflicts)
    if (!existingSnap.empty) {
      for (let i = 0; i < existingSnap.docs.length; i += 400) {
        const deleteBatch = writeBatch(db);
        existingSnap.docs.slice(i, i + 400).forEach((d) => deleteBatch.delete(d.ref));
        await deleteBatch.commit();
      }
    }

    const created: ArchitectEpisode[] = [];
    for (let i = 0; i < episodesInput.length; i += 400) {
      const createBatch = writeBatch(db);
      episodesInput.slice(i, i + 400).forEach((ep, offset) => {
        const epNum = i + offset + 1;
        const epId = `ep_${String(epNum).padStart(2, '0')}`;
        const docData = {
          id: epId,
          ownerId,
          architectId,
          episodeNumber: epNum,
          title: clampString(ep.title, 180) || `قسمت ${epNum}`,
          summary: clampString(ep.summary, 4000),
          mainEvent: clampString(ep.mainEvent, 2000),
          dramaticGoal: clampString(ep.dramaticGoal, 2000),
          storyProgression: clampString(ep.storyProgression, 2000),
          characterProgression: clampString(ep.characterProgression, 2000),
          prevConnection: clampString(ep.prevConnection, 2000),
          nextConnection: clampString(ep.nextConnection, 2000),
          climax: clampString(ep.climax, 2000),
          endingStyle: ep.endingStyle === 'cliffhanger' ? ('cliffhanger' as const) : ('standard' as const),
          durationMinutes: Math.max(1, Math.min(600, Math.round(ep.durationMinutes || 20))),
          scriptStatus: 'DRAFT' as ArchitectWorkflowStatus,
          scriptVersion: 0,
          promptStatus: 'DRAFT' as ArchitectWorkflowStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        createBatch.set(doc(db, 'users', ownerId, 'storyArchitect', architectId, 'episodes', epId), docData);
        created.push(docData as unknown as ArchitectEpisode);
      });
      await createBatch.commit();
    }

    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, colPath);
  }
}

export async function updateArchitectEpisode(
  ownerId: string,
  architectId: string,
  episodeId: string,
  episodeNumber: number,
  updates: Partial<
    Omit<ArchitectEpisode, 'id' | 'ownerId' | 'architectId' | 'createdAt' | 'updatedAt'>
  >
): Promise<void> {
  const path = `users/${ownerId}/storyArchitect/${architectId}/episodes/${episodeId}`;
  const payload = stripUndefined({
    episodeNumber: updates.episodeNumber,
    title: updates.title !== undefined ? clampString(updates.title, 180) || `قسمت ${episodeNumber}` : undefined,
    summary: updates.summary !== undefined ? clampString(updates.summary, 4000) : undefined,
    mainEvent: updates.mainEvent !== undefined ? clampString(updates.mainEvent, 2000) : undefined,
    dramaticGoal: updates.dramaticGoal !== undefined ? clampString(updates.dramaticGoal, 2000) : undefined,
    storyProgression: updates.storyProgression !== undefined ? clampString(updates.storyProgression, 2000) : undefined,
    characterProgression:
      updates.characterProgression !== undefined ? clampString(updates.characterProgression, 2000) : undefined,
    prevConnection: updates.prevConnection !== undefined ? clampString(updates.prevConnection, 2000) : undefined,
    nextConnection: updates.nextConnection !== undefined ? clampString(updates.nextConnection, 2000) : undefined,
    climax: updates.climax !== undefined ? clampString(updates.climax, 2000) : undefined,
    endingStyle: updates.endingStyle,
    durationMinutes:
      updates.durationMinutes !== undefined
        ? Math.max(1, Math.min(600, Math.round(updates.durationMinutes)))
        : undefined,
    scriptStatus: updates.scriptStatus,
    scriptVersion:
      updates.scriptVersion !== undefined
        ? Math.max(0, Math.min(1000, Math.round(updates.scriptVersion)))
        : undefined,
    scriptSummary: updates.scriptSummary !== undefined ? clampString(updates.scriptSummary, 4000) : undefined,
    charactersPresent: updates.charactersPresent
      ? updates.charactersPresent.slice(0, 40).map((c) => clampString(c, 120)).filter(Boolean)
      : undefined,
    scenes: updates.scenes
      ? updates.scenes.slice(0, 40).map((s, i) => sanitizeScene(s, i, episodeNumber))
      : undefined,
    episodeEnding: updates.episodeEnding !== undefined ? clampString(updates.episodeEnding, 3000) : undefined,
    scriptVersions: updates.scriptVersions ? updates.scriptVersions.slice(0, 10) : undefined,
    promptStatus: updates.promptStatus,
    updatedAt: serverTimestamp(),
  });

  try {
    await updateDoc(doc(db, 'users', ownerId, 'storyArchitect', architectId, 'episodes', episodeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveArchitectPromptPackage(
  ownerId: string,
  architectId: string,
  input: {
    existingPackage?: ArchitectPromptPackage | null;
    episodeId: string;
    episodeNumber: number;
    episodeTitle: string;
    includeCodeBased: boolean;
    status: ArchitectWorkflowStatus;
    masterPrompt: ArchitectPromptItem;
    characterPrompts: ArchitectPromptItem[];
    scenePrompts: ArchitectPromptItem[];
    imagePrompts: ArchitectPromptItem[];
    videoPrompts: ArchitectPromptItem[];
    audioPrompts: ArchitectPromptItem[];
    codeBasedPrompts: ArchitectPromptItem[];
    executionOrder: string[];
    versionNote?: string;
  }
): Promise<string> {
  const packageId = input.existingPackage?.id || `pkg_${input.episodeId}`;
  const path = `users/${ownerId}/storyArchitect/${architectId}/promptPackages/${packageId}`;
  const ref = doc(db, 'users', ownerId, 'storyArchitect', architectId, 'promptPackages', packageId);

  const cleanMaster = sanitizePromptItem({ ...input.masterPrompt, category: 'master' }, 1);
  const cleanChars = (input.characterPrompts || [])
    .slice(0, 25)
    .map((p, i) => sanitizePromptItem({ ...p, category: 'character' }, i + 2));
  const cleanScenes = (input.scenePrompts || [])
    .slice(0, 40)
    .map((p, i) => sanitizePromptItem({ ...p, category: 'scene' }, i + 10));
  const cleanImages = (input.imagePrompts || [])
    .slice(0, 40)
    .map((p, i) => sanitizePromptItem({ ...p, category: 'image' }, i + 30));
  const cleanVideos = (input.videoPrompts || [])
    .slice(0, 40)
    .map((p, i) => sanitizePromptItem({ ...p, category: 'video' }, i + 60));
  const cleanAudios = (input.audioPrompts || [])
    .slice(0, 40)
    .map((p, i) => sanitizePromptItem({ ...p, category: 'audio' }, i + 90));
  const cleanCode = (input.codeBasedPrompts || [])
    .slice(0, 20)
    .map((p, i) => sanitizePromptItem({ ...p, category: 'code_based' }, i + 120));
  const cleanOrder = (input.executionOrder || [])
    .slice(0, 30)
    .map((step) => clampString(step, 500))
    .filter(Boolean);

  const totalPrompts =
    1 + cleanChars.length + cleanScenes.length + cleanImages.length + cleanVideos.length + cleanAudios.length + cleanCode.length;

  try {
    if (input.existingPackage) {
      const nextVersion = Math.min(1000, (input.existingPackage.version || 1) + 1);
      const prevHist = Array.isArray(input.existingPackage.versionHistory)
        ? input.existingPackage.versionHistory
        : [];
      const historyEntry = {
        version: input.existingPackage.version || 1,
        savedAtIso: new Date().toISOString(),
        includeCodeBased: input.existingPackage.includeCodeBased,
        note: clampString(input.versionNote || `به‌روزرسانی بسته پرامپت نسخه ${nextVersion}`, 180),
        totalPrompts,
      };
      await updateDoc(ref, {
        episodeId: input.episodeId,
        episodeNumber: input.episodeNumber,
        episodeTitle: clampString(input.episodeTitle, 180),
        version: nextVersion,
        status: input.status,
        includeCodeBased: input.includeCodeBased,
        masterPrompt: cleanMaster,
        characterPrompts: cleanChars,
        scenePrompts: cleanScenes,
        imagePrompts: cleanImages,
        videoPrompts: cleanVideos,
        audioPrompts: cleanAudios,
        codeBasedPrompts: cleanCode,
        executionOrder: cleanOrder,
        versionHistory: [historyEntry, ...prevHist].slice(0, 10),
        updatedAt: serverTimestamp(),
      });
      return packageId;
    }

    await setDoc(ref, {
      id: packageId,
      ownerId,
      architectId,
      episodeId: input.episodeId,
      episodeNumber: input.episodeNumber,
      episodeTitle: clampString(input.episodeTitle, 180),
      version: 1,
      status: input.status,
      includeCodeBased: input.includeCodeBased,
      masterPrompt: cleanMaster,
      characterPrompts: cleanChars,
      scenePrompts: cleanScenes,
      imagePrompts: cleanImages,
      videoPrompts: cleanVideos,
      audioPrompts: cleanAudios,
      codeBasedPrompts: cleanCode,
      executionOrder: cleanOrder,
      versionHistory: [
        {
          version: 1,
          savedAtIso: new Date().toISOString(),
          includeCodeBased: input.includeCodeBased,
          note: clampString(input.versionNote || 'نسخه اولیه بسته پرامپت', 180),
          totalPrompts,
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return packageId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
