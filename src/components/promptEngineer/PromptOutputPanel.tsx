import React, { useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  History,
  Languages,
  RefreshCw,
  Save,
  Sparkles,
  Wand2,
  Zap,
} from 'lucide-react';
import { formatPersianDateTime, formatPersianNumber } from '../../lib/persian';
import {
  GenerationMethod,
  getContentTypeLabel,
  getGenerationMethodLabel,
  getTargetAiLabel,
  PromptContentType,
  PromptEngineerClarification,
  PromptOutputLanguage,
  PromptRecord,
  PromptRefineMode,
  PromptSceneItem,
  PromptVersionEntry,
  TargetAiModel,
} from '../../types/promptEngineer';
import { Episode } from '../../types/studio';

interface PromptOutputPanelProps {
  promptText: string;
  onChangePromptText: (val: string) => void;
  scenePrompts: PromptSceneItem[];
  usedSections: string[];
  qualityNotes: string;
  clarifications: PromptEngineerClarification[];
  onApplyClarifications: (answers: Array<{ question: string; answer: string }>) => void;
  busy: boolean;
  refiningMode: PromptRefineMode | null;
  onRegenerate: () => void;
  onRefine: (mode: PromptRefineMode) => void;
  onSavePrompt: (params: {
    title: string;
    linkToProject: boolean;
    episodeId?: string;
    versionNote: string;
    asNew: boolean;
  }) => Promise<void>;
  saving: boolean;
  editingRecord: PromptRecord | null;
  activeProjectTitle?: string;
  episodes: Episode[];
  selectedEpisodeId: string;
  onChangeSelectedEpisodeId: (id: string) => void;
  contentType: PromptContentType;
  targetAi: TargetAiModel;
  generationMethod: GenerationMethod;
  customTargetAi?: string;
  language: PromptOutputLanguage;
  onSaveAsPreset: (title: string, description: string) => Promise<void>;
}

export function PromptOutputPanel({
  promptText,
  onChangePromptText,
  scenePrompts,
  usedSections,
  qualityNotes,
  clarifications,
  onApplyClarifications,
  busy,
  refiningMode,
  onRegenerate,
  onRefine,
  onSavePrompt,
  saving,
  editingRecord,
  activeProjectTitle,
  episodes,
  selectedEpisodeId,
  onChangeSelectedEpisodeId,
  contentType,
  targetAi,
  generationMethod,
  customTargetAi,
  language,
  onSaveAsPreset,
}: PromptOutputPanelProps) {
  const [copiedMain, setCopiedMain] = useState(false);
  const [copiedSceneIdx, setCopiedSceneIdx] = useState<number | null>(null);
  const [title, setTitle] = useState(editingRecord?.title || '');
  const [linkToProject, setLinkToProject] = useState<boolean>(Boolean(editingRecord?.projectId ?? activeProjectTitle));
  const [versionNote, setVersionNote] = useState('');
  const [showVersions, setShowVersions] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [presetOpen, setPresetOpen] = useState(false);
  const [presetTitle, setPresetTitle] = useState('');
  const [presetDesc, setPresetDesc] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (editingRecord) {
      setTitle(editingRecord.title);
      setLinkToProject(Boolean(editingRecord.projectId));
    }
  }, [editingRecord]);

  const handleCopy = async (text: string, sceneIdx?: number) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      if (sceneIdx === undefined) {
        setCopiedMain(true);
        setTimeout(() => setCopiedMain(false), 1800);
      } else {
        setCopiedSceneIdx(sceneIdx);
        setTimeout(() => setCopiedSceneIdx(null), 1800);
      }
    } catch {
      // Clipboard blocked
    }
  };

  const handleSave = async (asNew: boolean) => {
    if (!promptText.trim()) return;
    const effectiveTitle =
      title.trim() || `${getContentTypeLabel(contentType)} — ${getTargetAiLabel(targetAi, customTargetAi)}`;
    await onSavePrompt({
      title: effectiveTitle,
      linkToProject,
      episodeId: linkToProject && selectedEpisodeId ? selectedEpisodeId : undefined,
      versionNote: versionNote.trim() || (asNew ? 'ذخیره جدید' : 'به‌روزرسانی پرامپت'),
      asNew,
    });
    setVersionNote('');
    setSaveMessage(asNew || !editingRecord ? 'پرامپت در تاریخچه ذخیره شد.' : 'نسخه جدید پرامپت ثبت شد.');
    setTimeout(() => setSaveMessage(null), 2500);
  };

  const handleCreatePreset = async () => {
    if (!presetTitle.trim()) return;
    await onSaveAsPreset(presetTitle.trim(), presetDesc.trim());
    setPresetTitle('');
    setPresetDesc('');
    setPresetOpen(false);
    setSaveMessage('تنظیمات فعلی به عنوان پریست سفارشی ذخیره شد.');
    setTimeout(() => setSaveMessage(null), 2500);
  };

  const handleSubmitClarifications = () => {
    const filled = clarifications
      .map((c, idx) => ({ question: c.question, answer: (answers[idx] || '').trim() }))
      .filter((item) => item.answer.length > 0);
    if (filled.length === 0) return;
    onApplyClarifications(filled);
    setAnswers({});
  };

  const versions: PromptVersionEntry[] = editingRecord?.versionHistory || [];
  const wordCount = promptText.trim() ? promptText.trim().split(/\s+/).length : 0;

  return (
    <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-5">
      {/* Header & Summary Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70 pb-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <span>ویرایشگر و خروجی پرامپت نهایی</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            <span>{getContentTypeLabel(contentType)}</span>
            <span className="mx-1.5 text-slate-600">·</span>
            <span>روش تولید: {getGenerationMethodLabel(generationMethod)}</span>
            <span className="mx-1.5 text-slate-600">·</span>
            <span>مقصد: {getTargetAiLabel(targetAi, customTargetAi)}</span>
            <span className="mx-1.5 text-slate-600">·</span>
            <span>زبان: {language === 'en' ? 'انگلیسی' : language === 'fa' ? 'فارسی' : 'دوزبانه'}</span>
            {editingRecord && (
              <>
                <span className="mx-1.5 text-slate-600">·</span>
                <span className="text-violet-300">نسخه {formatPersianNumber(editingRecord.version)}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!promptText.trim()}
            onClick={() => handleCopy(promptText)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {copiedMain ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedMain ? 'کپی شد' : 'کپی پرامپت'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy && !refiningMode ? 'animate-spin' : ''}`} />
            <span>تولید مجدد</span>
          </button>

          <button
            type="button"
            onClick={() => setPresetOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-800 border border-slate-700/70 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-indigo-400" />
            <span>ذخیره به عنوان پریست</span>
          </button>
        </div>
      </div>

      {/* Save Current Settings as Custom Preset Mini Form */}
      {presetOpen && (
        <div className="bg-[#0E111A] border border-indigo-500/30 rounded-lg p-3.5 space-y-3">
          <div className="text-xs font-semibold text-indigo-200">ذخیره تنظیمات فعلی به عنوان پریست سفارشی</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={presetTitle}
              onChange={(e) => setPresetTitle(e.target.value)}
              placeholder="عنوان پریست (مثلاً: تیزر محصول لوکس)"
              className="w-full bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
            />
            <input
              type="text"
              value={presetDesc}
              onChange={(e) => setPresetDesc(e.target.value)}
              placeholder="توضیح کوتاه کاربرد پریست..."
              className="w-full bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPresetOpen(false)}
              className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white"
            >
              انصراف
            </button>
            <button
              type="button"
              disabled={!presetTitle.trim()}
              onClick={handleCreatePreset}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-medium"
            >
              ثبت پریست
            </button>
          </div>
        </div>
      )}

      {/* Clarifying Questions */}
      {clarifications.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>سوالات شفاف‌ساز برای تکمیل اطلاعات ناقص یا رفع تناقض</span>
          </div>
          <div className="space-y-2.5">
            {clarifications.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="text-xs text-slate-100 font-medium">{item.question}</div>
                <div className="text-[11px] text-slate-400">{item.reason}</div>
                <input
                  type="text"
                  value={answers[idx] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [idx]: e.target.value }))}
                  placeholder={item.suggestedAnswer ? `پیشنهاد: ${item.suggestedAnswer}` : 'پاسخ کوتاه شما (اختیاری)...'}
                  className="w-full bg-[#0E111A] border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy || Object.values(answers).every((v) => !String(v).trim())}
              onClick={handleSubmitClarifications}
              className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-xs font-medium transition-colors"
            >
              اعمال پاسخ‌ها و بازسازی پرامپت
            </button>
          </div>
        </div>
      )}

      {/* Main Editable Prompt Area */}
      <div className="space-y-2">
        <div className="relative">
          <textarea
            rows={12}
            dir="auto"
            value={promptText}
            onChange={(e) => onChangePromptText(e.target.value)}
            placeholder="پس از انتخاب نوع درخواست، روش تولید و تنظیمات بالا، دکمه «تولید پرامپت هوشمند» را بزنید تا پرامپت کامل و ساختاریافته اینجا نمایش داده شود. همچنین می‌توانید متن را مستقیماً ویرایش کنید..."
            className="w-full bg-[#0B0D13] border border-slate-700/80 rounded-xl p-4 text-xs sm:text-sm leading-relaxed text-slate-100 font-mono placeholder:font-sans placeholder:text-slate-500 focus:outline-none focus:border-violet-500 resize-y"
          />
          {busy && (
            <div className="absolute inset-0 bg-[#0B0D13]/75 backdrop-blur-[1px] rounded-xl flex items-center justify-center">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-violet-200 bg-[#12151F] border border-violet-500/40 px-4 py-2.5 rounded-lg">
                <RefreshCw className="w-4 h-4 animate-spin text-violet-400" />
                <span>
                  {refiningMode ? 'در حال بهینه‌سازی پرامپت با Gemini...' : 'در حال تحلیل تنظیمات و مهندسی پرامپت...'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Refinement Toolbar & Metrics */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || !promptText.trim()}
              onClick={() => onRefine('improve')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#191E2D] hover:bg-slate-800 border border-slate-700/70 disabled:opacity-40 text-xs text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Wand2 className="w-3.5 h-3.5 text-violet-400" />
              <span>{refiningMode === 'improve' ? 'در حال بهبود...' : 'بهبود پرامپت'}</span>
            </button>
            <button
              type="button"
              disabled={busy || !promptText.trim()}
              onClick={() => onRefine('specialize')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#191E2D] hover:bg-slate-800 border border-slate-700/70 disabled:opacity-40 text-xs text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>{refiningMode === 'specialize' ? 'در حال تخصصی‌سازی...' : 'تخصصی‌تر کردن'}</span>
            </button>
            <button
              type="button"
              disabled={busy || !promptText.trim()}
              onClick={() => onRefine('simplify')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#191E2D] hover:bg-slate-800 border border-slate-700/70 disabled:opacity-40 text-xs text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Zap className="w-3.5 h-3.5 text-sky-400" />
              <span>{refiningMode === 'simplify' ? 'در حال ساده‌سازی...' : 'ساده‌سازی'}</span>
            </button>
            <button
              type="button"
              disabled={busy || !promptText.trim()}
              onClick={() => onRefine('translate')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#191E2D] hover:bg-slate-800 border border-slate-700/70 disabled:opacity-40 text-xs text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Languages className="w-3.5 h-3.5 text-amber-400" />
              <span>{refiningMode === 'translate' ? 'در حال ترجمه...' : 'ترجمه'}</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400">
            <span>{formatPersianNumber(wordCount)} واژه</span>
            <span className="mx-1.5 text-slate-600">·</span>
            <span>{formatPersianNumber(promptText.length)} کاراکتر</span>
            {usedSections.length > 0 && (
              <>
                <span className="mx-1.5 text-slate-600">·</span>
                <span>بخش‌ها: {usedSections.join(' · ')}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Quality Analysis Notes */}
      {qualityNotes && (
        <div className="bg-[#0E111A] border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-slate-300 leading-relaxed">
          <span className="font-semibold text-violet-300">تحلیل کیفیت و بررسی تناقض‌ها: </span>
          {qualityNotes}
        </div>
      )}

      {/* Multi-Scene Prompts Output */}
      {scenePrompts.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
          <div className="text-xs font-semibold text-slate-200">
            پرامپت‌های مجزای نماها ({formatPersianNumber(scenePrompts.length)} شات)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {scenePrompts.map((sc, idx) => (
              <div key={idx} className="bg-[#0E111A] border border-slate-800 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-violet-300 truncate">{sc.sceneTitle}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(sc.prompt, idx)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 shrink-0"
                  >
                    {copiedSceneIdx === idx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedSceneIdx === idx ? 'کپی شد' : 'کپی'}</span>
                  </button>
                </div>
                <p dir="auto" className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {sc.prompt}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save, Project/Episode Link & Version History Controls */}
      <div className="border-t border-slate-800/80 pt-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="عنوان پرامپت برای ذخیره در تاریخچه..."
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
          />
          <input
            type="text"
            value={versionNote}
            onChange={(e) => setVersionNote(e.target.value)}
            placeholder="یادداشت این نسخه (اختیاری)..."
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
          />
          <div className="flex items-center justify-end gap-2">
            {editingRecord && (
              <button
                type="button"
                disabled={saving || !promptText.trim()}
                onClick={() => handleSave(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>ثبت نسخه {formatPersianNumber((editingRecord.version || 1) + 1)}</span>
              </button>
            )}
            <button
              type="button"
              disabled={saving || !promptText.trim()}
              onClick={() => handleSave(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{editingRecord ? 'ذخیره به عنوان پرامپت جدید' : 'ذخیره در تاریخچه'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {activeProjectTitle ? (
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkToProject}
                  onChange={(e) => setLinkToProject(e.target.checked)}
                  className="rounded border-slate-600 text-violet-600 focus:ring-violet-500"
                />
                <span>اتصال به پروژه فعال: {activeProjectTitle}</span>
              </label>

              {linkToProject && episodes.length > 0 && (
                <select
                  value={selectedEpisodeId}
                  onChange={(e) => onChangeSelectedEpisodeId(e.target.value)}
                  className="bg-[#0E111A] border border-slate-700/70 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
                >
                  <option value="">کل پروژه (بدون محدودیت قسمت)</option>
                  {episodes.map((ep) => (
                    <option key={ep.id} value={ep.id}>
                      فصل {formatPersianNumber(ep.seasonNumber)} · قسمت {formatPersianNumber(ep.episodeNumber)}: {ep.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <span className="text-[11px] text-slate-500">ذخیره در تاریخچه حساب کاربری شما (بدون نیاز به پروژه)</span>
          )}

          {versions.length > 0 && (
            <button
              type="button"
              onClick={() => setShowVersions((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-violet-300 hover:text-violet-200"
            >
              <History className="w-3.5 h-3.5" />
              <span>مشاهده نسخه‌های قبلی ({formatPersianNumber(versions.length)})</span>
              {showVersions ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {saveMessage && (
          <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
            {saveMessage}
          </div>
        )}

        {showVersions && versions.length > 0 && (
          <div className="bg-[#0E111A] border border-slate-800 rounded-lg divide-y divide-slate-800/80 max-h-60 overflow-y-auto">
            {versions.map((ver, idx) => (
              <div key={`${ver.version}-${idx}`} className="p-3 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-medium text-slate-200">
                    نسخه {formatPersianNumber(ver.version)} · {getTargetAiLabel(ver.targetAi)}
                    {ver.generationMethod ? ` · ${getGenerationMethodLabel(ver.generationMethod)}` : ''} · {ver.note}
                  </div>
                  <div className="text-[11px] text-slate-500">{formatPersianDateTime(ver.savedAtIso)}</div>
                  <p dir="auto" className="text-xs text-slate-400 line-clamp-2">
                    {ver.prompt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChangePromptText(ver.prompt)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 shrink-0"
                >
                  بازیابی
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
