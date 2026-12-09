import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { resolveTimestamp } from '../lib/persian';
import { fetchProviderStatus } from '../services/apiClient';
import {
  ActivityLog,
  Character,
  Episode,
  GenerationJob,
  MediaAsset,
  Project,
  ProviderStatusItem,
  Scene,
  ScriptDoc,
  StorageProviderItem,
  TimelineClip,
} from '../types/studio';
import { PromptPreset, PromptRecord } from '../types/promptEngineer';
import {
  ArchitectEpisode,
  ArchitectPromptPackage,
  PromptEngineerHandoff,
  StoryArchitectProject,
} from '../types/storyArchitect';
import { useAuth } from './AuthContext';

export type StudioRoute =
  | 'dashboard'
  | 'projects'
  | 'story_architect'
  | 'story'
  | 'characters'
  | 'scenes'
  | 'prompt_engineer'
  | 'storyboard'
  | 'media_gen'
  | 'library'
  | 'timeline'
  | 'settings';

interface StudioContextValue {
  route: StudioRoute;
  setRoute: (r: StudioRoute) => void;
  projects: Project[];
  projectsLoading: boolean;
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;
  activeProject: Project | null;
  episodes: Episode[];
  characters: Character[];
  scenes: Scene[];
  scripts: ScriptDoc[];
  assets: MediaAsset[];
  jobs: GenerationJob[];
  history: ActivityLog[];
  timeline: TimelineClip[];
  subLoading: boolean;
  providers: ProviderStatusItem[];
  storageProviders: StorageProviderItem[];
  refreshProviders: () => Promise<void>;
  assistantOpen: boolean;
  setAssistantOpen: (open: boolean) => void;
  savedPrompts: PromptRecord[];
  customPresets: PromptPreset[];
  architectProjects: StoryArchitectProject[];
  architectLoading: boolean;
  activeArchitectId: string | null;
  setActiveArchitectId: (id: string | null) => void;
  activeArchitectProject: StoryArchitectProject | null;
  architectEpisodes: ArchitectEpisode[];
  architectPromptPackages: ArchitectPromptPackage[];
  promptEngineerHandoff: PromptEngineerHandoff | null;
  sendToPromptEngineer: (handoff: PromptEngineerHandoff) => void;
  clearPromptEngineerHandoff: () => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

const ACTIVE_PROJECT_KEY = 'story_pixel_active_project_id';
const ACTIVE_ARCHITECT_KEY = 'story_pixel_active_architect_id';

function sortByTimestampDesc<T extends { updatedAt?: unknown; createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = resolveTimestamp(a.updatedAt ?? a.createdAt)?.getTime() ?? 0;
    const tb = resolveTimestamp(b.updatedAt ?? b.createdAt)?.getTime() ?? 0;
    return tb - ta;
  });
}

function reportSnapshotError(error: unknown, op: OperationType, path: string): void {
  try {
    handleFirestoreError(error, op, path);
  } catch {
    // Already logged with full FirestoreErrorInfo by handleFirestoreError; avoid uncaught async snapshot crash
  }
}

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const [route, setRoute] = useState<StudioRoute>('dashboard');
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ACTIVE_PROJECT_KEY);
    } catch {
      return null;
    }
  });

  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [scripts, setScripts] = useState<ScriptDoc[]>([]);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [jobs, setJobs] = useState<GenerationJob[]>([]);
  const [history, setHistory] = useState<ActivityLog[]>([]);
  const [timeline, setTimeline] = useState<TimelineClip[]>([]);
  const [subLoading, setSubLoading] = useState(false);

  const [providers, setProviders] = useState<ProviderStatusItem[]>([]);
  const [storageProviders, setStorageProviders] = useState<StorageProviderItem[]>([]);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [savedPrompts, setSavedPrompts] = useState<PromptRecord[]>([]);
  const [customPresets, setCustomPresets] = useState<PromptPreset[]>([]);
  const [architectProjects, setArchitectProjects] = useState<StoryArchitectProject[]>([]);
  const [architectLoading, setArchitectLoading] = useState(true);
  const [activeArchitectId, setActiveArchitectIdState] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ACTIVE_ARCHITECT_KEY);
    } catch {
      return null;
    }
  });
  const [architectEpisodes, setArchitectEpisodes] = useState<ArchitectEpisode[]>([]);
  const [architectPromptPackages, setArchitectPromptPackages] = useState<ArchitectPromptPackage[]>([]);
  const [promptEngineerHandoff, setPromptEngineerHandoff] = useState<PromptEngineerHandoff | null>(null);

  const setActiveProjectId = (id: string | null) => {
    setActiveProjectIdState(id);
    try {
      if (id) {
        localStorage.setItem(ACTIVE_PROJECT_KEY, id);
      } else {
        localStorage.removeItem(ACTIVE_PROJECT_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const setActiveArchitectId = (id: string | null) => {
    setActiveArchitectIdState(id);
    try {
      if (id) {
        localStorage.setItem(ACTIVE_ARCHITECT_KEY, id);
      } else {
        localStorage.removeItem(ACTIVE_ARCHITECT_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const sendToPromptEngineer = (handoff: PromptEngineerHandoff) => {
    setPromptEngineerHandoff(handoff);
    setRoute('prompt_engineer');
  };

  const clearPromptEngineerHandoff = () => {
    setPromptEngineerHandoff(null);
  };

  const refreshProviders = async () => {
    try {
      const res = await fetchProviderStatus();
      setProviders(res.providers);
      setStorageProviders(res.storageProviders);
    } catch {
      // Handled gracefully in UI
    }
  };

  useEffect(() => {
    refreshProviders();
  }, []);

  // Clear user-scoped active selection when signing out so switching accounts never retains stale IDs
  useEffect(() => {
    if (authReady && !user) {
      setActiveProjectIdState(null);
      setActiveArchitectIdState(null);
      setPromptEngineerHandoff(null);
      try {
        localStorage.removeItem(ACTIVE_PROJECT_KEY);
        localStorage.removeItem(ACTIVE_ARCHITECT_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, [authReady, user]);

  // Subscribe to user's projects
  useEffect(() => {
    if (!authReady || !user) {
      setProjects([]);
      setProjectsLoading(false);
      return;
    }

    setProjectsLoading(true);
    const q = query(collection(db, 'projects'), where('ownerId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = sortByTimestampDesc(snap.docs.map((d) => d.data() as Project));
        setProjects(list);
        setProjectsLoading(false);

        setActiveProjectIdState((prev) => {
          if (prev && list.some((p) => p.id === prev)) return prev;
          const firstActive = list.find((p) => !p.archived) || list[0] || null;
          const nextId = firstActive ? firstActive.id : null;
          try {
            if (nextId) localStorage.setItem(ACTIVE_PROJECT_KEY, nextId);
          } catch {
            // ignore
          }
          return nextId;
        });
      },
      (err) => {
        setProjectsLoading(false);
        reportSnapshotError(err, OperationType.LIST, 'projects');
      }
    );

    return () => unsub();
  }, [authReady, user]);

  // Subscribe to user's saved prompts & custom presets
  useEffect(() => {
    if (!authReady || !user) {
      setSavedPrompts([]);
      setCustomPresets([]);
      return;
    }

    const uid = user.uid;
    const unsubPrompts = onSnapshot(
      query(collection(db, 'users', uid, 'prompts'), where('ownerId', '==', uid)),
      (snap) => setSavedPrompts(sortByTimestampDesc(snap.docs.map((d) => d.data() as PromptRecord))),
      (err) => reportSnapshotError(err, OperationType.LIST, `users/${uid}/prompts`)
    );

    const unsubPresets = onSnapshot(
      query(collection(db, 'users', uid, 'promptPresets'), where('ownerId', '==', uid)),
      (snap) => setCustomPresets(sortByTimestampDesc(snap.docs.map((d) => d.data() as PromptPreset))),
      (err) => reportSnapshotError(err, OperationType.LIST, `users/${uid}/promptPresets`)
    );

    return () => {
      unsubPrompts();
      unsubPresets();
    };
  }, [authReady, user]);

  // Subscribe to user's AI Story Architect projects
  useEffect(() => {
    if (!authReady || !user) {
      setArchitectProjects([]);
      setArchitectLoading(false);
      return;
    }

    setArchitectLoading(true);
    const uid = user.uid;
    const unsubArchitect = onSnapshot(
      query(collection(db, 'users', uid, 'storyArchitect'), where('ownerId', '==', uid)),
      (snap) => {
        const list = sortByTimestampDesc(snap.docs.map((d) => d.data() as StoryArchitectProject));
        setArchitectProjects(list);
        setArchitectLoading(false);
        setActiveArchitectIdState((prev) => {
          if (prev && list.some((p) => p.id === prev)) return prev;
          const nextId = list[0]?.id || null;
          try {
            if (nextId) localStorage.setItem(ACTIVE_ARCHITECT_KEY, nextId);
          } catch {
            // ignore
          }
          return nextId;
        });
      },
      (err) => {
        setArchitectLoading(false);
        reportSnapshotError(err, OperationType.LIST, `users/${uid}/storyArchitect`);
      }
    );

    return () => unsubArchitect();
  }, [authReady, user]);

  // Subscribe to active Story Architect project's episodes & prompt packages
  useEffect(() => {
    if (!authReady || !user || !activeArchitectId) {
      setArchitectEpisodes([]);
      setArchitectPromptPackages([]);
      return;
    }

    const uid = user.uid;
    const aid = activeArchitectId;

    const unsubEps = onSnapshot(
      query(collection(db, 'users', uid, 'storyArchitect', aid, 'episodes'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ArchitectEpisode);
        list.sort((a, b) => a.episodeNumber - b.episodeNumber);
        setArchitectEpisodes(list);
      },
      (err) => reportSnapshotError(err, OperationType.LIST, `users/${uid}/storyArchitect/${aid}/episodes`)
    );

    const unsubPkgs = onSnapshot(
      query(collection(db, 'users', uid, 'storyArchitect', aid, 'promptPackages'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ArchitectPromptPackage);
        list.sort((a, b) => a.episodeNumber - b.episodeNumber);
        setArchitectPromptPackages(list);
      },
      (err) => reportSnapshotError(err, OperationType.LIST, `users/${uid}/storyArchitect/${aid}/promptPackages`)
    );

    return () => {
      unsubEps();
      unsubPkgs();
    };
  }, [authReady, user, activeArchitectId]);

  // Subscribe to active project's subcollections
  useEffect(() => {
    if (!authReady || !user || !activeProjectId) {
      setEpisodes([]);
      setCharacters([]);
      setScenes([]);
      setScripts([]);
      setAssets([]);
      setJobs([]);
      setHistory([]);
      setTimeline([]);
      return;
    }

    setSubLoading(true);
    const pid = activeProjectId;
    const uid = user.uid;

    const unsubs = [
      onSnapshot(
        query(collection(db, 'projects', pid, 'episodes'), where('ownerId', '==', uid)),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as Episode);
          list.sort((a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber);
          setEpisodes(list);
          setSubLoading(false);
        },
        (err) => {
          setSubLoading(false);
          reportSnapshotError(err, OperationType.LIST, `projects/${pid}/episodes`);
        }
      ),
      onSnapshot(
        query(collection(db, 'projects', pid, 'characters'), where('ownerId', '==', uid)),
        (snap) => setCharacters(sortByTimestampDesc(snap.docs.map((d) => d.data() as Character))),
        (err) => reportSnapshotError(err, OperationType.LIST, `projects/${pid}/characters`)
      ),
      onSnapshot(
        query(collection(db, 'projects', pid, 'scenes'), where('ownerId', '==', uid)),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as Scene);
          list.sort((a, b) => a.orderIndex - b.orderIndex || a.sceneNumber - b.sceneNumber);
          setScenes(list);
        },
        (err) => reportSnapshotError(err, OperationType.LIST, `projects/${pid}/scenes`)
      ),
      onSnapshot(
        query(collection(db, 'projects', pid, 'scripts'), where('ownerId', '==', uid)),
        (snap) => setScripts(sortByTimestampDesc(snap.docs.map((d) => d.data() as ScriptDoc))),
        (err) => reportSnapshotError(err, OperationType.LIST, `projects/${pid}/scripts`)
      ),
      onSnapshot(
        query(collection(db, 'projects', pid, 'assets'), where('ownerId', '==', uid)),
        (snap) => setAssets(sortByTimestampDesc(snap.docs.map((d) => d.data() as MediaAsset))),
        (err) => reportSnapshotError(err, OperationType.LIST, `projects/${pid}/assets`)
      ),
      onSnapshot(
        query(collection(db, 'projects', pid, 'jobs'), where('ownerId', '==', uid)),
        (snap) => setJobs(sortByTimestampDesc(snap.docs.map((d) => d.data() as GenerationJob))),
        (err) => reportSnapshotError(err, OperationType.LIST, `projects/${pid}/jobs`)
      ),
      onSnapshot(
        query(collection(db, 'projects', pid, 'history'), where('ownerId', '==', uid)),
        (snap) => setHistory(sortByTimestampDesc(snap.docs.map((d) => d.data() as ActivityLog))),
        (err) => reportSnapshotError(err, OperationType.LIST, `projects/${pid}/history`)
      ),
      onSnapshot(
        query(collection(db, 'projects', pid, 'timeline'), where('ownerId', '==', uid)),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as TimelineClip);
          list.sort((a, b) => a.orderIndex - b.orderIndex || a.startSeconds - b.startSeconds);
          setTimeline(list);
        },
        (err) => reportSnapshotError(err, OperationType.LIST, `projects/${pid}/timeline`)
      ),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, user, activeProjectId]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  const activeArchitectProject = useMemo(
    () => architectProjects.find((p) => p.id === activeArchitectId) || null,
    [architectProjects, activeArchitectId]
  );

  return (
    <StudioContext.Provider
      value={{
        route,
        setRoute,
        projects,
        projectsLoading,
        activeProjectId,
        setActiveProjectId,
        activeProject,
        episodes,
        characters,
        scenes,
        scripts,
        assets,
        jobs,
        history,
        timeline,
        subLoading,
        providers,
        storageProviders,
        refreshProviders,
        assistantOpen,
        setAssistantOpen,
        savedPrompts,
        customPresets,
        architectProjects,
        architectLoading,
        activeArchitectId,
        setActiveArchitectId,
        activeArchitectProject,
        architectEpisodes,
        architectPromptPackages,
        promptEngineerHandoff,
        sendToPromptEngineer,
        clearPromptEngineerHandoff,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider');
  }
  return ctx;
}
