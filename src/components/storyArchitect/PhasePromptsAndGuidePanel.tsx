import React, { useMemo, useState } from 'react';
import {
  ArrowUpLeft,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Edit3,
  RefreshCw,
  Save,
  Sparkles,
} from 'lucide-react';
import { formatPersianNumber } from '../../lib/persian';
import {
  ArchitectEpisode,
  ArchitectPromptItem,
  ArchitectPromptPackage,
  PromptPackageCategory,
  StoryArchitectProject,
  WORKFLOW_STATUS_LABELS,
} from '../../types/storyArchitect';

interface PhasePromptsAndGuidePanelProps {
  mode: 'prompts' | 'guide';
  project: StoryArchitectProject;
  episodes: ArchitectEpisode[];
  packages: ArchitectPromptPackage[];
  selectedEpisodeId: string;
  onSelectEpisodeId: (id: string) => void;
  busy: boolean;
  onGeneratePackage: (episode: ArchitectEpisode, includeCodeBased: boolean, userNotes?: string) => Promise<void>;
  onUpdatePromptItem: (pkg: ArchitectPromptPackage, updatedItem: ArchitectPromptItem) => Promise<void>;
  onApprovePackage: (pkg: ArchitectPromptPackage) => Promise<void>;
  onSendToPromptEngineer: (episode: ArchitectEpisode, item?: ArchitectPromptItem) => void;
  onGoToScreenplay: () => void;
}

const CATEGORY_SECTIONS: Array<{ id: PromptPackageCategory; titleFa: string; subtitleFa: string }> = [
  { id: 'master', titleFa: '۱. Master Prompt', subtitleFa: 'معرفی کلی پروژه، سبک بصری و قوانین ثابت دنیا' },
  { id: 'character', titleFa: '۲. Character Prompts', subtitleFa: 'طراحی شخصیت‌ها و حفظ ثبات ظاهر در کل قسمت' },
  { id: 'scene', titleFa: '۳. Scene Prompts', subtitleFa: 'ساختار بصری و کارگردانی هر سکانس' },
  { id: 'image', titleFa: '۴. Image Prompts', subtitleFa: 'پرامپت تصاویر کلیدی و استوری‌بورد هر سکانس' },
  { id: 'video', titleFa: '۵. Video Prompts', subtitleFa: 'حرکت دوربین، حرکت سوژه، زمان‌بندی و نماها' },
  { id: 'audio', titleFa: '۶. Audio Prompts', subtitleFa: 'دیالوگ، نریشن، موسیقی متن و افکت‌های صوتی' },
  {
    id: 'code_based',
    titleFa: '۷. Code-Based Prompts',
    subtitleFa: 'تولید تصویر، صدا و ویدئو با کدنویسی واقعی (Python / FFmpeg / OpenCV / Pillow / NumPy / TTS)',
  },
];

export function PhasePromptsAndGuidePanel({
  mode,
  episodes,
  packages,
  selectedEpisodeId,
  onSelectEpisodeId,
  busy,
  onGeneratePackage,
  onUpdatePromptItem,
  onApprovePackage,
  onSendToPromptEngineer,
  onGoToScreenplay,
}: PhasePromptsAndGuidePanelProps) {
  const [includeCodeBased, setIncludeCodeBased] = useState(true);
  const [packageNotes, setPackageNotes] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [activeCategory, setActiveCategory] = useState<PromptPackageCategory | 'all'>('all');

  const selectedEpisode = useMemo(
    () => episodes.find((e) => e.id === selectedEpisodeId) || episodes[0] || null,
    [episodes, selectedEpisodeId]
  );

  const activePackage = useMemo(
    () => (selectedEpisode ? packages.find((p) => p.episodeId === selectedEpisode.id) || null : null),
    [packages, selectedEpisode]
  );

  const allItems = useMemo(() => {
    if (!activePackage) return [] as ArchitectPromptItem[];
    return [
      activePackage.masterPrompt,
      ...activePackage.characterPrompts,
      ...activePackage.scenePrompts,
      ...activePackage.imagePrompts,
      ...activePackage.videoPrompts,
      ...activePackage.audioPrompts,
      ...activePackage.codeBasedPrompts,
    ].filter(Boolean);
  }, [activePackage]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  if (!selectedEpisode) {
    return (
      <div className="py-10 text-center space-y-3">
        <p className="text-sm text-slate-300 font-semibold">ابتدا قسمت‌بندی و فیلم‌نامه را تکمیل و تأیید کنید.</p>
        <button
          type="button"
          onClick={onGoToScreenplay}
          className="px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-semibold"
        >
          رفتن به مرحله فیلم‌نامه
        </button>
      </div>
    );
  }

  const isScriptApproved = selectedEpisode.scriptStatus === 'APPROVED';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-base font-bold text-white">
            {mode === 'prompts'
              ? 'مرحله ۶: بسته پرامپت اجرایی قسمت (Episode Prompt Package)'
              : 'مرحله ۷ و ۸: راهنمای اجرای پرامپت‌ها و انتقال به مهندسی پرامپت'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {mode === 'prompts'
              ? 'برای هر قسمت با فیلم‌نامه تأییدشده، پرامپت‌های جامع، شخصیت، سکانس، تصویر، ویدئو، صدا و حالت کدنویسی تولید می‌شود.'
              : 'ترتیب دقیق اجرا، ابزار و فایل‌های مرجع موردنیاز، روش اتصال خروجی به پروژه و انتقال مستقیم به ماژول مهندسی پرامپت بدون ورود مجدد داده.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSendToPromptEngineer(selectedEpisode)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
        >
          <ArrowUpLeft className="w-4 h-4" />
          <span>ارسال کامل این قسمت به «مهندسی پرامپت»</span>
        </button>
      </div>

      {/* Episode Selector */}
      <div className="flex flex-wrap gap-2">
        {episodes.map((ep) => {
          const hasPkg = packages.some((p) => p.episodeId === ep.id);
          const active = ep.id === selectedEpisode.id;
          return (
            <button
              key={ep.id}
              type="button"
              onClick={() => onSelectEpisodeId(ep.id)}
              className={`px-3.5 py-2 rounded-lg border text-right transition-colors whitespace-nowrap ${
                active
                  ? 'bg-violet-600/20 border-violet-500/50 text-white'
                  : 'bg-[#0E111A] border-slate-800 hover:border-slate-700 text-slate-300'
              }`}
            >
              <div className="text-xs font-bold tabular-nums">
                قسمت {formatPersianNumber(ep.episodeNumber)}: {ep.title}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                فیلم‌نامه: {WORKFLOW_STATUS_LABELS[ep.scriptStatus]} · بسته پرامپت:{' '}
                {hasPkg ? 'آماده' : 'تولید نشده'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Strict Screenplay Approval Gate */}
      {!isScriptApproved ? (
        <div className="bg-[#0E111A] border border-amber-500/30 rounded-xl p-6 text-center space-y-3">
          <div className="text-sm font-bold text-amber-200">
            فیلم‌نامه قسمت {formatPersianNumber(selectedEpisode.episodeNumber)} هنوز تأیید نشده است
          </div>
          <p className="text-xs text-slate-300 max-w-lg mx-auto leading-relaxed">
            برای جلوگیری از تولید پرامپت‌های ناقص یا متناقض، ابتدا فیلم‌نامه این قسمت را در مرحله ۴ بررسی و روی «تأیید
            فیلم‌نامه» کلیک کنید.
          </p>
          <button
            type="button"
            onClick={onGoToScreenplay}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
          >
            رفتن به فیلم‌نامه قسمت {formatPersianNumber(selectedEpisode.episodeNumber)}
          </button>
        </div>
      ) : (
        <>
          {/* Generation Controls */}
          {mode === 'prompts' && (
            <div className="bg-[#0E111A] border border-slate-800/90 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCodeBased}
                    onChange={(e) => setIncludeCodeBased(e.target.checked)}
                    className="rounded border-slate-600 text-violet-600 focus:ring-violet-500"
                  />
                  <Code2 className="w-4 h-4 text-indigo-400" />
                  <span>
                    تولید پرامپت‌های کدنویسی واقعی (Python / FFmpeg / OpenCV / Pillow / NumPy / موتورهای واقعی TTS)
                  </span>
                </label>

                {activePackage && (
                  <div className="text-xs text-slate-400 tabular-nums">
                    نسخه بسته: <strong className="text-slate-200">{formatPersianNumber(activePackage.version)}</strong>{' '}
                    · وضعیت: <strong className="text-slate-200">{WORKFLOW_STATUS_LABELS[activePackage.status]}</strong>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={packageNotes}
                  onChange={(e) => setPackageNotes(e.target.value)}
                  placeholder="توضیح اختیاری برای تولید بسته پرامپت (مثلاً تأکید بر لنز ۳۵ میلی‌متری یا خروجی 4K)..."
                  className="flex-1 bg-[#12151F] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onGeneratePackage(selectedEpisode, includeCodeBased, packageNotes.trim() || undefined)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap shrink-0"
                >
                  {activePackage ? (
                    <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
                  ) : (
                    <Sparkles className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
                  )}
                  <span>
                    {busy
                      ? 'در حال تولید بسته پرامپت و راهنمای اجرا...'
                      : activePackage
                        ? 'بازتولید بسته پرامپت قسمت'
                        : 'تولید بسته پرامپت اجرایی قسمت'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {!activePackage ? (
            <div className="bg-[#0E111A] border border-slate-800/80 rounded-xl p-8 text-center text-xs text-slate-400">
              هنوز بسته پرامپتی برای قسمت {formatPersianNumber(selectedEpisode.episodeNumber)} تولید نشده است. از دکمه
              بالا برای ساخت بسته کامل استفاده کنید.
            </div>
          ) : (
            <div className="space-y-5">
              {/* Execution Order Checklist (Highlighted in Guide Mode) */}
              {activePackage.executionOrder.length > 0 && (
                <div className="bg-[#0E111A] border border-indigo-500/30 rounded-xl p-4 space-y-2.5">
                  <h3 className="text-xs sm:text-sm font-bold text-indigo-200">
                    ترتیب استاندارد اجرای پرامپت‌های قسمت {formatPersianNumber(selectedEpisode.episodeNumber)}
                  </h3>
                  <ol className="space-y-1.5 text-xs text-slate-200 list-decimal list-inside">
                    {activePackage.executionOrder.map((step, i) => (
                      <li key={i} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Category Filter */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0E111A] border border-slate-800/80 rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap tabular-nums ${
                    activeCategory === 'all' ? 'bg-violet-600/25 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  همه پرامپت‌ها ({formatPersianNumber(allItems.length)})
                </button>
                {CATEGORY_SECTIONS.map((sec) => {
                  const count = allItems.filter((it) => it.category === sec.id).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setActiveCategory(sec.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap tabular-nums ${
                        activeCategory === sec.id
                          ? 'bg-violet-600/25 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sec.titleFa} ({formatPersianNumber(count)})
                    </button>
                  );
                })}
              </div>

              {/* Prompt Cards Grouped by Category */}
              {CATEGORY_SECTIONS.filter((sec) => activeCategory === 'all' || activeCategory === sec.id).map((sec) => {
                const items = allItems.filter((it) => it.category === sec.id);
                if (items.length === 0) return null;
                return (
                  <div key={sec.id} className="space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">{sec.titleFa}</h3>
                      <span className="text-[11px] text-slate-400">{sec.subtitleFa}</span>
                    </div>

                    <div className="space-y-3">
                      {items.map((item) => {
                        const isEditing = editingItemId === item.id;
                        return (
                          <div
                            key={item.id}
                            className="bg-[#0E111A] border border-slate-800/90 rounded-xl p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 pb-2.5">
                              <div className="space-y-0.5 min-w-0">
                                <div className="text-xs sm:text-sm font-bold text-white tabular-nums">
                                  گام {formatPersianNumber(item.executionStep)} · {item.title}
                                  {item.sceneId && (
                                    <span className="mr-2 text-[11px] font-mono text-slate-500" dir="ltr">
                                      [{item.sceneId}]
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  مقصد مناسب: <span className="text-slate-200">{item.targetDestination}</span> · ابزار
                                  پیشنهادی: <span className="text-slate-200">{item.recommendedTool}</span>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleCopy(item.id, item.promptText)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#12151F] hover:bg-slate-800 border border-slate-700/80 text-xs text-slate-200 whitespace-nowrap"
                                >
                                  {copiedId === item.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                                  )}
                                  <span>{copiedId === item.id ? 'کپی شد' : 'کپی'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingItemId(item.id);
                                    setEditingText(item.promptText);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#12151F] hover:bg-slate-800 border border-slate-700/80 text-xs text-slate-200 whitespace-nowrap"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                                  <span>ویرایش</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => onSendToPromptEngineer(selectedEpisode, item)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-xs text-violet-200 font-medium whitespace-nowrap"
                                >
                                  <ArrowUpLeft className="w-3.5 h-3.5" />
                                  <span>تخصصی‌سازی در مهندسی پرامپت</span>
                                </button>
                              </div>
                            </div>

                            {/* Prompt Text or Editor */}
                            {!isEditing ? (
                              <pre
                                dir="auto"
                                className="bg-[#12151F] border border-slate-800/80 rounded-lg p-3.5 text-xs text-slate-100 whitespace-pre-wrap leading-relaxed font-sans"
                              >
                                {item.promptText}
                              </pre>
                            ) : (
                              <div className="space-y-2">
                                <textarea
                                  rows={6}
                                  dir="auto"
                                  value={editingText}
                                  onChange={(e) => setEditingText(e.target.value)}
                                  className="w-full bg-[#12151F] border border-violet-500/60 rounded-lg p-3 text-xs text-white"
                                />
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingItemId(null)}
                                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200"
                                  >
                                    انصراف
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onUpdatePromptItem(activePackage, { ...item, promptText: editingText });
                                      setEditingItemId(null);
                                    }}
                                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-indigo-600 text-xs text-white font-semibold"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    <span>ذخیره پرامپت</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Phase 7 Usage Guide Metadata Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-[11px] bg-[#12151F]/70 border border-slate-800/70 rounded-lg p-3">
                              <div>
                                <div className="text-slate-400 font-semibold mb-1">فایل‌های مرجع موردنیاز</div>
                                <div className="text-slate-200 leading-relaxed">
                                  {item.referenceFiles.length > 0 ? item.referenceFiles.join(' · ') : 'ندارد'}
                                </div>
                              </div>
                              <div>
                                <div className="text-slate-400 font-semibold mb-1">خروجی مورد انتظار</div>
                                <div className="text-slate-200 leading-relaxed">{item.expectedOutput}</div>
                              </div>
                              <div>
                                <div className="text-slate-400 font-semibold mb-1">روش اتصال خروجی به پروژه</div>
                                <div className="text-slate-200 leading-relaxed">{item.projectIntegrationMethod}</div>
                              </div>
                              <div>
                                <div className="text-slate-400 font-semibold mb-1">نحوه اصلاح خروجی نامناسب</div>
                                <div className="text-slate-200 leading-relaxed">{item.troubleshootingGuide}</div>
                              </div>
                              {item.codeTools && item.codeTools.length > 0 && (
                                <div className="md:col-span-2 lg:col-span-4 border-t border-slate-800 pt-2 text-indigo-200">
                                  ابزارهای واقعی کدنویسی پیشنهادی: {item.codeTools.join(' · ')}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Approve Package */}
              {mode === 'prompts' && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
                  <div className="text-xs text-slate-400">
                    تمامی پرامپت‌ها در پایگاه‌داده ذخیره شده‌اند و هر زمان می‌توانید آن‌ها را بازبینی یا به مهندسی
                    پرامپت منتقل کنید.
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onApprovePackage(activePackage)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-bold whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تأیید بسته پرامپت و مشاهده راهنمای اجرا</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
