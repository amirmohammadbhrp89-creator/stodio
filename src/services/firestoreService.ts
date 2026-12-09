import {
  collection,
  deleteDoc,
  doc,
  DocumentReference,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateStableId } from '../lib/persian';
import { clampString, LIMITS, stripUndefined, validateSafeUrl } from '../lib/validation';
import {
  ActivityLog,
  AssetType,
  Character,
  Episode,
  GenerationJob,
  Genre,
  MediaAsset,
  ProductionStatus,
  Project,
  ProjectLanguage,
  ProjectType,
  Scene,
  ScriptDoc,
  StorageAdapterType,
  StudioSettings,
  STYLE_THUMBNAILS,
  TimelineClip,
  UserProfile,
  VisualStyle,
} from '../types/studio';
import {
  GenerationMethod,
  PromptContentType,
  PromptOutputLanguage,
  PromptPreset,
  PromptRecord,
  PromptSceneItem,
  PromptVersionEntry,
  TargetAiModel,
} from '../types/promptEngineer';

// ---------- User Profile & Studio Settings ----------

export async function syncUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = clampString(user.displayName || user.email?.split('@')[0] || 'کاربر استودیو', 120);
    const email = clampString(user.email || '', 254);
    const photoURL = user.photoURL ? validateSafeUrl(user.photoURL) : undefined;

    if (!snap.exists()) {
      const payload = stripUndefined({
        uid: user.uid,
        displayName,
        email,
        photoURL: photoURL || undefined,
        preferredLanguage: 'fa' as ProjectLanguage,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(ref, payload);
      return { uid: user.uid, displayName, email, photoURL, preferredLanguage: 'fa' };
    }

    const updatePayload = stripUndefined({
      displayName,
      email,
      photoURL: photoURL || undefined,
      preferredLanguage: (snap.data()?.preferredLanguage as ProjectLanguage) || 'fa',
      updatedAt: serverTimestamp(),
    });
    await updateDoc(ref, updatePayload);
    return {
      uid: user.uid,
      displayName,
      email,
      photoURL,
      preferredLanguage: (snap.data()?.preferredLanguage as ProjectLanguage) || 'fa',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getOrCreateStudioSettings(uid: string): Promise<StudioSettings> {
  const path = `users/${uid}/settings/studio`;
  const ref = doc(db, 'users', uid, 'settings', 'studio');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as StudioSettings;
    }
    const defaults: StudioSettings = {
      ownerId: uid,
      defaultTextModel: 'gemini-4-hydrogen',
      defaultVisualStyle: 'cinematic',
      defaultProjectLanguage: 'fa',
      preferredStorageProvider: 'external_url',
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, defaults);
    return defaults;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function commitChunkedOperations(
  ops: Array<(batch: ReturnType<typeof writeBatch>) => void>,
  chunkSize = 400
): Promise<void> {
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + chunkSize);
    slice.forEach((fn) => fn(batch));
    await batch.commit();
  }
}

async function decrementProjectCounter(
  projectId: string,
  field: 'episodeCount' | 'characterCount' | 'sceneCount' | 'assetCount'
): Promise<void> {
  const projectRef = doc(db, 'projects', projectId);
  const snap = await getDoc(projectRef);
  if (!snap.exists()) return;
  const current = Number(snap.data()?.[field] ?? 0);
  const nextValue = Math.max(0, Number.isFinite(current) ? Math.round(current) - 1 : 0);
  await updateDoc(projectRef, {
    [field]: nextValue,
    updatedAt: serverTimestamp(),
  });
}

export async function saveStudioSettings(
  uid: string,
  updates: Pick<
    StudioSettings,
    'defaultTextModel' | 'defaultVisualStyle' | 'defaultProjectLanguage' | 'preferredStorageProvider'
  >
): Promise<void> {
  const path = `users/${uid}/settings/studio`;
  const ref = doc(db, 'users', uid, 'settings', 'studio');
  try {
    const snap = await getDoc(ref);
    const cleanUpdates = {
      defaultTextModel: clampString(updates.defaultTextModel, 80) || 'gemini-4-hydrogen',
      defaultVisualStyle: updates.defaultVisualStyle,
      defaultProjectLanguage: updates.defaultProjectLanguage,
      preferredStorageProvider: updates.preferredStorageProvider,
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        ...cleanUpdates,
      });
    } else {
      await updateDoc(ref, cleanUpdates);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Activity Logging ----------

export async function logProjectActivity(
  ownerId: string,
  projectId: string,
  actionType: string,
  summary: string
): Promise<void> {
  const historyId = generateStableId('act');
  const path = `projects/${projectId}/history/${historyId}`;
  try {
    await setDoc(doc(db, 'projects', projectId, 'history', historyId), {
      id: historyId,
      ownerId,
      projectId,
      actionType: clampString(actionType, 80),
      summary: clampString(summary, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Projects CRUD ----------

export interface CreateProjectInput {
  title: string;
  description: string;
  genre: Genre;
  visualStyle: VisualStyle;
  language: ProjectLanguage;
  projectType: ProjectType;
  status?: ProductionStatus;
  thumbnailUrl?: string;
}

export async function createProject(ownerId: string, input: CreateProjectInput): Promise<Project> {
  const projectId = generateStableId('proj');
  const path = `projects/${projectId}`;
  const defaultThumb = STYLE_THUMBNAILS[input.visualStyle];
  const thumbnailUrl = input.thumbnailUrl ? validateSafeUrl(input.thumbnailUrl) : defaultThumb;

  const docData = stripUndefined({
    id: projectId,
    ownerId,
    title: clampString(input.title, LIMITS.TITLE_MAX),
    description: clampString(input.description, LIMITS.DESC_MAX),
    genre: input.genre,
    visualStyle: input.visualStyle,
    language: input.language,
    projectType: input.projectType,
    status: input.status || ('planning' as ProductionStatus),
    archived: false,
    thumbnailUrl: thumbnailUrl || undefined,
    episodeCount: 0,
    characterCount: 0,
    sceneCount: 0,
    assetCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'projects', projectId), docData);
    await logProjectActivity(ownerId, projectId, 'project_created', `پروژه «${docData.title}» ایجاد شد.`);
    return docData as unknown as Project;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProject(
  ownerId: string,
  projectId: string,
  updates: Partial<
    Pick<
      Project,
      'title' | 'description' | 'genre' | 'visualStyle' | 'language' | 'projectType' | 'status' | 'thumbnailUrl'
    >
  >
): Promise<void> {
  const path = `projects/${projectId}`;
  const payload = stripUndefined({
    title: updates.title !== undefined ? clampString(updates.title, LIMITS.TITLE_MAX) : undefined,
    description: updates.description !== undefined ? clampString(updates.description, LIMITS.DESC_MAX) : undefined,
    genre: updates.genre,
    visualStyle: updates.visualStyle,
    language: updates.language,
    projectType: updates.projectType,
    status: updates.status,
    thumbnailUrl: updates.thumbnailUrl !== undefined ? validateSafeUrl(updates.thumbnailUrl) || undefined : undefined,
    updatedAt: serverTimestamp(),
  });

  try {
    await updateDoc(doc(db, 'projects', projectId), payload);
    await logProjectActivity(ownerId, projectId, 'project_updated', 'مشخصات یا وضعیت پروژه به‌روزرسانی شد.');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleProjectArchive(ownerId: string, projectId: string, archived: boolean): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      archived,
      updatedAt: serverTimestamp(),
    });
    await logProjectActivity(
      ownerId,
      projectId,
      archived ? 'project_archived' : 'project_restored',
      archived ? 'پروژه بایگانی شد.' : 'پروژه از بایگانی بازیابی شد.'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function duplicateProject(ownerId: string, source: Project): Promise<Project> {
  const newProjectId = generateStableId('proj');
  const path = `projects/${newProjectId}`;

  const clonedData = stripUndefined({
    id: newProjectId,
    ownerId,
    title: clampString(`${source.title} (کپی)`, LIMITS.TITLE_MAX),
    description: clampString(source.description, LIMITS.DESC_MAX),
    genre: source.genre,
    visualStyle: source.visualStyle,
    language: source.language,
    projectType: source.projectType,
    status: source.status,
    archived: false,
    thumbnailUrl: source.thumbnailUrl ? validateSafeUrl(source.thumbnailUrl) || undefined : undefined,
    episodeCount: 0,
    characterCount: 0,
    sceneCount: 0,
    assetCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'projects', newProjectId), clonedData);

    // Clone characters, episodes, scenes, and scripts so duplication preserves creative core
    const [charsSnap, epsSnap, scenesSnap, scriptsSnap] = await Promise.all([
      getDocs(query(collection(db, 'projects', source.id, 'characters'), where('ownerId', '==', ownerId))),
      getDocs(query(collection(db, 'projects', source.id, 'episodes'), where('ownerId', '==', ownerId))),
      getDocs(query(collection(db, 'projects', source.id, 'scenes'), where('ownerId', '==', ownerId))),
      getDocs(query(collection(db, 'projects', source.id, 'scripts'), where('ownerId', '==', ownerId))),
    ]);

    const writeOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
    let charCount = 0;
    let epCount = 0;
    let scCount = 0;

    charsSnap.forEach((d) => {
      const c = d.data() as Character;
      const newCharId = generateStableId('char');
      charCount += 1;
      const ref = doc(db, 'projects', newProjectId, 'characters', newCharId);
      const payload = stripUndefined({
        ...c,
        id: newCharId,
        projectId: newProjectId,
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      writeOps.push((batch) => batch.set(ref, payload));
    });

    epsSnap.forEach((d) => {
      const ep = d.data() as Episode;
      const newEpId = generateStableId('ep');
      epCount += 1;
      const ref = doc(db, 'projects', newProjectId, 'episodes', newEpId);
      const payload = stripUndefined({
        ...ep,
        id: newEpId,
        projectId: newProjectId,
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      writeOps.push((batch) => batch.set(ref, payload));
    });

    scenesSnap.forEach((d) => {
      const sc = d.data() as Scene;
      const newSceneId = generateStableId('scn');
      scCount += 1;
      const ref = doc(db, 'projects', newProjectId, 'scenes', newSceneId);
      const payload = stripUndefined({
        ...sc,
        id: newSceneId,
        projectId: newProjectId,
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      writeOps.push((batch) => batch.set(ref, payload));
    });

    scriptsSnap.forEach((d) => {
      const scr = d.data() as ScriptDoc;
      const newScrId = generateStableId('scr');
      const ref = doc(db, 'projects', newProjectId, 'scripts', newScrId);
      const payload = stripUndefined({
        ...scr,
        id: newScrId,
        projectId: newProjectId,
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      writeOps.push((batch) => batch.set(ref, payload));
    });

    if (charCount > 0 || epCount > 0 || scCount > 0) {
      const projRef = doc(db, 'projects', newProjectId);
      writeOps.push((batch) =>
        batch.update(projRef, {
          characterCount: charCount,
          episodeCount: epCount,
          sceneCount: scCount,
          assetCount: 0,
          updatedAt: serverTimestamp(),
        })
      );
    }

    await commitChunkedOperations(writeOps);
    await logProjectActivity(ownerId, newProjectId, 'project_duplicated', `پروژه از «${source.title}» تکثیر شد.`);
    return {
      ...(clonedData as unknown as Project),
      characterCount: charCount,
      episodeCount: epCount,
      sceneCount: scCount,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteProjectCascade(ownerId: string, projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  const subcollections = ['episodes', 'characters', 'scenes', 'scripts', 'assets', 'jobs', 'history', 'timeline'] as const;
  try {
    const deleteRefs: DocumentReference[] = [];
    for (const sub of subcollections) {
      const snap = await getDocs(query(collection(db, 'projects', projectId, sub), where('ownerId', '==', ownerId)));
      snap.docs.forEach((d) => deleteRefs.push(d.ref));
    }
    if (deleteRefs.length > 0) {
      await commitChunkedOperations(deleteRefs.map((ref) => (batch) => batch.delete(ref)));
    }
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Episodes ----------

export async function createEpisode(
  ownerId: string,
  projectId: string,
  input: { seasonNumber: number; episodeNumber: number; title: string; synopsis: string; durationSeconds: number }
): Promise<Episode> {
  const episodeId = generateStableId('ep');
  const path = `projects/${projectId}/episodes/${episodeId}`;
  const payload = {
    id: episodeId,
    ownerId,
    projectId,
    seasonNumber: Math.max(1, Math.min(100, Math.round(input.seasonNumber))),
    episodeNumber: Math.max(1, Math.min(1000, Math.round(input.episodeNumber))),
    title: clampString(input.title, LIMITS.TITLE_MAX),
    synopsis: clampString(input.synopsis, LIMITS.SYNOPSIS_MAX),
    status: 'planning' as ProductionStatus,
    durationSeconds: Math.max(0, Math.round(input.durationSeconds)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'projects', projectId, 'episodes', episodeId), payload);
    await updateDoc(doc(db, 'projects', projectId), {
      episodeCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await logProjectActivity(ownerId, projectId, 'episode_created', `اپیزود «${payload.title}» اضافه شد.`);
    return payload as unknown as Episode;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEpisode(
  projectId: string,
  episodeId: string,
  updates: Partial<Pick<Episode, 'seasonNumber' | 'episodeNumber' | 'title' | 'synopsis' | 'status' | 'durationSeconds'>>
): Promise<void> {
  const path = `projects/${projectId}/episodes/${episodeId}`;
  try {
    await updateDoc(
      doc(db, 'projects', projectId, 'episodes', episodeId),
      stripUndefined({
        ...updates,
        title: updates.title !== undefined ? clampString(updates.title, LIMITS.TITLE_MAX) : undefined,
        synopsis: updates.synopsis !== undefined ? clampString(updates.synopsis, LIMITS.SYNOPSIS_MAX) : undefined,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEpisode(projectId: string, episodeId: string): Promise<void> {
  const path = `projects/${projectId}/episodes/${episodeId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'episodes', episodeId));
    await decrementProjectCounter(projectId, 'episodeCount');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Characters ----------

export async function createCharacter(
  ownerId: string,
  projectId: string,
  input: Omit<Character, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<Character> {
  const characterId = generateStableId('char');
  const path = `projects/${projectId}/characters/${characterId}`;
  const cleanRefs = (input.referenceImageUrls || [])
    .map(validateSafeUrl)
    .filter(Boolean)
    .slice(0, LIMITS.REF_IMAGES_MAX);

  const payload = stripUndefined({
    id: characterId,
    ownerId,
    projectId,
    name: clampString(input.name, LIMITS.CHAR_NAME_MAX),
    role: clampString(input.role, LIMITS.CHAR_ROLE_MAX),
    ageRange: input.ageRange ? clampString(input.ageRange, 60) : undefined,
    description: clampString(input.description, 2500),
    personality: clampString(input.personality, 1500),
    appearanceDescription: clampString(input.appearanceDescription, 2500),
    clothing: clampString(input.clothing, 1500),
    voiceDescription: clampString(input.voiceDescription, 1000),
    voicePreset: input.voicePreset ? clampString(input.voicePreset, 80) : undefined,
    consistencyAnchorPrompt: clampString(input.consistencyAnchorPrompt, 2500),
    referenceImageUrls: cleanRefs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'projects', projectId, 'characters', characterId), payload);
    await updateDoc(doc(db, 'projects', projectId), {
      characterCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await logProjectActivity(ownerId, projectId, 'character_created', `شخصیت «${payload.name}» در استودیو ثبت شد.`);
    return payload as unknown as Character;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCharacter(
  projectId: string,
  characterId: string,
  updates: Partial<Omit<Character, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `projects/${projectId}/characters/${characterId}`;
  const cleanRefs = updates.referenceImageUrls
    ? updates.referenceImageUrls.map(validateSafeUrl).filter(Boolean).slice(0, LIMITS.REF_IMAGES_MAX)
    : undefined;

  try {
    await updateDoc(
      doc(db, 'projects', projectId, 'characters', characterId),
      stripUndefined({
        name: updates.name !== undefined ? clampString(updates.name, LIMITS.CHAR_NAME_MAX) : undefined,
        role: updates.role !== undefined ? clampString(updates.role, LIMITS.CHAR_ROLE_MAX) : undefined,
        ageRange: updates.ageRange !== undefined ? clampString(updates.ageRange, 60) || undefined : undefined,
        description: updates.description !== undefined ? clampString(updates.description, 2500) : undefined,
        personality: updates.personality !== undefined ? clampString(updates.personality, 1500) : undefined,
        appearanceDescription:
          updates.appearanceDescription !== undefined ? clampString(updates.appearanceDescription, 2500) : undefined,
        clothing: updates.clothing !== undefined ? clampString(updates.clothing, 1500) : undefined,
        voiceDescription: updates.voiceDescription !== undefined ? clampString(updates.voiceDescription, 1000) : undefined,
        voicePreset: updates.voicePreset !== undefined ? clampString(updates.voicePreset, 80) || undefined : undefined,
        consistencyAnchorPrompt:
          updates.consistencyAnchorPrompt !== undefined ? clampString(updates.consistencyAnchorPrompt, 2500) : undefined,
        referenceImageUrls: cleanRefs,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCharacter(projectId: string, characterId: string): Promise<void> {
  const path = `projects/${projectId}/characters/${characterId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'characters', characterId));
    await decrementProjectCounter(projectId, 'characterCount');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Scenes ----------

export async function createScene(
  ownerId: string,
  projectId: string,
  input: Omit<Scene, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<Scene> {
  const sceneId = generateStableId('scn');
  const path = `projects/${projectId}/scenes/${sceneId}`;

  const payload = stripUndefined({
    id: sceneId,
    ownerId,
    projectId,
    episodeId: input.episodeId || undefined,
    sceneNumber: Math.max(1, Math.round(input.sceneNumber)),
    orderIndex: Math.max(0, Math.round(input.orderIndex)),
    title: clampString(input.title, LIMITS.SCENE_TITLE_MAX),
    description: clampString(input.description, LIMITS.SCENE_DESC_MAX),
    location: clampString(input.location || 'نامشخص', 200),
    timeOfDay: clampString(input.timeOfDay || 'روز', 80),
    characterIds: (input.characterIds || []).slice(0, LIMITS.SCENE_CHARS_MAX),
    cameraAngle: input.cameraAngle ? clampString(input.cameraAngle, 120) : undefined,
    cameraMovement: input.cameraMovement ? clampString(input.cameraMovement, 120) : undefined,
    lighting: input.lighting ? clampString(input.lighting, 200) : undefined,
    atmosphere: input.atmosphere ? clampString(input.atmosphere, 300) : undefined,
    dialogue: input.dialogue ? clampString(input.dialogue, 6000) : undefined,
    narration: input.narration ? clampString(input.narration, 4000) : undefined,
    durationSeconds: Math.max(1, Math.min(3600, Math.round(input.durationSeconds || 8))),
    imagePrompt: input.imagePrompt ? clampString(input.imagePrompt, LIMITS.PROMPT_MAX) : undefined,
    videoPrompt: input.videoPrompt ? clampString(input.videoPrompt, LIMITS.PROMPT_MAX) : undefined,
    primaryImageUrl: input.primaryImageUrl ? validateSafeUrl(input.primaryImageUrl) || undefined : undefined,
    primaryVideoUrl: input.primaryVideoUrl ? validateSafeUrl(input.primaryVideoUrl) || undefined : undefined,
    primaryAudioUrl: input.primaryAudioUrl ? validateSafeUrl(input.primaryAudioUrl) || undefined : undefined,
    continuityNotes: input.continuityNotes ? clampString(input.continuityNotes, 2000) : undefined,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'projects', projectId, 'scenes', sceneId), payload);
    await updateDoc(doc(db, 'projects', projectId), {
      sceneCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await logProjectActivity(ownerId, projectId, 'scene_created', `صحنه ${payload.sceneNumber}: «${payload.title}» افزوده شد.`);
    return payload as unknown as Scene;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateScene(
  projectId: string,
  sceneId: string,
  updates: Partial<Omit<Scene, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `projects/${projectId}/scenes/${sceneId}`;
  try {
    await updateDoc(
      doc(db, 'projects', projectId, 'scenes', sceneId),
      stripUndefined({
        ...updates,
        title: updates.title !== undefined ? clampString(updates.title, LIMITS.SCENE_TITLE_MAX) : undefined,
        description: updates.description !== undefined ? clampString(updates.description, LIMITS.SCENE_DESC_MAX) : undefined,
        imagePrompt: updates.imagePrompt !== undefined ? clampString(updates.imagePrompt, LIMITS.PROMPT_MAX) || undefined : undefined,
        videoPrompt: updates.videoPrompt !== undefined ? clampString(updates.videoPrompt, LIMITS.PROMPT_MAX) || undefined : undefined,
        primaryImageUrl: updates.primaryImageUrl !== undefined ? validateSafeUrl(updates.primaryImageUrl) || undefined : undefined,
        primaryVideoUrl: updates.primaryVideoUrl !== undefined ? validateSafeUrl(updates.primaryVideoUrl) || undefined : undefined,
        primaryAudioUrl: updates.primaryAudioUrl !== undefined ? validateSafeUrl(updates.primaryAudioUrl) || undefined : undefined,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderScenesBatch(projectId: string, orderedScenes: Scene[]): Promise<void> {
  const path = `projects/${projectId}/scenes`;
  try {
    const batch = writeBatch(db);
    orderedScenes.forEach((sc, index) => {
      batch.update(doc(db, 'projects', projectId, 'scenes', sc.id), {
        sceneNumber: index + 1,
        orderIndex: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteScene(projectId: string, sceneId: string): Promise<void> {
  const path = `projects/${projectId}/scenes/${sceneId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'scenes', sceneId));
    await decrementProjectCounter(projectId, 'sceneCount');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Scripts ----------

export async function saveScriptDocument(
  ownerId: string,
  projectId: string,
  input: Omit<ScriptDoc, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const scriptId = input.id || 'main_script';
  const path = `projects/${projectId}/scripts/${scriptId}`;
  const ref = doc(db, 'projects', projectId, 'scripts', scriptId);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(
        ref,
        stripUndefined({
          id: scriptId,
          ownerId,
          projectId,
          episodeId: input.episodeId || undefined,
          title: clampString(input.title, LIMITS.SCENE_TITLE_MAX) || 'سند اصلی داستان و فیلم‌نامه',
          idea: input.idea ? clampString(input.idea, 3000) : undefined,
          concepts: input.concepts ? clampString(input.concepts, 12000) : undefined,
          synopsis: input.synopsis ? clampString(input.synopsis, 12000) : undefined,
          fullStory: input.fullStory ? clampString(input.fullStory, LIMITS.STORY_MAX) : undefined,
          screenplay: input.screenplay ? clampString(input.screenplay, LIMITS.SCREENPLAY_MAX) : undefined,
          tone: input.tone ? clampString(input.tone, 80) : undefined,
          targetAudience: input.targetAudience ? clampString(input.targetAudience, 100) : undefined,
          targetDurationMinutes: input.targetDurationMinutes,
          targetSceneCount: input.targetSceneCount,
          version: input.version || 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await logProjectActivity(ownerId, projectId, 'script_saved', 'فیلم‌نامه و داستان پروژه ذخیره شد.');
    } else {
      const nextVersion = Number(existing.data()?.version || 1) + 1;
      await updateDoc(
        ref,
        stripUndefined({
          episodeId: input.episodeId || undefined,
          title: clampString(input.title, LIMITS.SCENE_TITLE_MAX) || 'سند اصلی داستان و فیلم‌نامه',
          idea: input.idea ? clampString(input.idea, 3000) : undefined,
          concepts: input.concepts ? clampString(input.concepts, 12000) : undefined,
          synopsis: input.synopsis ? clampString(input.synopsis, 12000) : undefined,
          fullStory: input.fullStory ? clampString(input.fullStory, LIMITS.STORY_MAX) : undefined,
          screenplay: input.screenplay ? clampString(input.screenplay, LIMITS.SCREENPLAY_MAX) : undefined,
          tone: input.tone ? clampString(input.tone, 80) : undefined,
          targetAudience: input.targetAudience ? clampString(input.targetAudience, 100) : undefined,
          targetDurationMinutes: input.targetDurationMinutes,
          targetSceneCount: input.targetSceneCount,
          version: nextVersion,
          updatedAt: serverTimestamp(),
        })
      );
      await logProjectActivity(ownerId, projectId, 'script_updated', `نسخه ${nextVersion} فیلم‌نامه ذخیره شد.`);
    }
    return scriptId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Media Assets & Generation Jobs ----------

export async function createMediaAsset(
  ownerId: string,
  projectId: string,
  input: {
    assetType: AssetType;
    title: string;
    provider: string;
    model?: string;
    storageAdapter: StorageAdapterType;
    url: string;
    mimeType?: string;
    prompt?: string;
    sizeBytes?: number;
    sceneId?: string;
    characterId?: string;
  }
): Promise<MediaAsset> {
  const assetId = generateStableId('ast');
  const path = `projects/${projectId}/assets/${assetId}`;
  const validUrl = validateSafeUrl(input.url);
  if (!validUrl) {
    throw new Error('نشانی رسانه معتبر نیست.');
  }

  const payload = stripUndefined({
    id: assetId,
    ownerId,
    projectId,
    sceneId: input.sceneId || undefined,
    characterId: input.characterId || undefined,
    assetType: input.assetType,
    title: clampString(input.title, LIMITS.SCENE_TITLE_MAX),
    provider: clampString(input.provider, 80),
    model: input.model ? clampString(input.model, 80) : undefined,
    storageAdapter: input.storageAdapter,
    url: validUrl,
    mimeType: input.mimeType ? clampString(input.mimeType, 100) : undefined,
    prompt: input.prompt ? clampString(input.prompt, LIMITS.PROMPT_MAX) : undefined,
    sizeBytes: input.sizeBytes !== undefined ? Math.max(0, Math.round(input.sizeBytes)) : undefined,
    createdAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'projects', projectId, 'assets', assetId), payload);
    await updateDoc(doc(db, 'projects', projectId), {
      assetCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await logProjectActivity(ownerId, projectId, 'asset_added', `دارایی رسانه «${payload.title}» ثبت شد.`);
    return payload as unknown as MediaAsset;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMediaAsset(projectId: string, assetId: string): Promise<void> {
  const path = `projects/${projectId}/assets/${assetId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'assets', assetId));
    await decrementProjectCounter(projectId, 'assetCount');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordGenerationJob(
  ownerId: string,
  projectId: string,
  input: Omit<GenerationJob, 'id' | 'ownerId' | 'projectId' | 'createdAt'>
): Promise<void> {
  const jobId = generateStableId('job');
  const path = `projects/${projectId}/jobs/${jobId}`;
  try {
    await setDoc(
      doc(db, 'projects', projectId, 'jobs', jobId),
      stripUndefined({
        id: jobId,
        ownerId,
        projectId,
        modality: input.modality,
        provider: clampString(input.provider, 80),
        model: clampString(input.model, 100),
        promptSummary: input.promptSummary ? clampString(input.promptSummary, 1000) : undefined,
        status: input.status,
        errorMessage: input.errorMessage ? clampString(input.errorMessage, 1000) : undefined,
        createdAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Timeline Clips (Phase 5) ----------

export async function saveTimelineClip(
  ownerId: string,
  projectId: string,
  input: Omit<TimelineClip, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const clipId = input.id || generateStableId('clip');
  const path = `projects/${projectId}/timeline/${clipId}`;
  const ref = doc(db, 'projects', projectId, 'timeline', clipId);

  try {
    if (!input.id) {
      await setDoc(
        ref,
        stripUndefined({
          id: clipId,
          ownerId,
          projectId,
          sceneId: input.sceneId,
          track: input.track,
          orderIndex: Math.max(0, Math.round(input.orderIndex)),
          startSeconds: Math.max(0, Number(input.startSeconds)),
          durationSeconds: Math.max(0.5, Number(input.durationSeconds)),
          transition: input.transition,
          notes: input.notes ? clampString(input.notes, 500) : undefined,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(
        ref,
        stripUndefined({
          sceneId: input.sceneId,
          track: input.track,
          orderIndex: Math.max(0, Math.round(input.orderIndex)),
          startSeconds: Math.max(0, Number(input.startSeconds)),
          durationSeconds: Math.max(0.5, Number(input.durationSeconds)),
          transition: input.transition,
          notes: input.notes ? clampString(input.notes, 500) : undefined,
          updatedAt: serverTimestamp(),
        })
      );
    }
    return clipId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTimelineClip(projectId: string, clipId: string): Promise<void> {
  const path = `projects/${projectId}/timeline/${clipId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'timeline', clipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncTimelineFromScenes(ownerId: string, projectId: string, scenes: Scene[]): Promise<number> {
  const path = `projects/${projectId}/timeline`;
  try {
    // Query only by ownerId (no composite index required); sort clips client-side
    const existingSnap = await getDocs(
      query(collection(db, 'projects', projectId, 'timeline'), where('ownerId', '==', ownerId))
    );
    const existingClips = existingSnap.docs
      .map((d) => d.data() as TimelineClip)
      .sort((a, b) => a.orderIndex - b.orderIndex || a.startSeconds - b.startSeconds);

    const existingByScene = new Set(existingClips.map((c) => c.sceneId));
    let runningStart = existingClips.reduce((acc, c) => Math.max(acc, c.startSeconds + c.durationSeconds), 0);

    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
    let added = 0;
    const sorted = [...scenes].sort((a, b) => a.orderIndex - b.orderIndex);

    sorted.forEach((sc) => {
      if (!existingByScene.has(sc.id)) {
        const clipId = generateStableId('clip');
        const duration = Math.max(1, sc.durationSeconds || 5);
        const orderIndex = existingClips.length + added;
        const startSeconds = runningStart;
        const ref = doc(db, 'projects', projectId, 'timeline', clipId);
        ops.push((batch) =>
          batch.set(ref, {
            id: clipId,
            ownerId,
            projectId,
            sceneId: sc.id,
            track: 'video',
            orderIndex,
            startSeconds,
            durationSeconds: duration,
            transition: 'cut',
            notes: clampString(sc.title, 200),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        runningStart += duration;
        added += 1;
      }
    });

    if (added > 0) {
      await commitChunkedOperations(ops);
      await logProjectActivity(ownerId, projectId, 'timeline_synced', `${added} صحنه به تایم‌لاین تدوین همگام‌سازی شد.`);
    }
    return added;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Advanced Prompt Engineer (Prompts & Custom Presets) ----------

function sanitizeInputConfig(
  raw: Record<string, string | number | boolean>
): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  const entries = Object.entries(raw).slice(0, 60);
  for (const [k, v] of entries) {
    const cleanKey = clampString(k, 80);
    if (!cleanKey) continue;
    if (typeof v === 'string') {
      const trimmed = clampString(v, 3000);
      if (trimmed !== '') clean[cleanKey] = trimmed;
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      clean[cleanKey] = v;
    } else if (typeof v === 'boolean') {
      clean[cleanKey] = v;
    }
  }
  return clean;
}

export async function savePromptRecord(
  ownerId: string,
  input: {
    id?: string;
    projectId?: string;
    episodeId?: string;
    title: string;
    contentType: PromptContentType;
    targetAi: TargetAiModel;
    generationMethod: GenerationMethod;
    customTargetAi?: string;
    inputConfiguration: Record<string, string | number | boolean>;
    generatedPrompt: string;
    scenePrompts?: PromptSceneItem[];
    language: PromptOutputLanguage;
    versionNote?: string;
    existingRecord?: PromptRecord | null;
  }
): Promise<string> {
  const promptId = input.id || generateStableId('prm');
  const path = `users/${ownerId}/prompts/${promptId}`;
  const ref = doc(db, 'users', ownerId, 'prompts', promptId);

  const sanitizedConfig = sanitizeInputConfig(input.inputConfiguration);
  const cleanScenePrompts = input.scenePrompts
    ? input.scenePrompts.slice(0, 20).map((s) => ({
        sceneTitle: clampString(s.sceneTitle, 180) || 'صحنه',
        prompt: clampString(s.prompt, 4000),
      }))
    : undefined;

  try {
    if (input.existingRecord && input.id) {
      const prev = input.existingRecord;
      const nextVersion = Math.min(10000, (prev.version || 1) + 1);
      const prevHistory = Array.isArray(prev.versionHistory) ? prev.versionHistory : [];
      const archivedEntry: PromptVersionEntry = {
        version: prev.version || 1,
        prompt: clampString(prev.generatedPrompt, 4000),
        targetAi: prev.targetAi,
        generationMethod: prev.generationMethod || 'automatic',
        savedAtIso: new Date().toISOString(),
        note: clampString(input.versionNote || `نسخه ${prev.version || 1}`, 120),
      };
      const updatedHistory = [archivedEntry, ...prevHistory].slice(0, 20);

      await updateDoc(
        ref,
        stripUndefined({
          projectId: input.projectId ? clampString(input.projectId, 128) : undefined,
          episodeId: input.episodeId ? clampString(input.episodeId, 128) : undefined,
          title: clampString(input.title, 180) || 'پرامپت بدون عنوان',
          contentType: input.contentType,
          targetAi: input.targetAi,
          generationMethod: input.generationMethod,
          customTargetAi:
            input.targetAi === 'custom' && input.customTargetAi
              ? clampString(input.customTargetAi, 100)
              : undefined,
          inputConfiguration: sanitizedConfig,
          generatedPrompt: clampString(input.generatedPrompt, 20000),
          scenePrompts: cleanScenePrompts && cleanScenePrompts.length > 0 ? cleanScenePrompts : undefined,
          language: input.language,
          version: nextVersion,
          versionHistory: updatedHistory,
          updatedAt: serverTimestamp(),
        })
      );
      return promptId;
    }

    const initialHistory: PromptVersionEntry[] = [
      {
        version: 1,
        prompt: clampString(input.generatedPrompt, 4000),
        targetAi: input.targetAi,
        generationMethod: input.generationMethod,
        savedAtIso: new Date().toISOString(),
        note: clampString(input.versionNote || 'نسخه اولیه', 120),
      },
    ];

    await setDoc(
      ref,
      stripUndefined({
        id: promptId,
        ownerId,
        projectId: input.projectId ? clampString(input.projectId, 128) : undefined,
        episodeId: input.episodeId ? clampString(input.episodeId, 128) : undefined,
        title: clampString(input.title, 180) || 'پرامپت مهندسی‌شده',
        contentType: input.contentType,
        targetAi: input.targetAi,
        generationMethod: input.generationMethod,
        customTargetAi:
          input.targetAi === 'custom' && input.customTargetAi
            ? clampString(input.customTargetAi, 100)
            : undefined,
        inputConfiguration: sanitizedConfig,
        generatedPrompt: clampString(input.generatedPrompt, 20000),
        scenePrompts: cleanScenePrompts && cleanScenePrompts.length > 0 ? cleanScenePrompts : undefined,
        language: input.language,
        version: 1,
        versionHistory: initialHistory,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return promptId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePromptRecord(ownerId: string, promptId: string): Promise<void> {
  const path = `users/${ownerId}/prompts/${promptId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerId, 'prompts', promptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCustomPromptPreset(
  ownerId: string,
  input: {
    title: string;
    description: string;
    contentType: PromptContentType;
    targetAi: TargetAiModel;
    generationMethod?: GenerationMethod;
    inputConfiguration: Record<string, string | number | boolean>;
  }
): Promise<PromptPreset> {
  const presetId = generateStableId('prs');
  const path = `users/${ownerId}/promptPresets/${presetId}`;
  const payload = stripUndefined({
    id: presetId,
    ownerId,
    title: clampString(input.title, 140) || 'پریست سفارشی',
    description: clampString(input.description, 500),
    contentType: input.contentType,
    targetAi: input.targetAi,
    generationMethod: input.generationMethod || 'automatic',
    inputConfiguration: sanitizeInputConfig(input.inputConfiguration),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'users', ownerId, 'promptPresets', presetId), payload);
    return payload as unknown as PromptPreset;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCustomPromptPreset(ownerId: string, presetId: string): Promise<void> {
  const path = `users/${ownerId}/promptPresets/${presetId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerId, 'promptPresets', presetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
