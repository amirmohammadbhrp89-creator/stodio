import React, { useEffect, useState } from 'react';
import { Check, Loader2, Save, Sparkles, UserPlus, Clapperboard } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatPersianNumber } from '../../lib/persian';
import { requestStoryGeneration } from '../../services/apiClient';
import {
  createCharacter,
  createScene,
  recordGenerationJob,
  saveScriptDocument,
} from '../../services/firestoreService';
import { GENRE_LABELS, VISUAL_STYLE_LABELS } from '../../types/studio';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { NoActiveProjectNotice } from './NoActiveProjectNotice';

interface SuggestedCharacter {
  name: string;
  role: string;
  ageRange?: string;
  description: string;
  personality: string;
  appearanceDescription: string;
  clothing: string;
  voiceDescription: string;
  consistencyAnchorPrompt: string;
}

interface SuggestedScene {
  sceneNumber: number;
  title: string;
  description: string;
  location: string;
  timeOfDay: string;
  cameraAngle?: string;
  cameraMovement?: string;
  lighting?: string;
  atmosphere?: string;
  dialogue?: string;
  narration?: string;
  durationSeconds: number;
  imagePrompt?: string;
  videoPrompt?: string;
}

type GenerationMode =
  | 'concepts'
  | 'synopsis'
  | 'full_story'
  | 'screenplay'
  | 'scene_breakdown'
  | 'character_suggestions'
  | 'episode_structure';

export function StoryStudioView({ onCreateProject }: { onCreateProject: () => void }) {
  const { user, settings } = useAuth();
  const { activeProject, scripts, scenes } = useStudio();
  const currentScript = scripts[0] || null;

  const [idea, setIdea] = useState('');
  const [tone, setTone] = useState('سینمایی و احساسی');
  const [targetAudience, setTargetAudience] = useState('نوجوان و بزرگسال');
  const [durationMinutes, setDurationMinutes] = useState(5);
  const [sceneCount, setSceneCount] = useState(6);

  const [concepts, setConcepts] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [fullStory, setFullStory] = useState('');
  const [screenplay, setScreenplay] = useState('');

  const [activeTab, setActiveTab] = useState<'concepts' | 'synopsis' | 'full_story' | 'screenplay'>('synopsis');
  const [suggestedChars, setSuggestedChars] = useState<SuggestedCharacter[]>([]);
  const [suggestedScenes, setSuggestedScenes] = useState<SuggestedScene[]>([]);

  const [generatingMode, setGeneratingMode] = useState<GenerationMode | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [pendingOverwrite, setPendingOverwrite] = useState<{
    mode: GenerationMode;
    fieldLabel: string;
  } | null>(null);

  useEffect(() => {
    if (currentScript) {
      setIdea(currentScript.idea || '');
      setTone(currentScript.tone || 'سینمایی و احساسی');
      setTargetAudience(currentScript.targetAudience || 'نوجوان و بزرگسال');
      setDurationMinutes(currentScript.targetDurationMinutes || 5);
      setSceneCount(currentScript.targetSceneCount || 6);
      setConcepts(currentScript.concepts || '');
      setSynopsis(currentScript.synopsis || '');
      setFullStory(currentScript.fullStory || '');
      setScreenplay(currentScript.screenplay || '');
    } else {
      setIdea(activeProject?.description || '');
      setConcepts('');
      setSynopsis('');
      setFullStory('');
      setScreenplay('');
    }
    setSuggestedChars([]);
    setSuggestedScenes([]);
    setFeedback(null);
    setError(null);
  }, [activeProject?.id, currentScript?.id]);

  if (!activeProject) {
    return <NoActiveProjectNotice onCreateProject={onCreateProject} />;
  }

  const executeGeneration = async (mode: GenerationMode) => {
    if (!user) return;
    if (!idea.trim()) {
      setError('لطفاً ابتدا ایده اولیه داستان را وارد کنید.');
      return;
    }

    setGeneratingMode(mode);
    setError(null);
    setFeedback(null);
    const model = settings?.defaultTextModel || 'gemini-4-hydrogen';

    try {
      const res = await requestStoryGeneration<{
        text?: string;
        characters?: SuggestedCharacter[];
        scenes?: SuggestedScene[];
      }>({
        mode,
        idea,
        projectTitle: activeProject.title,
        genre: activeProject.genre,
        visualStyle: activeProject.visualStyle,
        language: activeProject.language,
        tone,
        targetAudience,
        durationMinutes,
        sceneCount,
        existingSynopsis: synopsis || undefined,
        existingStory: fullStory || undefined,
        model,
      });

      await recordGenerationJob(user.uid, activeProject.id, {
        modality: 'text',
        provider: 'google-gemini-text',
        model: res.model,
        promptSummary: `${mode}: ${idea.slice(0, 120)}`,
        status: 'completed',
      });

      if (mode === 'concepts' || mode === 'episode_structure') {
        const out = res.data.text || '';
        setConcepts(mode === 'episode_structure' ? `${concepts ? concepts + '\n\n---\n\n' : ''}${out}` : out);
        setActiveTab('concepts');
      } else if (mode === 'synopsis') {
        setSynopsis(res.data.text || '');
        setActiveTab('synopsis');
      } else if (mode === 'full_story') {
        setFullStory(res.data.text || '');
        setActiveTab('full_story');
      } else if (mode === 'screenplay') {
        setScreenplay(res.data.text || '');
        setActiveTab('screenplay');
      } else if (mode === 'character_suggestions') {
        setSuggestedChars(res.data.characters || []);
        setFeedback('پیشنهادهای شخصیت آماده شد. هر مورد را با یک کلیک به استودیو شخصیت اضافه کنید.');
      } else if (mode === 'scene_breakdown') {
        setSuggestedScenes(res.data.scenes || []);
        setFeedback('تفکیک صحنه‌ها تولید شد. پس از بررسی می‌توانید آن‌ها را به پروژه اضافه کنید.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در تولید محتوا با هوش مصنوعی';
      setError(msg);
      await recordGenerationJob(user.uid, activeProject.id, {
        modality: 'text',
        provider: 'google-gemini-text',
        model,
        promptSummary: `${mode}: ${idea.slice(0, 120)}`,
        status: 'failed',
        errorMessage: msg.slice(0, 500),
      }).catch(() => {});
    } finally {
      setGeneratingMode(null);
    }
  };

  const requestGenerate = (mode: GenerationMode) => {
    const existingMap: Partial<Record<GenerationMode, { val: string; label: string }>> = {
      concepts: { val: concepts, label: 'کانسپت‌ها' },
      synopsis: { val: synopsis, label: 'خلاصه داستان' },
      full_story: { val: fullStory, label: 'داستان کامل' },
      screenplay: { val: screenplay, label: 'فیلم‌نامه' },
    };
    const check = existingMap[mode];
    if (check && check.val.trim().length > 0) {
      setPendingOverwrite({ mode, fieldLabel: check.label });
      return;
    }
    executeGeneration(mode);
  };

  const handleSaveScript = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      await saveScriptDocument(user.uid, activeProject.id, {
        id: currentScript?.id || 'main_script',
        title: `سند فیلم‌نامه — ${activeProject.title}`,
        idea,
        concepts,
        synopsis,
        fullStory,
        screenplay,
        tone,
        targetAudience,
        targetDurationMinutes: durationMinutes,
        targetSceneCount: sceneCount,
        version: currentScript?.version || 1,
      });
      setFeedback('تغییرات داستان و فیلم‌نامه با موفقیت در پایگاه‌داده ذخیره شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره‌سازی ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdoptCharacter = async (char: SuggestedCharacter) => {
    if (!user) return;
    await createCharacter(user.uid, activeProject.id, {
      name: char.name,
      role: char.role,
      ageRange: char.ageRange,
      description: char.description,
      personality: char.personality,
      appearanceDescription: char.appearanceDescription,
      clothing: char.clothing,
      voiceDescription: char.voiceDescription,
      consistencyAnchorPrompt: char.consistencyAnchorPrompt,
      referenceImageUrls: [],
    });
    setSuggestedChars((prev) => prev.filter((c) => c.name !== char.name));
    setFeedback(`شخصیت «${char.name}» به استودیو شخصیت اضافه شد.`);
  };

  const handleAdoptAllScenes = async () => {
    if (!user || suggestedScenes.length === 0) return;
    let nextOrder = scenes.length;
    for (const sc of suggestedScenes) {
      await createScene(user.uid, activeProject.id, {
        sceneNumber: nextOrder + 1,
        orderIndex: nextOrder,
        title: sc.title,
        description: sc.description,
        location: sc.location,
        timeOfDay: sc.timeOfDay,
        characterIds: [],
        cameraAngle: sc.cameraAngle,
        cameraMovement: sc.cameraMovement,
        lighting: sc.lighting,
        atmosphere: sc.atmosphere,
        dialogue: sc.dialogue,
        narration: sc.narration,
        durationSeconds: sc.durationSeconds || 8,
        imagePrompt: sc.imagePrompt,
        videoPrompt: sc.videoPrompt,
      });
      nextOrder += 1;
    }
    setFeedback(`${formatPersianNumber(suggestedScenes.length)} صحنه با موفقیت به پروژه اضافه شد.`);
    setSuggestedScenes([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">استودیو داستان و فیلم‌نامه</h1>
          <p className="text-xs text-slate-400 mt-1">
            {activeProject.title} · {GENRE_LABELS[activeProject.genre]} · {VISUAL_STYLE_LABELS[activeProject.visualStyle]}
            {currentScript ? ` · نسخه ${formatPersianNumber(currentScript.version)}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveScript}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'در حال ذخیره...' : 'ذخیره سند داستان'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200">{error}</div>
      )}
      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Idea & Parameters */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-200 mb-2">ایده اولیه یا خط داستانی</label>
          <textarea
            rows={3}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="ایده خود را بنویسید؛ برای مثال: پسربچه‌ای در یک رصدخانه کویری متروکه ساعت ستاره‌شناسی قدیمی را پیدا می‌کند که زمان شب را متوقف می‌کند..."
            className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg p-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">لحن اثر</label>
            <input
              type="text"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">مخاطب هدف</label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">مدت هدف (دقیقه)</label>
            <input
              type="number"
              min={1}
              max={240}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value) || 5)}
              className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white tabular-nums focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">تعداد صحنه پیشنهادی</label>
            <input
              type="number"
              min={1}
              max={30}
              value={sceneCount}
              onChange={(e) => setSceneCount(Number(e.target.value) || 6)}
              className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white tabular-nums focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/70">
          {(
            [
              { mode: 'concepts', label: 'تولید کانسپت‌ها' },
              { mode: 'synopsis', label: 'تولید خلاصه داستان' },
              { mode: 'full_story', label: 'تولید داستان کامل' },
              { mode: 'screenplay', label: 'تولید فیلم‌نامه' },
              { mode: 'episode_structure', label: 'ساختار اپیزودها' },
              { mode: 'character_suggestions', label: 'پیشنهاد شخصیت‌ها' },
              { mode: 'scene_breakdown', label: 'تفکیک خودکار صحنه‌ها' },
            ] as Array<{ mode: GenerationMode; label: string }>
          ).map((btn) => (
            <button
              key={btn.mode}
              type="button"
              disabled={generatingMode !== null}
              onClick={() => requestGenerate(btn.mode)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#181D2C] hover:bg-violet-600/25 border border-slate-700/80 hover:border-violet-500/40 text-xs font-medium text-slate-200 transition-colors disabled:opacity-50"
            >
              {generatingMode === btn.mode ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-400" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              )}
              <span>{btn.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Suggested Characters & Scenes (if generated) */}
      {suggestedChars.length > 0 && (
        <section className="bg-[#12151F] border border-violet-500/30 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">شخصیت‌های پیشنهادی هوش مصنوعی</h3>
          <div className="grid md:grid-cols-2 gap-3">
            {suggestedChars.map((ch) => (
              <div key={ch.name} className="p-4 rounded-lg bg-[#161B28] border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">{ch.name}</div>
                    <div className="text-[11px] text-violet-300">{ch.role}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAdoptCharacter(ch)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs text-white"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>افزودن</span>
                  </button>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{ch.description}</p>
                <p className="text-[11px] text-slate-400">ظاهر: {ch.appearanceDescription}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {suggestedScenes.length > 0 && (
        <section className="bg-[#12151F] border border-violet-500/30 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              صحنه‌های تفکیک‌شده ({formatPersianNumber(suggestedScenes.length)} صحنه)
            </h3>
            <button
              type="button"
              onClick={handleAdoptAllScenes}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
            >
              <Clapperboard className="w-4 h-4" />
              <span>افزودن همه صحنه‌ها به پروژه</span>
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {suggestedScenes.map((sc) => (
              <div key={sc.sceneNumber} className="p-3.5 rounded-lg bg-[#161B28] border border-slate-800 space-y-1.5">
                <div className="text-xs font-semibold text-white">
                  صحنه {formatPersianNumber(sc.sceneNumber)}: {sc.title}
                </div>
                <div className="text-[11px] text-slate-400">
                  {sc.location} · {sc.timeOfDay} · {formatPersianNumber(sc.durationSeconds)} ثانیه
                </div>
                <p className="text-xs text-slate-300 line-clamp-3">{sc.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Non-destructive Document Editor */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl overflow-hidden">
        <div className="flex items-center gap-1 p-2 border-b border-slate-800 bg-[#0F121B] overflow-x-auto">
          {(
            [
              { id: 'concepts', label: 'کانسپت‌ها و اپیزودبندی' },
              { id: 'synopsis', label: 'خلاصه داستان' },
              { id: 'full_story', label: 'داستان کامل' },
              { id: 'screenplay', label: 'فیلم‌نامه و دیالوگ' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {activeTab === 'concepts' && (
            <textarea
              rows={14}
              value={concepts}
              onChange={(e) => setConcepts(e.target.value)}
              placeholder="کانسپت‌های پیشنهادی یا ساختار اپیزودها اینجا قرار می‌گیرد و قابل ویرایش است..."
              className="w-full bg-[#161B28] border border-slate-700/70 rounded-lg p-4 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-violet-500"
            />
          )}
          {activeTab === 'synopsis' && (
            <textarea
              rows={14}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              placeholder="خلاصه داستان..."
              className="w-full bg-[#161B28] border border-slate-700/70 rounded-lg p-4 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-violet-500"
            />
          )}
          {activeTab === 'full_story' && (
            <textarea
              rows={16}
              value={fullStory}
              onChange={(e) => setFullStory(e.target.value)}
              placeholder="متن کامل داستان..."
              className="w-full bg-[#161B28] border border-slate-700/70 rounded-lg p-4 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-violet-500"
            />
          )}
          {activeTab === 'screenplay' && (
            <textarea
              rows={18}
              value={screenplay}
              onChange={(e) => setScreenplay(e.target.value)}
              placeholder="متن فیلم‌نامه، دیالوگ‌ها و نریشن..."
              className="w-full bg-[#161B28] border border-slate-700/70 rounded-lg p-4 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-violet-500"
            />
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(pendingOverwrite)}
        title="تأیید جایگزینی محتوا"
        description={`بخش «${pendingOverwrite?.fieldLabel || ''}» در حال حاضر دارای متن است. آیا مطمئن هستید که می‌خواهید خروجی جدید هوش مصنوعی جایگزین آن شود؟`}
        confirmLabel="بله، جایگزین شود"
        onConfirm={() => {
          const target = pendingOverwrite;
          setPendingOverwrite(null);
          if (target) executeGeneration(target.mode);
        }}
        onCancel={() => setPendingOverwrite(null)}
      />
    </div>
  );
}
