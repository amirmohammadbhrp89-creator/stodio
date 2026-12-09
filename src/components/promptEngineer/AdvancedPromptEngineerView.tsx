import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Code2,
  Compass,
  FileText,
  Film,
  Info,
  Layers,
  Palette,
  RotateCcw,
  Sparkles,
  Terminal,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatPersianNumber } from '../../lib/persian';
import { requestAdvancedPrompt } from '../../services/apiClient';
import {
  createCustomPromptPreset,
  deleteCustomPromptPreset,
  deletePromptRecord,
  savePromptRecord,
} from '../../services/firestoreService';
import {
  CODE_BASED_TOOLKIT_BY_TYPE,
  CONTENT_TYPE_OPTIONS,
  GENERATION_METHOD_OPTIONS,
  GenerationMethod,
  getContentTypeLabel,
  getGenerationMethodLabel,
  OUTPUT_LANGUAGE_OPTIONS,
  PromptContentType,
  PromptEngineerClarification,
  PromptOutputLanguage,
  PromptPreset,
  PromptRecord,
  PromptRefineMode,
  PromptSceneItem,
  TARGET_AI_OPTIONS,
  TargetAiModel,
} from '../../types/promptEngineer';
import { GENRE_LABELS, VISUAL_STYLE_LABELS } from '../../types/studio';
import { mapPromptItemToEngineerHandoff } from '../../types/storyArchitect';
import { ConfigMap, ConfigValue, PromptConfigForm } from './PromptConfigForm';
import { PromptOutputPanel } from './PromptOutputPanel';
import { PromptPresetsAndHistory } from './PromptPresetsAndHistory';

const DEFAULT_LANGUAGE_BY_TYPE: Record<PromptContentType, PromptOutputLanguage> = {
  image: 'en',
  video: 'en',
  animation: 'en',
  character_design: 'en',
  environment_design: 'en',
  music: 'en',
  audio: 'fa',
  story_script: 'fa',
  screenplay: 'fa',
  advertisement: 'fa',
  social_media: 'fa',
  coding: 'en',
  research: 'fa',
  general: 'fa',
};

export function AdvancedPromptEngineerView() {
  const { user } = useAuth();
  const {
    activeProject,
    episodes,
    characters,
    scenes,
    scripts,
    savedPrompts,
    customPresets,
    activeArchitectProject,
    architectEpisodes,
    promptEngineerHandoff,
    clearPromptEngineerHandoff,
  } = useStudio();

  const [contentType, setContentType] = useState<PromptContentType>('image');
  const [generationMethod, setGenerationMethod] = useState<GenerationMethod>('automatic');
  const [targetAi, setTargetAi] = useState<TargetAiModel>('gemini');
  const [customTargetAi, setCustomTargetAi] = useState('');
  const [outputLanguage, setOutputLanguage] = useState<PromptOutputLanguage>('en');
  const [selectedEpisodeId, setSelectedEpisodeId] = useState('');
  const [config, setConfig] = useState<ConfigMap>({
    imageType: 'cinematic_still',
    artStyle: 'cinematic',
    aspectRatio: '16:9',
    resolution: '4K',
    cameraAngle: 'medium_shot',
    lensType: '35mm_cinema',
    cameraDistance: 'medium_shot',
    depthOfField: 'moderate_cinematic',
    lighting: 'cinematic',
    colorPalette: 'warm_gold',
    textInImage: 'no',
  });
  const [userNotes, setUserNotes] = useState('');
  const [attachProjectContext, setAttachProjectContext] = useState(true);

  const [promptText, setPromptText] = useState('');
  const [scenePrompts, setScenePrompts] = useState<PromptSceneItem[]>([]);
  const [usedSections, setUsedSections] = useState<string[]>([]);
  const [qualityNotes, setQualityNotes] = useState('');
  const [clarifications, setClarifications] = useState<PromptEngineerClarification[]>([]);
  const [editingRecord, setEditingRecord] = useState<PromptRecord | null>(null);

  const [busy, setBusy] = useState(false);
  const [refiningMode, setRefiningMode] = useState<PromptRefineMode | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [selectedArchitectEpisodeId, setSelectedArchitectEpisodeId] = useState('');

  // Phase 8: Automatically hydrate Advanced Prompt Engineer when receiving handoff from AI Story Architect
  useEffect(() => {
    if (!promptEngineerHandoff) return;
    setContentType(promptEngineerHandoff.contentType);
    setTargetAi(promptEngineerHandoff.targetAi);
    setGenerationMethod(promptEngineerHandoff.generationMethod);
    setOutputLanguage(promptEngineerHandoff.language);
    setConfig((prev) => ({ ...prev, ...promptEngineerHandoff.configPatch }));
    setUserNotes(promptEngineerHandoff.userNotes);
    if (promptEngineerHandoff.initialPromptText) {
      setPromptText(promptEngineerHandoff.initialPromptText);
    }
    setEditingRecord(null);
    setClarifications([]);
    setImportNotice(`${promptEngineerHandoff.sourceLabel} — تمام اطلاعات بدون نیاز به ورود مجدد بارگذاری شد.`);
    clearPromptEngineerHandoff();
  }, [promptEngineerHandoff, clearPromptEngineerHandoff]);

  const latestScript = scripts[0] || null;
  const selectedEpisode = useMemo(
    () => episodes.find((ep) => ep.id === selectedEpisodeId) || null,
    [episodes, selectedEpisodeId]
  );

  const activeCodeToolkit = useMemo(
    () => CODE_BASED_TOOLKIT_BY_TYPE[contentType] || CODE_BASED_TOOLKIT_BY_TYPE.default,
    [contentType]
  );

  const projectContextPayload = useMemo(() => {
    if (!activeProject || !attachProjectContext) return undefined;
    return {
      title: activeProject.title,
      genre: GENRE_LABELS[activeProject.genre] || activeProject.genre,
      visualStyle: VISUAL_STYLE_LABELS[activeProject.visualStyle] || activeProject.visualStyle,
      description: activeProject.description,
      synopsis: latestScript?.synopsis || latestScript?.idea || '',
      fullStory: latestScript?.fullStory ? latestScript.fullStory.slice(0, 2500) : undefined,
      screenplay: latestScript?.screenplay ? latestScript.screenplay.slice(0, 3000) : undefined,
      episodeTitle: selectedEpisode
        ? `فصل ${selectedEpisode.seasonNumber} قسمت ${selectedEpisode.episodeNumber}: ${selectedEpisode.title}`
        : undefined,
      episodeSynopsis: selectedEpisode?.synopsis || undefined,
      charactersSummary: characters
        .slice(0, 8)
        .map((c) => `${c.name} (${c.role}): ${c.appearanceDescription || c.consistencyAnchorPrompt || c.description}`)
        .join(' | '),
      scenesSummary: scenes
        .slice(0, 8)
        .map((s) => `صحنه ${s.sceneNumber} (${s.title}): ${s.description.slice(0, 180)}`)
        .join(' | '),
    };
  }, [activeProject, attachProjectContext, latestScript, selectedEpisode, characters, scenes]);

  const handleSelectContentType = (nextType: PromptContentType) => {
    setContentType(nextType);
    setOutputLanguage(DEFAULT_LANGUAGE_BY_TYPE[nextType]);
    setClarifications([]);
  };

  const handleConfigChange = (key: string, value: ConfigValue) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const importBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (importBannerTimerRef.current) clearTimeout(importBannerTimerRef.current);
    };
  }, []);

  const showImportBanner = (msg: string) => {
    if (importBannerTimerRef.current) clearTimeout(importBannerTimerRef.current);
    setImportNotice(msg);
    importBannerTimerRef.current = setTimeout(() => setImportNotice(null), 2800);
  };

  const handleImportProjectStory = () => {
    if (!activeProject) return;
    const summaryText = [
      activeProject.description ? `توضیحات پروژه: ${activeProject.description}` : '',
      latestScript?.idea ? `ایده اصلی: ${latestScript.idea}` : '',
      latestScript?.synopsis ? `خلاصه داستان: ${latestScript.synopsis}` : '',
      latestScript?.fullStory ? `بخشی از داستان:\n${latestScript.fullStory.slice(0, 1200)}` : '',
      selectedEpisode ? `قسمت انتخاب‌شده (${selectedEpisode.title}): ${selectedEpisode.synopsis}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    setUserNotes((prev) => (prev ? `${prev}\n\n${summaryText}` : summaryText));
    if (contentType === 'story_script' || contentType === 'screenplay') {
      setConfig((prev) => ({
        ...prev,
        genre: activeProject.genre,
        coreTheme: latestScript?.synopsis || activeProject.description || '',
      }));
    } else if (contentType === 'image') {
      setConfig((prev) => ({
        ...prev,
        subject: prev.subject || activeProject.description.slice(0, 260),
      }));
    } else if (contentType === 'video' || contentType === 'animation') {
      setConfig((prev) => ({
        ...prev,
        subjectMotion: prev.subjectMotion || activeProject.description.slice(0, 260),
      }));
    }
    showImportBanner(`داستان و توضیحات پروژه «${activeProject.title}» وارد شد.`);
  };

  const handleImportScreenplay = () => {
    if (!latestScript?.screenplay) return;
    const excerpt = latestScript.screenplay.slice(0, 2200);
    setUserNotes((prev) =>
      prev ? `${prev}\n\nبخشی از فیلم‌نامه پروژه:\n${excerpt}` : `بخشی از فیلم‌نامه پروژه:\n${excerpt}`
    );
    showImportBanner('متن فیلم‌نامه پروژه به کانتکست پرامپت اضافه شد.');
  };

  const handleImportCharacters = () => {
    if (characters.length === 0) return;
    const charBlock = characters
      .slice(0, 6)
      .map(
        (c) =>
          `${c.name} (${c.role}): ظاهر: ${c.appearanceDescription || c.description} | لباس: ${c.clothing}${
            c.consistencyAnchorPrompt ? ` | لنگر انسجام: ${c.consistencyAnchorPrompt}` : ''
          }`
      )
      .join('\n');

    if (contentType === 'character_design') {
      const first = characters[0];
      setConfig((prev) => ({
        ...prev,
        characterName: `${first.name} — ${first.role}`,
        appearanceTraits: first.appearanceDescription || first.description,
        outfitDetails: first.clothing,
        personalityMood: first.personality,
      }));
    } else if (contentType === 'video' || contentType === 'animation') {
      setConfig((prev) => ({
        ...prev,
        consistencyCharacters: characters.map((c) => `${c.name}: ${c.appearanceDescription}`).join(' ؛ '),
        consistencyClothing: characters.map((c) => `${c.name}: ${c.clothing}`).join(' ؛ '),
      }));
    }
    setUserNotes((prev) => (prev ? `${prev}\n\nکاراکترهای پروژه:\n${charBlock}` : `کاراکترهای پروژه:\n${charBlock}`));
    showImportBanner(`${formatPersianNumber(characters.length)} شخصیت پروژه به کانتکست پرامپت اضافه شد.`);
  };

  const handleImportScenes = () => {
    if (scenes.length === 0) return;
    const relevantScenes = selectedEpisodeId
      ? scenes.filter((s) => s.episodeId === selectedEpisodeId)
      : scenes;
    const listToUse = relevantScenes.length > 0 ? relevantScenes : scenes;

    const sceneBlock = listToUse
      .slice(0, 6)
      .map(
        (s) =>
          `صحنه ${s.sceneNumber} - ${s.title} (${s.location} / ${s.timeOfDay}): ${s.description}${
            s.cameraAngle ? ` | زاویه: ${s.cameraAngle}` : ''
          }`
      )
      .join('\n');

    const first = listToUse[0];
    if (contentType === 'environment_design') {
      setConfig((prev) => ({
        ...prev,
        locationType: first.location,
        atmosphere: first.atmosphere || first.description.slice(0, 200),
      }));
    } else if (contentType === 'video' || contentType === 'animation') {
      setConfig((prev) => ({
        ...prev,
        sceneStart: first.description.slice(0, 220),
        multiSceneMode: listToUse.length > 1 ? 'coherent_multi' : 'single',
        shotCount: Math.min(12, Math.max(1, listToUse.length)),
        multiSceneCount: Math.min(12, Math.max(2, listToUse.length)),
      }));
    }
    setUserNotes((prev) => (prev ? `${prev}\n\nصحنه‌های پروژه:\n${sceneBlock}` : `صحنه‌های پروژه:\n${sceneBlock}`));
    showImportBanner(`${formatPersianNumber(listToUse.length)} صحنه از پروژه فعال وارد شد.`);
  };

  const handleImportVisualStyle = () => {
    if (!activeProject) return;
    const styleMap: Record<string, string> = {
      cinematic: 'cinematic',
      '2d_animation': 'cartoon',
      '3d_animation': 'modern_3d_family',
      anime: 'detailed_modern_anime',
      illustration: 'poetic_watercolor',
      realistic: 'realistic',
    };
    const videoStyleMap: Record<string, string> = {
      cinematic: 'cinematic_realistic',
      '2d_animation': 'classic_2d_animation',
      '3d_animation': 'modern_3d_animation',
      anime: 'cinematic_anime',
      illustration: 'classic_2d_animation',
      realistic: 'natural_documentary',
    };

    setConfig((prev) => ({
      ...prev,
      artStyle: styleMap[activeProject.visualStyle] || prev.artStyle || 'cinematic',
      visualStyle: videoStyleMap[activeProject.visualStyle] || prev.visualStyle || 'cinematic_realistic',
    }));
    showImportBanner(`سبک بصری «${VISUAL_STYLE_LABELS[activeProject.visualStyle]}» اعمال شد.`);
  };

  const runGeneration = async (clarificationAnswers?: Array<{ question: string; answer: string }>) => {
    setBusy(true);
    setRefiningMode(null);
    setErrorMsg(null);

    try {
      const res = await requestAdvancedPrompt({
        action: 'generate',
        contentType,
        targetAi,
        generationMethod,
        customTargetAi: targetAi === 'custom' ? customTargetAi : undefined,
        language: outputLanguage,
        inputConfiguration: config,
        userNotes: userNotes.trim() || undefined,
        clarificationAnswers,
        projectContext: projectContextPayload,
      });
      setPromptText(res.data.generatedPrompt);
      setUsedSections(res.data.usedSections || []);
      setQualityNotes(res.data.qualityNotes || '');
      setClarifications(res.data.missingClarifications || []);
      setScenePrompts(res.data.scenePrompts || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در تولید پرامپت هوشمند.');
    } finally {
      setBusy(false);
    }
  };

  const handleRefine = async (mode: PromptRefineMode) => {
    if (!promptText.trim()) return;
    setBusy(true);
    setRefiningMode(mode);
    setErrorMsg(null);

    const nextLanguage: PromptOutputLanguage =
      mode === 'translate' ? (outputLanguage === 'fa' ? 'en' : 'fa') : outputLanguage;

    try {
      const res = await requestAdvancedPrompt({
        action: 'refine',
        contentType,
        targetAi,
        generationMethod,
        customTargetAi: targetAi === 'custom' ? customTargetAi : undefined,
        language: nextLanguage,
        inputConfiguration: config,
        userNotes: userNotes.trim() || undefined,
        existingPrompt: promptText,
        refineMode: mode,
      });
      if (mode === 'translate') {
        setOutputLanguage(nextLanguage);
      }
      setPromptText(res.data.generatedPrompt);
      setUsedSections(res.data.usedSections || []);
      setQualityNotes(res.data.qualityNotes || '');
      setClarifications(res.data.missingClarifications || []);
      if (res.data.scenePrompts) {
        setScenePrompts(res.data.scenePrompts);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در بهینه‌سازی پرامپت.');
    } finally {
      setBusy(false);
      setRefiningMode(null);
    }
  };

  const handleSavePrompt = async (params: {
    title: string;
    linkToProject: boolean;
    episodeId?: string;
    versionNote: string;
    asNew: boolean;
  }) => {
    if (!user) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const configSnapshot: ConfigMap = { ...config };
      if (userNotes.trim()) {
        configSnapshot.__userNotes = userNotes.trim();
      }
      const savedId = await savePromptRecord(user.uid, {
        id: params.asNew ? undefined : editingRecord?.id,
        existingRecord: params.asNew ? null : editingRecord,
        projectId: params.linkToProject && activeProject ? activeProject.id : undefined,
        episodeId: params.linkToProject && params.episodeId ? params.episodeId : undefined,
        title: params.title,
        contentType,
        targetAi,
        generationMethod,
        customTargetAi: targetAi === 'custom' ? customTargetAi : undefined,
        inputConfiguration: configSnapshot,
        generatedPrompt: promptText,
        scenePrompts: scenePrompts.length > 0 ? scenePrompts : undefined,
        language: outputLanguage,
        versionNote: params.versionNote,
      });
      const latest = savedPrompts.find((p) => p.id === savedId);
      if (latest) {
        setEditingRecord(latest);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ذخیره پرامپت ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAsPreset = async (title: string, description: string) => {
    if (!user) return;
    setErrorMsg(null);
    try {
      await createCustomPromptPreset(user.uid, {
        title,
        description,
        contentType,
        targetAi,
        generationMethod,
        inputConfiguration: config,
      });
      showImportBanner(`پریست «${title}» ذخیره شد.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ذخیره پریست سفارشی ناموفق بود.');
    }
  };

  const handleApplyPreset = (preset: PromptPreset) => {
    setContentType(preset.contentType);
    setTargetAi(preset.targetAi);
    setGenerationMethod(preset.generationMethod || 'automatic');
    setOutputLanguage(DEFAULT_LANGUAGE_BY_TYPE[preset.contentType]);
    setConfig({ ...preset.inputConfiguration });
    setEditingRecord(null);
    setClarifications([]);
    showImportBanner(`پریست «${preset.title}» روی فرم اعمال شد.`);
  };

  const handleLoadPromptRecord = (record: PromptRecord) => {
    setEditingRecord(record);
    setContentType(record.contentType);
    setTargetAi(record.targetAi);
    setGenerationMethod(record.generationMethod || 'automatic');
    setCustomTargetAi(record.customTargetAi || '');
    setSelectedEpisodeId(record.episodeId || '');
    setOutputLanguage(record.language);
    const { __userNotes, ...restConfig } = record.inputConfiguration || {};
    setConfig(restConfig);
    setUserNotes(typeof __userNotes === 'string' ? __userNotes : '');
    setPromptText(record.generatedPrompt);
    setScenePrompts(record.scenePrompts || []);
    setClarifications([]);
    showImportBanner(`پرامپت «${record.title}» (نسخه ${formatPersianNumber(record.version)}) بارگذاری شد.`);
  };

  const handleResetWorkspace = () => {
    setEditingRecord(null);
    setGenerationMethod('automatic');
    setSelectedEpisodeId('');
    setConfig({});
    setUserNotes('');
    setPromptText('');
    setScenePrompts([]);
    setUsedSections([]);
    setQualityNotes('');
    setClarifications([]);
    setErrorMsg(null);
  };

  const isCodeMode = generationMethod === 'code_based' || generationMethod === 'hybrid';

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">مهندسی پرامپت</h1>
              <p className="text-xs text-slate-400" dir="ltr">
                ADVANCED PROMPT ENGINEER · STORY PIXEL AI
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
            نوع درخواست، جزئیات فنی و بصری، روش تولید (مدل هوش مصنوعی یا کدنویسی واقعی) و مقصد خروجی را مشخص کنید تا
            موتور تحلیلگر Gemini یک پرامپت دقیق، ساختاریافته و بدون ابهام تولید کند.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetWorkspace}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 text-xs text-slate-200 transition-colors self-start lg:self-center shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>شروع پرامپت جدید</span>
        </button>
      </div>

      {/* Active Project & Episode Integration Toolbar */}
      {activeProject && (
        <div className="bg-[#12151F] border border-indigo-500/30 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-200">
              <span className="font-bold text-indigo-300">اتصال به پروژه فعال: </span>
              <span>{activeProject.title}</span>
              <span className="mx-1.5 text-slate-600">·</span>
              <span className="text-slate-400">{GENRE_LABELS[activeProject.genre]}</span>
              <span className="mx-1.5 text-slate-600">·</span>
              <span className="text-slate-400">{VISUAL_STYLE_LABELS[activeProject.visualStyle]}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {episodes.length > 0 && (
                <select
                  value={selectedEpisodeId}
                  onChange={(e) => setSelectedEpisodeId(e.target.value)}
                  className="bg-[#0E111A] border border-slate-700/70 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
                >
                  <option value="">همه قسمت‌های پروژه</option>
                  {episodes.map((ep) => (
                    <option key={ep.id} value={ep.id}>
                      فصل {formatPersianNumber(ep.seasonNumber)} · قسمت {formatPersianNumber(ep.episodeNumber)}: {ep.title}
                    </option>
                  ))}
                </select>
              )}

              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={attachProjectContext}
                  onChange={(e) => setAttachProjectContext(e.target.checked)}
                  className="rounded border-slate-600 text-violet-600 focus:ring-violet-500"
                />
                <span>ارسال خودکار کانتکست پروژه</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleImportProjectStory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/70 text-xs text-slate-200 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-violet-400" />
              <span>ورود داستان و توضیحات</span>
            </button>
            <button
              type="button"
              disabled={!latestScript?.screenplay}
              onClick={handleImportScreenplay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/70 disabled:opacity-40 text-xs text-slate-200 transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              <span>ورود فیلم‌نامه</span>
            </button>
            <button
              type="button"
              disabled={characters.length === 0}
              onClick={handleImportCharacters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/70 disabled:opacity-40 text-xs text-slate-200 transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-sky-400" />
              <span>ورود شخصیت‌ها ({formatPersianNumber(characters.length)})</span>
            </button>
            <button
              type="button"
              disabled={scenes.length === 0}
              onClick={handleImportScenes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/70 disabled:opacity-40 text-xs text-slate-200 transition-colors"
            >
              <Film className="w-3.5 h-3.5 text-emerald-400" />
              <span>ورود صحنه‌ها ({formatPersianNumber(scenes.length)})</span>
            </button>
            <button
              type="button"
              onClick={handleImportVisualStyle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/70 text-xs text-slate-200 transition-colors"
            >
              <Palette className="w-3.5 h-3.5 text-amber-400" />
              <span>اعمال سبک بصری پروژه</span>
            </button>
          </div>
        </div>
      )}

      {activeArchitectProject && architectEpisodes.length > 0 && (
        <div className="bg-[#12151F] border border-violet-500/30 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-200">
            <Compass className="w-4 h-4 text-violet-400 shrink-0" />
            <span>
              <strong className="text-violet-300">اتصال مستقیم به معمار هوشمند داستان:</strong>{' '}
              {activeArchitectProject.title}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedArchitectEpisodeId || architectEpisodes[0]?.id || ''}
              onChange={(e) => setSelectedArchitectEpisodeId(e.target.value)}
              className="bg-[#0E111A] border border-slate-700/70 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
            >
              {architectEpisodes.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  قسمت {formatPersianNumber(ep.episodeNumber)}: {ep.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const ep =
                  architectEpisodes.find((e) => e.id === selectedArchitectEpisodeId) || architectEpisodes[0];
                if (!ep) return;
                const handoff = mapPromptItemToEngineerHandoff({
                  project: activeArchitectProject,
                  episode: ep,
                });
                setConfig((prev) => ({ ...prev, ...handoff.configPatch }));
                setUserNotes(handoff.userNotes);
                showImportBanner(
                  `اطلاعات کامل قسمت ${formatPersianNumber(ep.episodeNumber)} و انجیل داستان از AI Story Architect وارد شد.`
                );
              }}
              className="px-3 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-xs text-violet-100 font-medium whitespace-nowrap"
            >
              ورود اطلاعات قسمت و انجیل داستان
            </button>
          </div>
        </div>
      )}

      {importNotice && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-4 py-2.5 text-xs text-emerald-200">
          {importNotice}
        </div>
      )}

      {/* Step 1: Request Type Selection */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-violet-400" />
            <span>۱. انتخاب نوع درخواست</span>
          </h2>
          <span className="text-[11px] text-slate-400">
            انتخاب فعلی: {getContentTypeLabel(contentType)}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {CONTENT_TYPE_OPTIONS.map((item) => {
            const active = contentType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectContentType(item.id)}
                className={`text-right rounded-lg p-3 border transition-colors ${
                  active
                    ? 'bg-violet-600/20 border-violet-500/50 text-white'
                    : 'bg-[#0E111A] border-slate-800/90 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="text-xs font-bold">{item.label}</div>
                <div className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {item.description}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: Independent Generation Method Section */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Code2 className="w-4 h-4 text-violet-400" />
            <span>۲. روش تولید (Generation Method)</span>
          </h2>
          <span className="text-[11px] text-slate-400">
            انتخاب فعلی: {getGenerationMethodLabel(generationMethod)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {GENERATION_METHOD_OPTIONS.map((method) => {
            const active = generationMethod === method.id;
            return (
              <button
                key={method.id}
                type="button"
                onClick={() => setGenerationMethod(method.id)}
                className={`text-right rounded-lg p-3.5 border transition-colors ${
                  active
                    ? 'bg-violet-600/20 border-violet-500/50 text-white'
                    : 'bg-[#0E111A] border-slate-800/90 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="text-xs font-bold text-slate-100">{method.labelFa}</div>
                <div className="text-[11px] text-violet-300/80 mt-0.5 font-mono" dir="ltr">
                  {method.titleEn}
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">{method.description}</p>
              </button>
            );
          })}
        </div>

        {/* Code-Based / Hybrid Engineering Details & Honest Capabilities Panel */}
        {isCodeMode && (
          <div className="bg-[#0E111A] border border-indigo-500/30 rounded-lg p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Terminal className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-xs font-bold text-indigo-200">
                  الزامات و ابزارهای پیشنهادی برای {getContentTypeLabel(contentType)} در حالت{' '}
                  {generationMethod === 'code_based' ? 'Code-Based' : 'Hybrid'}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{activeCodeToolkit.summaryFa}</p>
                <p className="text-[11px] text-slate-400">
                  ابزارهای استاندارد مرتبط: {activeCodeToolkit.tools.join(' · ')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  ابزارها و کتابخانه‌های ترجیحی (اختیاری)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={String(config.preferredCodeTools ?? '')}
                  onChange={(e) => handleConfigChange('preferredCodeTools', e.target.value)}
                  placeholder={activeCodeToolkit.tools.join(', ')}
                  className="w-full bg-[#12151F] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  نام فایل خروجی واقعی مورد انتظار (اختیاری)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={String(config.expectedOutputFile ?? '')}
                  onChange={(e) => handleConfigChange('expectedOutputFile', e.target.value)}
                  placeholder="مثال: output/final_scene.mp4 یا output/narrator.wav"
                  className="w-full bg-[#12151F] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div className="text-[11px] text-slate-400 border-t border-slate-800/80 pt-2.5 leading-relaxed">
              پرامپت نهایی مدل مقصد را ملزم می‌کند: کد کامل و قابل اجرا، فهرست وابستگی‌ها، ساختار فایل‌ها، دستورات اجرا،
              تولید فایل خروجی واقعی و اسکریپت بررسی وجود و صحت فایل خروجی را ارائه دهد.
            </div>
            <div className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2 leading-relaxed">
              {activeCodeToolkit.honestyNoteFa}
            </div>
          </div>
        )}
      </section>

      {/* Step 3: Target AI & Output Language */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Bot className="w-4 h-4 text-violet-400" />
            <span>۳. انتخاب هوش مصنوعی مقصد و زبان پرامپت</span>
          </h2>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <Info className="w-3.5 h-3.5 text-slate-500" />
            <span>فقط ساختار پرامپت را متناسب با مقصد تنظیم می‌کند و به معنی اتصال مستقیم نیست</span>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {TARGET_AI_OPTIONS.map((ai) => {
            const active = targetAi === ai.id;
            return (
              <button
                key={ai.id}
                type="button"
                onClick={() => setTargetAi(ai.id)}
                className={`text-right rounded-lg p-3 border transition-colors ${
                  active
                    ? 'bg-indigo-600/20 border-indigo-500/50 text-white'
                    : 'bg-[#0E111A] border-slate-800/90 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="text-xs font-bold" dir={ai.id === 'other' ? 'rtl' : 'ltr'}>
                  {ai.label}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {ai.formatHint}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {targetAi === 'custom' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">نام هوش مصنوعی سفارشی مقصد</label>
              <input
                type="text"
                value={customTargetAi}
                onChange={(e) => setCustomTargetAi(e.target.value)}
                placeholder="مثال: Midjourney v6، Runway Gen-3، Suno، ElevenLabs..."
                className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">زبان پرامپت نهایی</label>
            <select
              value={outputLanguage}
              onChange={(e) => setOutputLanguage(e.target.value as PromptOutputLanguage)}
              className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
            >
              {OUTPUT_LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Step 4: Category-Specific Dynamic Settings */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-white">
          ۴. تنظیمات اختصاصی {getContentTypeLabel(contentType)}
        </h2>
        <PromptConfigForm contentType={contentType} config={config} onChange={handleConfigChange} />
      </section>

      {/* Step 5: Additional User Notes & Generate Action */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-white">۵. توضیحات تکمیلی کاربر و تولید پرامپت</h2>
        <textarea
          rows={3}
          dir="auto"
          value={userNotes}
          onChange={(e) => setUserNotes(e.target.value)}
          placeholder="هر توضیح، ایده خاص، جزئیات صحنه، دیالوگ کلیدی یا محدودیت فنی که می‌خواهید در پرامپت نهایی لحاظ شود را اینجا بنویسید..."
          className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500 resize-y"
        />

        {errorMsg && (
          <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-xs text-red-200">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-[11px] text-slate-400">
            موتور تحلیلگر: Gemini Text API موجود · حفظ دقیق تنظیمات کاربر و بررسی تناقض‌ها
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => runGeneration()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className={`w-4 h-4 ${busy && !refiningMode ? 'animate-spin' : ''}`} />
            <span>{busy && !refiningMode ? 'در حال مهندسی پرامپت...' : 'تولید پرامپت هوشمند'}</span>
          </button>
        </div>
      </section>

      {/* Step 6: Output Workspace */}
      <PromptOutputPanel
        promptText={promptText}
        onChangePromptText={setPromptText}
        scenePrompts={scenePrompts}
        usedSections={usedSections}
        qualityNotes={qualityNotes}
        clarifications={clarifications}
        onApplyClarifications={(answers) => runGeneration(answers)}
        busy={busy}
        refiningMode={refiningMode}
        onRegenerate={() => runGeneration()}
        onRefine={handleRefine}
        onSavePrompt={handleSavePrompt}
        saving={saving}
        editingRecord={editingRecord}
        activeProjectTitle={activeProject?.title}
        episodes={episodes}
        selectedEpisodeId={selectedEpisodeId}
        onChangeSelectedEpisodeId={setSelectedEpisodeId}
        contentType={contentType}
        targetAi={targetAi}
        generationMethod={generationMethod}
        customTargetAi={customTargetAi}
        language={outputLanguage}
        onSaveAsPreset={handleSaveAsPreset}
      />

      {/* Step 7: Presets & Saved Prompt History */}
      <PromptPresetsAndHistory
        savedPrompts={savedPrompts}
        customPresets={customPresets}
        activeProjectId={activeProject?.id || null}
        episodes={episodes}
        onApplyPreset={handleApplyPreset}
        onDeleteCustomPreset={async (presetId) => {
          if (!user) return;
          setErrorMsg(null);
          try {
            await deleteCustomPromptPreset(user.uid, presetId);
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'حذف پریست سفارشی ناموفق بود.');
          }
        }}
        onLoadPromptRecord={handleLoadPromptRecord}
        onDeletePromptRecord={async (promptId) => {
          if (!user) return;
          setErrorMsg(null);
          try {
            await deletePromptRecord(user.uid, promptId);
            if (editingRecord?.id === promptId) {
              setEditingRecord(null);
            }
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'حذف پرامپت ذخیره‌شده ناموفق بود.');
          }
        }}
      />
    </div>
  );
}
