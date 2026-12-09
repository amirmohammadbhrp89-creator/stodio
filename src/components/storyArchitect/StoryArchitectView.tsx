import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatPersianNumber, generateStableId } from '../../lib/persian';
import { requestStoryArchitectAction } from '../../services/apiClient';
import {
  createArchitectProject,
  deleteArchitectProjectCascade,
  replaceArchitectEpisodes,
  saveArchitectPromptPackage,
  updateArchitectEpisode,
  updateArchitectProject,
} from '../../services/storyArchitectFirestore';
import {
  ARCHITECT_PHASES,
  ArchitectEpisode,
  ArchitectPhaseId,
  ArchitectPromptItem,
  ArchitectPromptPackage,
  ArchitectScene,
  EpisodePlanSnapshot,
  getFormatLabel,
  mapPromptItemToEngineerHandoff,
  StoryIdeaVersion,
  StoryProjectConfig,
  StoryWorldBible,
  WORKFLOW_STATUS_LABELS,
} from '../../types/storyArchitect';
import { PhaseConfigPanel } from './PhaseConfigPanel';
import { PhaseIdeaPanel } from './PhaseIdeaPanel';
import { PhaseEpisodesPanel } from './PhaseEpisodesPanel';
import { PhaseScreenplayPanel } from './PhaseScreenplayPanel';
import { PhaseWorldBiblePanel } from './PhaseWorldBiblePanel';
import { PhasePromptsAndGuidePanel } from './PhasePromptsAndGuidePanel';

export function StoryArchitectView() {
  const { user } = useAuth();
  const {
    architectProjects,
    architectLoading,
    activeArchitectId,
    setActiveArchitectId,
    activeArchitectProject,
    architectEpisodes,
    architectPromptPackages,
    sendToPromptEngineer,
  } = useStudio();

  const [selectedEpisodeId, setSelectedEpisodeId] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (architectEpisodes.length > 0 && !architectEpisodes.some((e) => e.id === selectedEpisodeId)) {
      setSelectedEpisodeId(architectEpisodes[0].id);
    }
  }, [architectEpisodes, selectedEpisodeId]);

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const showNotice = (msg: string) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setNoticeMsg(msg);
    noticeTimerRef.current = setTimeout(() => setNoticeMsg(null), 3500);
  };

  const handleCreateNewArchitect = async () => {
    if (!user) return;
    setBusyAction('create_project');
    setErrorMsg(null);
    try {
      const created = await createArchitectProject(user.uid, {
        title: `پروژه داستانی ${formatPersianNumber(architectProjects.length + 1)}`,
      });
      setActiveArchitectId(created.id);
      showNotice('پروژه جدید معمار هوشمند داستان ساخته شد.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ساخت پروژه با خطا مواجه شد.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteArchitect = async (id: string) => {
    if (!user) return;
    setBusyAction('delete_project');
    setErrorMsg(null);
    try {
      await deleteArchitectProjectCascade(user.uid, id);
      if (activeArchitectId === id) {
        const next = architectProjects.find((p) => p.id !== id);
        setActiveArchitectId(next?.id || null);
      }
      setConfirmDeleteId(null);
      showNotice('پروژه معمار داستان حذف شد.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'حذف پروژه ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const project = activeArchitectProject;
  const activePhase: ArchitectPhaseId = project?.currentPhase || 'config';

  const approvedScriptsCount = useMemo(
    () => architectEpisodes.filter((e) => e.scriptStatus === 'APPROVED').length,
    [architectEpisodes]
  );

  const phaseAvailability = useMemo(() => {
    if (!project) {
      return {
        config: true,
        idea: false,
        episodes: false,
        screenplay: false,
        bible: false,
        prompts: false,
        guide: false,
      };
    }
    const configApproved = project.phaseStatuses.config === 'APPROVED';
    const ideaApproved = project.phaseStatuses.idea === 'APPROVED';
    const episodesApproved = project.phaseStatuses.episodes === 'APPROVED';
    const anyScriptApproved = approvedScriptsCount > 0;
    const anyPackageExists = architectPromptPackages.length > 0;

    return {
      config: true,
      idea: configApproved,
      episodes: ideaApproved,
      screenplay: episodesApproved,
      bible: ideaApproved,
      prompts: episodesApproved && anyScriptApproved,
      guide: episodesApproved && (anyPackageExists || anyScriptApproved),
    };
  }, [project, approvedScriptsCount, architectPromptPackages.length]);

  const progressPercent = useMemo(() => {
    if (!project) return 0;
    let done = 0;
    if (project.phaseStatuses.config === 'APPROVED') done += 1;
    if (project.phaseStatuses.idea === 'APPROVED') done += 1;
    if (project.phaseStatuses.episodes === 'APPROVED') done += 1;
    if (approvedScriptsCount > 0) done += 1;
    if (project.worldBible.characters.length > 0) done += 1;
    if (architectPromptPackages.length > 0) done += 1;
    if (architectPromptPackages.some((p) => p.status === 'APPROVED')) done += 1;
    return Math.round((done / 7) * 100);
  }, [project, approvedScriptsCount, architectPromptPackages]);

  const handleSelectPhase = async (phase: ArchitectPhaseId) => {
    if (!user || !project || !phaseAvailability[phase]) return;
    setErrorMsg(null);
    try {
      await updateArchitectProject(user.uid, project.id, { currentPhase: phase });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تغییر مرحله با خطا مواجه شد.');
    }
  };

  // ---------- Phase 1 Handlers ----------
  const handleSaveConfigDraft = async (title: string, config: StoryProjectConfig) => {
    if (!user || !project) return;
    setBusyAction('save_config');
    setErrorMsg(null);
    try {
      await updateArchitectProject(user.uid, project.id, {
        title,
        config,
        phaseStatuses: { ...project.phaseStatuses, config: 'DRAFT' },
      });
      showNotice('پیش‌نویس پیکربندی ذخیره شد.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ذخیره تنظیمات ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleApproveConfig = async (title: string, config: StoryProjectConfig) => {
    if (!user || !project) return;
    setBusyAction('approve_config');
    setErrorMsg(null);
    try {
      await updateArchitectProject(user.uid, project.id, {
        title,
        config,
        currentPhase: 'idea',
        phaseStatuses: { ...project.phaseStatuses, config: 'APPROVED' },
      });
      showNotice('پیکربندی اولیه تأیید شد. اکنون می‌توانید ایده داستان را تولید کنید.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تأیید پیکربندی ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  // ---------- Phase 2 Handlers ----------
  const handleGenerateIdea = async (isRethink: boolean, userDirection?: string) => {
    if (!user || !project) return;
    setBusyAction('generate_idea');
    setErrorMsg(null);
    try {
      const existingVersions = [...(project.ideaVersions || [])];
      if (isRethink && project.currentIdea) {
        const markedRejected: StoryIdeaVersion = { ...project.currentIdea, status: 'REJECTED' };
        const idx = existingVersions.findIndex((v) => v.id === markedRejected.id);
        if (idx >= 0) existingVersions[idx] = markedRejected;
        else existingVersions.unshift(markedRejected);
      }

      const res = await requestStoryArchitectAction<{
        title: string;
        shortSummary: string;
        corePremise: string;
        genre: string;
        uniqueHook: string;
        audienceAppeal: string;
      }>({
        action: 'generate_idea',
        config: project.config,
        previousIdeas: isRethink
          ? existingVersions.map((v) => ({
              title: v.title,
              shortSummary: v.shortSummary,
              corePremise: v.corePremise,
              genre: v.genre,
              uniqueHook: v.uniqueHook,
              audienceAppeal: v.audienceAppeal,
            }))
          : undefined,
        userInstruction: userDirection,
      });

      const nextVerNum = existingVersions.reduce((m, v) => Math.max(m, v.version), 0) + 1;
      const newIdea: StoryIdeaVersion = {
        id: generateStableId('idea'),
        version: nextVerNum,
        title: res.data.title,
        shortSummary: res.data.shortSummary,
        corePremise: res.data.corePremise,
        genre: res.data.genre,
        uniqueHook: res.data.uniqueHook,
        audienceAppeal: res.data.audienceAppeal,
        status: 'PENDING_APPROVAL',
        createdAtIso: new Date().toISOString(),
      };

      const updatedVersions = [newIdea, ...existingVersions].slice(0, 25);
      await updateArchitectProject(user.uid, project.id, {
        currentIdea: newIdea,
        ideaVersions: updatedVersions,
        phaseStatuses: { ...project.phaseStatuses, idea: 'PENDING_APPROVAL' },
      });
      showNotice(isRethink ? 'ایده کاملاً جدید ساخته شد و نسخه قبلی در تاریخچه محفوظ ماند.' : 'ایده اولیه با Gemini تولید شد.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تولید ایده با خطا مواجه شد.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveManualIdeaEdit = async (edited: StoryIdeaVersion) => {
    if (!user || !project) return;
    setBusyAction('edit_idea');
    setErrorMsg(null);
    try {
      const existing = [...(project.ideaVersions || [])];
      const nextVerNum = existing.reduce((m, v) => Math.max(m, v.version), 0) + 1;
      const revisedIdea: StoryIdeaVersion = {
        ...edited,
        id: generateStableId('idea'),
        version: nextVerNum,
        status: 'REVISED',
        userEdited: true,
        createdAtIso: new Date().toISOString(),
      };
      await updateArchitectProject(user.uid, project.id, {
        title: revisedIdea.title || project.title,
        currentIdea: revisedIdea,
        ideaVersions: [revisedIdea, ...existing].slice(0, 25),
        phaseStatuses: { ...project.phaseStatuses, idea: 'REVISED' },
      });
      showNotice('ویرایش دستی ایده ذخیره شد. برای رفتن به مرحله بعد روی «تأیید ایده» کلیک کنید.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ذخیره ویرایش دستی ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRestoreIdeaVersion = async (ver: StoryIdeaVersion) => {
    if (!user || !project) return;
    setErrorMsg(null);
    try {
      await updateArchitectProject(user.uid, project.id, {
        currentIdea: { ...ver, status: 'PENDING_APPROVAL' },
        phaseStatuses: { ...project.phaseStatuses, idea: 'PENDING_APPROVAL' },
      });
      showNotice(`نسخه ${formatPersianNumber(ver.version)} بازیابی شد.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'بازیابی نسخه ایده ناموفق بود.');
    }
  };

  const handleApproveIdea = async (idea: StoryIdeaVersion) => {
    if (!user || !project) return;
    setBusyAction('approve_idea');
    setErrorMsg(null);
    try {
      const approvedIdea: StoryIdeaVersion = { ...idea, status: 'APPROVED' };
      const updatedVersions = (project.ideaVersions || []).map((v) =>
        v.id === approvedIdea.id ? approvedIdea : v
      );
      await updateArchitectProject(user.uid, project.id, {
        title: approvedIdea.title || project.title,
        currentIdea: approvedIdea,
        ideaVersions: updatedVersions,
        currentPhase: 'episodes',
        phaseStatuses: { ...project.phaseStatuses, idea: 'APPROVED' },
      });
      showNotice('ایده تأیید شد! اکنون مرحله قسمت‌بندی و انجیل داستان باز شده است.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تأیید ایده ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  // ---------- Phase 3 Handlers ----------
  const handleGenerateEpisodes = async (isRethink: boolean, userDirection?: string) => {
    if (!user || !project || !project.currentIdea) return;
    setBusyAction('generate_episodes');
    setErrorMsg(null);
    try {
      const prevHistory = [...(project.episodePlanHistory || [])];
      if (isRethink && architectEpisodes.length > 0) {
        const snapshot: EpisodePlanSnapshot = {
          version: project.episodePlanVersion || 1,
          createdAtIso: new Date().toISOString(),
          status: 'REJECTED',
          episodes: architectEpisodes.map((e) => ({
            episodeNumber: e.episodeNumber,
            title: e.title,
            summary: e.summary,
            mainEvent: e.mainEvent,
            climax: e.climax,
            endingStyle: e.endingStyle,
          })),
        };
        prevHistory.unshift(snapshot);
      }

      const res = await requestStoryArchitectAction<{
        episodes: Array<{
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
        }>;
      }>({
        action: 'generate_episodes',
        config: project.config,
        approvedIdea: project.currentIdea,
        worldBible: project.worldBible,
        previousEpisodePlans: isRethink
          ? prevHistory.map((h) => ({
              version: h.version,
              titlesSummary: h.episodes.map((e) => `${e.episodeNumber}. ${e.title}: ${e.mainEvent}`).join(' | '),
            }))
          : undefined,
        userInstruction: userDirection,
      });

      const created = await replaceArchitectEpisodes(user.uid, project.id, res.data.episodes);
      const nextPlanVersion = (project.episodePlanVersion || 0) + 1;
      await updateArchitectProject(user.uid, project.id, {
        episodePlanVersion: nextPlanVersion,
        episodePlanStatus: 'PENDING_APPROVAL',
        episodePlanHistory: prevHistory.slice(0, 15),
        phaseStatuses: { ...project.phaseStatuses, episodes: 'PENDING_APPROVAL' },
      });
      if (created[0]) setSelectedEpisodeId(created[0].id);
      showNotice(
        `دقیقاً ${formatPersianNumber(created.length)} قسمت با موفقیت طراحی و ذخیره شد.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'طراحی قسمت‌بندی با خطا مواجه شد.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateEpisodePlan = async (ep: ArchitectEpisode) => {
    if (!user || !project) return;
    setErrorMsg(null);
    try {
      await updateArchitectEpisode(user.uid, project.id, ep.id, ep.episodeNumber, {
        title: ep.title,
        summary: ep.summary,
        mainEvent: ep.mainEvent,
        dramaticGoal: ep.dramaticGoal,
        storyProgression: ep.storyProgression,
        characterProgression: ep.characterProgression,
        prevConnection: ep.prevConnection,
        nextConnection: ep.nextConnection,
        climax: ep.climax,
        endingStyle: ep.endingStyle,
        durationMinutes: ep.durationMinutes,
      });
      showNotice(`تغییرات قسمت ${formatPersianNumber(ep.episodeNumber)} ذخیره شد.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ذخیره تغییرات قسمت ناموفق بود.');
    }
  };

  const handleApproveEpisodePlan = async () => {
    if (!user || !project) return;
    setBusyAction('approve_episodes');
    setErrorMsg(null);
    try {
      await updateArchitectProject(user.uid, project.id, {
        episodePlanStatus: 'APPROVED',
        currentPhase: 'screenplay',
        phaseStatuses: { ...project.phaseStatuses, episodes: 'APPROVED' },
      });
      showNotice('قسمت‌بندی تأیید شد! اکنون می‌توانید فیلم‌نامه هر قسمت را مستقل نگارش کنید.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تأیید قسمت‌بندی ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  // ---------- Phase 4 Handlers ----------
  const handleGenerateScreenplay = async (episode: ArchitectEpisode, userInstruction?: string) => {
    if (!user || !project || !project.currentIdea) return;
    setBusyAction('generate_screenplay');
    setErrorMsg(null);
    try {
      const res = await requestStoryArchitectAction<{
        title: string;
        scriptSummary: string;
        charactersPresent: string[];
        scenes: ArchitectScene[];
        episodeEnding: string;
      }>({
        action: 'generate_screenplay',
        config: project.config,
        approvedIdea: project.currentIdea,
        worldBible: project.worldBible,
        targetEpisode: episode,
        userInstruction,
      });

      const nextVer = (episode.scriptVersion || 0) + 1;
      const prevVersions = [...(episode.scriptVersions || [])];
      if ((episode.scenes?.length || 0) > 0) {
        prevVersions.unshift({
          version: episode.scriptVersion || 1,
          savedAtIso: new Date().toISOString(),
          note: userInstruction ? `بازنویسی: ${userInstruction.slice(0, 80)}` : 'نسخه قبلی پیش از بازنویسی کامل',
          sceneCount: episode.scenes?.length || 0,
          scriptSummary: (episode.scriptSummary || episode.summary || '').slice(0, 200),
        });
      }

      await updateArchitectEpisode(user.uid, project.id, episode.id, episode.episodeNumber, {
        scriptVersion: nextVer,
        scriptStatus: 'PENDING_APPROVAL',
        scriptSummary: res.data.scriptSummary,
        charactersPresent: res.data.charactersPresent,
        scenes: res.data.scenes,
        episodeEnding: res.data.episodeEnding,
        scriptVersions: prevVersions.slice(0, 10),
      });
      await updateArchitectProject(user.uid, project.id, {
        phaseStatuses: { ...project.phaseStatuses, screenplay: 'PENDING_APPROVAL' },
      });
      showNotice(
        `فیلم‌نامه قسمت ${formatPersianNumber(episode.episodeNumber)} با ${formatPersianNumber(
          res.data.scenes.length
        )} سکانس مستقل تولید شد.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تولید فیلم‌نامه ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRewriteScene = async (episode: ArchitectEpisode, sceneId: string, instruction: string) => {
    if (!user || !project || !project.currentIdea) return;
    setBusyAction(`rewrite_scene:${sceneId}`);
    setErrorMsg(null);
    try {
      const res = await requestStoryArchitectAction<ArchitectScene>({
        action: 'rewrite_scene',
        config: project.config,
        approvedIdea: project.currentIdea,
        worldBible: project.worldBible,
        targetEpisode: episode,
        targetSceneId: sceneId,
        userInstruction: instruction,
      });

      const updatedScenes = (episode.scenes || []).map((s) =>
        s.sceneId === sceneId ? { ...res.data, sceneId, sceneNumber: s.sceneNumber } : s
      );
      await updateArchitectEpisode(user.uid, project.id, episode.id, episode.episodeNumber, {
        scenes: updatedScenes,
        scriptStatus: 'REVISED',
        scriptVersion: (episode.scriptVersion || 1) + 1,
      });
      showNotice(`فقط سکانس ${sceneId} بازنویسی شد (سایر سکانس‌ها و قسمت‌ها بدون تغییر باقی ماندند).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'بازنویسی سکانس ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePolishDialogues = async (
    episode: ArchitectEpisode,
    sceneId?: string,
    instruction?: string
  ) => {
    if (!user || !project || !project.currentIdea) return;
    setBusyAction(sceneId ? `polish_scene:${sceneId}` : 'polish_dialogues');
    setErrorMsg(null);
    try {
      const res = await requestStoryArchitectAction<{
        scenes: Array<{ sceneId: string; dialogue: string; emotions: string }>;
      }>({
        action: 'polish_dialogues',
        config: project.config,
        approvedIdea: project.currentIdea,
        worldBible: project.worldBible,
        targetEpisode: episode,
        targetSceneId: sceneId,
        userInstruction: instruction,
      });

      const patchMap = new Map(res.data.scenes.map((s) => [s.sceneId, s]));
      const updatedScenes = (episode.scenes || []).map((s) => {
        const patch = patchMap.get(s.sceneId);
        return patch ? { ...s, dialogue: patch.dialogue, emotions: patch.emotions || s.emotions } : s;
      });
      await updateArchitectEpisode(user.uid, project.id, episode.id, episode.episodeNumber, {
        scenes: updatedScenes,
        scriptStatus: 'REVISED',
        scriptVersion: (episode.scriptVersion || 1) + 1,
      });
      showNotice(sceneId ? `دیالوگ سکانس ${sceneId} اصلاح شد.` : 'دیالوگ‌های کل قسمت بازپردازی شد.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'اصلاح دیالوگ‌ها ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveManualEpisodeScript = async (ep: ArchitectEpisode) => {
    if (!user || !project) return;
    setErrorMsg(null);
    try {
      await updateArchitectEpisode(user.uid, project.id, ep.id, ep.episodeNumber, {
        scriptSummary: ep.scriptSummary,
        episodeEnding: ep.episodeEnding,
        scenes: ep.scenes,
        scriptStatus: 'REVISED',
      });
      showNotice('تغییرات دستی فیلم‌نامه ذخیره شد.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ذخیره تغییرات فیلم‌نامه ناموفق بود.');
    }
  };

  const handleApproveEpisodeScript = async (ep: ArchitectEpisode) => {
    if (!user || !project) return;
    setBusyAction('approve_script');
    setErrorMsg(null);
    try {
      await updateArchitectEpisode(user.uid, project.id, ep.id, ep.episodeNumber, {
        scriptStatus: 'APPROVED',
      });
      await updateArchitectProject(user.uid, project.id, {
        phaseStatuses: { ...project.phaseStatuses, screenplay: 'APPROVED' },
      });
      showNotice(
        `فیلم‌نامه قسمت ${formatPersianNumber(ep.episodeNumber)} تأیید شد! اکنون بسته پرامپت برای این قسمت فعال است.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تأیید فیلم‌نامه ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  // ---------- Phase 5 Handlers ----------
  const handleBuildBible = async () => {
    if (!user || !project || !project.currentIdea) return;
    setBusyAction('build_bible');
    setErrorMsg(null);
    try {
      const res = await requestStoryArchitectAction<Omit<StoryWorldBible, 'consistencyWarnings'>>({
        action: 'build_bible',
        config: project.config,
        approvedIdea: project.currentIdea,
        episodes: architectEpisodes,
        worldBible: project.worldBible,
      });
      const updated: StoryWorldBible = {
        ...project.worldBible,
        characters: res.data.characters || [],
        locations: res.data.locations || [],
        worldRules: res.data.worldRules || [],
        timelineEvents: res.data.timelineEvents || [],
        majorEvents: res.data.majorEvents || [],
        updatedAtIso: new Date().toISOString(),
      };
      await updateArchitectProject(user.uid, project.id, {
        worldBible: updated,
        phaseStatuses: { ...project.phaseStatuses, bible: 'APPROVED' },
      });
      showNotice('انجیل شخصیت و دنیای داستان با Gemini استخراج و ذخیره شد.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'استخراج انجیل داستان ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAuditBible = async () => {
    if (!user || !project || !project.currentIdea) return;
    setBusyAction('audit_bible');
    setErrorMsg(null);
    try {
      const res = await requestStoryArchitectAction<{
        auditSummary: string;
        warnings: StoryWorldBible['consistencyWarnings'];
      }>({
        action: 'audit_bible',
        config: project.config,
        approvedIdea: project.currentIdea,
        episodes: architectEpisodes,
        worldBible: project.worldBible,
      });
      await updateArchitectProject(user.uid, project.id, {
        worldBible: {
          ...project.worldBible,
          lastAuditSummary: res.data.auditSummary,
          consistencyWarnings: res.data.warnings || [],
          updatedAtIso: new Date().toISOString(),
        },
      });
      showNotice('بررسی تناقض‌های داستانی و ثبات شخصیت‌ها انجام شد.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'بررسی تناقض‌ها ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveBible = async (bible: StoryWorldBible) => {
    if (!user || !project) return;
    setErrorMsg(null);
    try {
      await updateArchitectProject(user.uid, project.id, {
        worldBible: bible,
        phaseStatuses: { ...project.phaseStatuses, bible: 'APPROVED' },
      });
      showNotice('انجیل شخصیت و دنیای داستان ذخیره شد.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ذخیره انجیل داستان ناموفق بود.');
    }
  };

  // ---------- Phase 6, 7 & 8 Handlers ----------
  const handleGeneratePromptPackage = async (
    episode: ArchitectEpisode,
    includeCodeBased: boolean,
    userNotes?: string
  ) => {
    if (!user || !project || !project.currentIdea) return;
    setBusyAction('generate_package');
    setErrorMsg(null);
    try {
      const res = await requestStoryArchitectAction<{
        masterPrompt: ArchitectPromptItem;
        characterPrompts: ArchitectPromptItem[];
        scenePrompts: ArchitectPromptItem[];
        imagePrompts: ArchitectPromptItem[];
        videoPrompts: ArchitectPromptItem[];
        audioPrompts: ArchitectPromptItem[];
        codeBasedPrompts: ArchitectPromptItem[];
        executionOrder: string[];
      }>({
        action: 'generate_prompt_package',
        config: project.config,
        approvedIdea: project.currentIdea,
        worldBible: project.worldBible,
        targetEpisode: episode,
        includeCodeBased,
        userInstruction: userNotes,
      });

      const existingPkg = architectPromptPackages.find((p) => p.episodeId === episode.id) || null;
      await saveArchitectPromptPackage(user.uid, project.id, {
        existingPackage: existingPkg,
        episodeId: episode.id,
        episodeNumber: episode.episodeNumber,
        episodeTitle: episode.title,
        includeCodeBased,
        status: 'PENDING_APPROVAL',
        ...res.data,
        versionNote: includeCodeBased ? 'بسته کامل + کدنویسی واقعی' : 'بسته کامل پرامپت اجرایی',
      });
      await updateArchitectEpisode(user.uid, project.id, episode.id, episode.episodeNumber, {
        promptStatus: 'PENDING_APPROVAL',
      });
      await updateArchitectProject(user.uid, project.id, {
        phaseStatuses: { ...project.phaseStatuses, prompts: 'PENDING_APPROVAL' },
      });
      showNotice(`بسته پرامپت و راهنمای اجرای قسمت ${formatPersianNumber(episode.episodeNumber)} تولید و ذخیره شد.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تولید بسته پرامپت ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdatePromptItem = async (pkg: ArchitectPromptPackage, updatedItem: ArchitectPromptItem) => {
    if (!user || !project) return;
    setErrorMsg(null);
    try {
      const replaceIn = (list: ArchitectPromptItem[]) =>
        list.map((it) => (it.id === updatedItem.id ? updatedItem : it));
      await saveArchitectPromptPackage(user.uid, project.id, {
        existingPackage: pkg,
        episodeId: pkg.episodeId,
        episodeNumber: pkg.episodeNumber,
        episodeTitle: pkg.episodeTitle,
        includeCodeBased: pkg.includeCodeBased,
        status: 'REVISED',
        masterPrompt: pkg.masterPrompt.id === updatedItem.id ? updatedItem : pkg.masterPrompt,
        characterPrompts: replaceIn(pkg.characterPrompts),
        scenePrompts: replaceIn(pkg.scenePrompts),
        imagePrompts: replaceIn(pkg.imagePrompts),
        videoPrompts: replaceIn(pkg.videoPrompts),
        audioPrompts: replaceIn(pkg.audioPrompts),
        codeBasedPrompts: replaceIn(pkg.codeBasedPrompts),
        executionOrder: pkg.executionOrder,
        versionNote: `ویرایش دستی: ${updatedItem.title}`,
      });
      showNotice('تغییرات پرامپت ذخیره شد.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ذخیره تغییرات پرامپت ناموفق بود.');
    }
  };

  const handleApprovePackage = async (pkg: ArchitectPromptPackage) => {
    if (!user || !project) return;
    setErrorMsg(null);
    try {
      await saveArchitectPromptPackage(user.uid, project.id, {
        existingPackage: pkg,
        episodeId: pkg.episodeId,
        episodeNumber: pkg.episodeNumber,
        episodeTitle: pkg.episodeTitle,
        includeCodeBased: pkg.includeCodeBased,
        status: 'APPROVED',
        masterPrompt: pkg.masterPrompt,
        characterPrompts: pkg.characterPrompts,
        scenePrompts: pkg.scenePrompts,
        imagePrompts: pkg.imagePrompts,
        videoPrompts: pkg.videoPrompts,
        audioPrompts: pkg.audioPrompts,
        codeBasedPrompts: pkg.codeBasedPrompts,
        executionOrder: pkg.executionOrder,
        versionNote: 'تأیید نهایی بسته پرامپت',
      });
      await updateArchitectProject(user.uid, project.id, {
        currentPhase: 'guide',
        phaseStatuses: { ...project.phaseStatuses, prompts: 'APPROVED', guide: 'APPROVED' },
      });
      showNotice('بسته پرامپت تأیید شد و راهنمای اجرا آماده است.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تأیید نهایی بسته پرامپت ناموفق بود.');
    }
  };

  const handleHandoffToPromptEngineer = (episode: ArchitectEpisode, item?: ArchitectPromptItem) => {
    if (!project) return;
    const handoff = mapPromptItemToEngineerHandoff({ project, episode, item });
    sendToPromptEngineer(handoff);
  };

  return (
    <div className="space-y-6">
      {/* Studio Header & Project Selector */}
      <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">معمار هوشمند داستان</h1>
              <p className="text-xs text-slate-400" dir="ltr">
                AI STORY ARCHITECT · COMPLETE CINEMATIC DEVELOPMENT WORKFLOW
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
            مسیر مرحله‌به‌مرحله و قابل کنترل از «نداشتن ایده» تا ایده تأییدشده، قسمت‌بندی دقیق، فیلم‌نامه کامل، انجیل
            شخصیت و دنیا، و بسته پرامپت اجرایی هر قسمت. هیچ مرحله‌ای بدون تأیید شما نهایی نمی‌شود.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {architectProjects.length > 0 && (
            <select
              value={activeArchitectId || ''}
              onChange={(e) => setActiveArchitectId(e.target.value || null)}
              className="bg-[#0E111A] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 max-w-[240px] focus:outline-none focus:border-violet-500"
            >
              {architectProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            disabled={busyAction === 'create_project'}
            onClick={handleCreateNewArchitect}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>پروژه داستانی جدید</span>
          </button>

          {project && (
            confirmDeleteId === project.id ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleDeleteArchitect(project.id)}
                  className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
                >
                  تأیید حذف
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-3 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs"
                >
                  انصراف
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(project.id)}
                title="حذف پروژه فعلی"
                className="p-2 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/80 text-slate-400 hover:text-red-300"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )
          )}
        </div>
      </div>

      {/* Empty State if No Story Architect Project Exists */}
      {!architectLoading && !project && (
        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-10 text-center space-y-4">
          <h2 className="text-base font-bold text-white">اولین پروژه «معمار هوشمند داستان» را شروع کنید</h2>
          <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
            فقط قالب اثر (فیلم، سریال، انیمیشن، مینی‌سریال)، تعداد قسمت‌ها و مدت‌زمان را انتخاب کنید؛ تمام مراحل از
            ایده‌پردازی تا فیلم‌نامه و بسته پرامپت با تأیید مرحله‌به‌مرحله شما پیش می‌رود و در دیتابیس ذخیره می‌شود تا
            هر زمان بتوانید دقیقاً از آخرین مرحله ادامه دهید.
          </p>
          <button
            type="button"
            disabled={busyAction === 'create_project'}
            onClick={handleCreateNewArchitect}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>ساخت اولین پروژه معمار داستان</span>
          </button>
        </div>
      )}

      {project && (
        <>
          {/* Workflow Stepper & Progress Bar */}
          <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-slate-300 tabular-nums">
                <strong className="text-white">{project.title}</strong>
                <span className="mx-2 text-slate-600">·</span>
                <span>{getFormatLabel(project.config.format)}</span>
                <span className="mx-2 text-slate-600">·</span>
                <span>{formatPersianNumber(project.config.episodeCount)} قسمت</span>
                <span className="mx-2 text-slate-600">·</span>
                <span>{formatPersianNumber(project.config.episodeDurationMinutes)} دقیقه</span>
              </div>
              <div className="text-slate-400 tabular-nums">
                پیشرفت کل مسیر: <strong className="text-violet-300">{formatPersianNumber(progressPercent)}٪</strong>
              </div>
            </div>

            <div className="h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {ARCHITECT_PHASES.map((p) => {
                const unlocked = phaseAvailability[p.id];
                const isActive = activePhase === p.id;
                const status = project.phaseStatuses[p.id];
                const isDone = status === 'APPROVED';

                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => handleSelectPhase(p.id)}
                    className={`text-right rounded-lg p-2.5 border transition-colors ${
                      isActive
                        ? 'bg-violet-600/20 border-violet-500/60 text-white'
                        : unlocked
                          ? 'bg-[#0E111A] border-slate-800/90 hover:border-slate-700 text-slate-200'
                          : 'bg-[#0E111A]/50 border-slate-800/50 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums">
                      <span className="font-semibold">مرحله {formatPersianNumber(p.stepNumber)}</span>
                      {!unlocked ? (
                        <Lock className="w-3 h-3 text-slate-600" />
                      ) : isDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : null}
                    </div>
                    <div className="text-xs font-bold mt-1 truncate">{p.shortTitleFa}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                      {WORKFLOW_STATUS_LABELS[status]}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Banners */}
          {noticeMsg && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-4 py-2.5 text-xs text-emerald-200">
              {noticeMsg}
            </div>
          )}
          {errorMsg && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-3.5 text-xs text-red-200">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Focused Active Phase Surface (shows ONLY the current phase's content) */}
          <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 sm:p-6">
            {activePhase === 'config' && (
              <PhaseConfigPanel
                projectTitle={project.title}
                config={project.config}
                status={project.phaseStatuses.config}
                saving={busyAction === 'save_config' || busyAction === 'approve_config'}
                onSaveDraft={handleSaveConfigDraft}
                onApproveAndContinue={handleApproveConfig}
              />
            )}

            {activePhase === 'idea' && (
              <PhaseIdeaPanel
                configApproved={project.phaseStatuses.config === 'APPROVED'}
                currentIdea={project.currentIdea}
                ideaVersions={project.ideaVersions || []}
                phaseStatus={project.phaseStatuses.idea}
                busy={Boolean(busyAction)}
                onGenerateIdea={handleGenerateIdea}
                onApproveIdea={handleApproveIdea}
                onSaveManualEdit={handleSaveManualIdeaEdit}
                onRestoreVersion={handleRestoreIdeaVersion}
                onGoToConfig={() => handleSelectPhase('config')}
              />
            )}

            {activePhase === 'episodes' && (
              <PhaseEpisodesPanel
                ideaApproved={project.phaseStatuses.idea === 'APPROVED'}
                config={project.config}
                episodes={architectEpisodes}
                planVersion={project.episodePlanVersion}
                planStatus={project.episodePlanStatus}
                planHistory={project.episodePlanHistory || []}
                busy={Boolean(busyAction)}
                onGenerateEpisodes={handleGenerateEpisodes}
                onUpdateEpisodePlan={handleUpdateEpisodePlan}
                onApproveEpisodePlan={handleApproveEpisodePlan}
                onGoToIdea={() => handleSelectPhase('idea')}
              />
            )}

            {activePhase === 'screenplay' && (
              <PhaseScreenplayPanel
                episodesApproved={project.phaseStatuses.episodes === 'APPROVED'}
                episodes={architectEpisodes}
                selectedEpisodeId={selectedEpisodeId}
                onSelectEpisodeId={setSelectedEpisodeId}
                busyAction={busyAction}
                onGenerateScreenplay={handleGenerateScreenplay}
                onRewriteScene={handleRewriteScene}
                onPolishDialogues={handlePolishDialogues}
                onSaveManualEpisodeScript={handleSaveManualEpisodeScript}
                onApproveEpisodeScript={handleApproveEpisodeScript}
                onGoToEpisodes={() => handleSelectPhase('episodes')}
              />
            )}

            {activePhase === 'bible' && (
              <PhaseWorldBiblePanel
                ideaApproved={project.phaseStatuses.idea === 'APPROVED'}
                worldBible={project.worldBible}
                busyAction={busyAction}
                onBuildBibleWithAi={handleBuildBible}
                onAuditBibleWithAi={handleAuditBible}
                onSaveBible={handleSaveBible}
                onGoToIdea={() => handleSelectPhase('idea')}
              />
            )}

            {(activePhase === 'prompts' || activePhase === 'guide') && (
              <PhasePromptsAndGuidePanel
                mode={activePhase}
                project={project}
                episodes={architectEpisodes}
                packages={architectPromptPackages}
                selectedEpisodeId={selectedEpisodeId}
                onSelectEpisodeId={setSelectedEpisodeId}
                busy={busyAction === 'generate_package'}
                onGeneratePackage={handleGeneratePromptPackage}
                onUpdatePromptItem={handleUpdatePromptItem}
                onApprovePackage={handleApprovePackage}
                onSendToPromptEngineer={handleHandoffToPromptEngineer}
                onGoToScreenplay={() => handleSelectPhase('screenplay')}
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}
