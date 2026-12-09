import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save, Sparkles } from 'lucide-react';
import { formatPersianNumber } from '../../lib/persian';
import {
  ArchitectWorkflowStatus,
  AUDIENCE_OPTIONS,
  ENDING_TYPE_OPTIONS,
  isSingleUnitFormat,
  NARRATIVE_TONE_OPTIONS,
  STORY_FORMAT_OPTIONS,
  STORY_GENRE_OPTIONS,
  STORY_LANGUAGE_OPTIONS,
  StoryEndingType,
  StoryFormatType,
  StoryGenreType,
  StoryProjectConfig,
  VISUAL_STYLE_ARCHITECT_OPTIONS,
  WORKFLOW_STATUS_LABELS,
} from '../../types/storyArchitect';

interface PhaseConfigPanelProps {
  projectTitle: string;
  config: StoryProjectConfig;
  status: ArchitectWorkflowStatus;
  saving: boolean;
  onSaveDraft: (title: string, config: StoryProjectConfig) => Promise<void>;
  onApproveAndContinue: (title: string, config: StoryProjectConfig) => Promise<void>;
}

export function PhaseConfigPanel({
  projectTitle,
  config,
  status,
  saving,
  onSaveDraft,
  onApproveAndContinue,
}: PhaseConfigPanelProps) {
  const [title, setTitle] = useState(projectTitle);
  const [draft, setDraft] = useState<StoryProjectConfig>(config);

  useEffect(() => {
    setTitle(projectTitle);
    setDraft(config);
  }, [projectTitle, config]);

  const singleUnit = isSingleUnitFormat(draft.format);

  const handleFormatChange = (format: StoryFormatType) => {
    const nextEpisodes = isSingleUnitFormat(format) ? 1 : Math.max(2, draft.episodeCount || 6);
    const nextEpDur = isSingleUnitFormat(format)
      ? Math.max(60, draft.episodeDurationMinutes)
      : Math.min(90, draft.episodeDurationMinutes || 25);
    setDraft((prev) => ({
      ...prev,
      format,
      episodeCount: nextEpisodes,
      episodeDurationMinutes: nextEpDur,
      totalDurationMinutes: nextEpisodes * nextEpDur,
    }));
  };

  const handleEpisodeCountChange = (val: number) => {
    const count = Math.max(1, Math.min(60, val || 1));
    setDraft((prev) => ({
      ...prev,
      episodeCount: count,
      totalDurationMinutes: count * prev.episodeDurationMinutes,
    }));
  };

  const handleEpisodeDurationChange = (val: number) => {
    const dur = Math.max(1, Math.min(300, val || 1));
    setDraft((prev) => ({
      ...prev,
      episodeDurationMinutes: dur,
      totalDurationMinutes: prev.episodeCount * dur,
    }));
  };

  const toggleGenre = (genre: StoryGenreType) => {
    setDraft((prev) => {
      const exists = prev.genres.includes(genre);
      if (exists && prev.genres.length === 1) return prev;
      const next = exists ? prev.genres.filter((g) => g !== genre) : [...prev.genres, genre].slice(0, 4);
      return { ...prev, genres: next };
    });
  };

  const setSmartField = (field: keyof StoryProjectConfig, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-base font-bold text-white">مرحله ۱: پیکربندی اولیه اثر</h2>
          <p className="text-xs text-slate-400 mt-1">
            قالب اثر، تعداد قسمت‌ها، مدت‌زمان و مختصات روایی را مشخص کنید. برای گزینه‌های اختیاری می‌توانید پیشنهاد هوشمند
            Gemini را انتخاب کنید.
          </p>
        </div>
        <div className="text-xs text-slate-400 tabular-nums">
          وضعیت مرحله: <span className="text-slate-200 font-semibold">{WORKFLOW_STATUS_LABELS[status]}</span>
        </div>
      </div>

      {/* Working Title */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            عنوان کاری پروژه (اختیاری — پس از خلق ایده به‌روزرسانی می‌شود)
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: پروژه سریال معمایی جدید"
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">زبان نگارش و توسعه داستان</label>
          <select
            value={draft.language}
            onChange={(e) => setDraft((p) => ({ ...p, language: e.target.value as 'fa' | 'en' | 'bilingual' }))}
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
          >
            {STORY_LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.labelFa}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Format Selection */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-slate-200">قالب اثر</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {STORY_FORMAT_OPTIONS.map((opt) => {
            const active = draft.format === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleFormatChange(opt.value)}
                className={`text-right rounded-lg p-3 border transition-colors ${
                  active
                    ? 'bg-violet-600/20 border-violet-500/50 text-white'
                    : 'bg-[#0E111A] border-slate-800/90 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="text-xs font-bold">{opt.labelFa}</div>
                <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">{opt.descriptionFa}</div>
              </button>
            );
          })}
        </div>
        {draft.format === 'other' && (
          <input
            type="text"
            value={draft.customFormatLabel || ''}
            onChange={(e) => setDraft((p) => ({ ...p, customFormatLabel: e.target.value }))}
            placeholder="قالب سفارشی مورد نظر خود را بنویسید..."
            className="w-full md:w-1/2 bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
          />
        )}
      </div>

      {/* Time & Episode Configuration */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-800/70 pt-5">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">تعداد قسمت‌ها</label>
          <input
            type="number"
            min={1}
            max={60}
            disabled={singleUnit}
            value={draft.episodeCount}
            onChange={(e) => handleEpisodeCountChange(Number(e.target.value))}
            className="w-full bg-[#0E111A] border border-slate-700/70 disabled:opacity-50 rounded-lg px-3 py-2 text-xs text-slate-100 tabular-nums focus:outline-none focus:border-violet-500"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            {singleUnit ? 'برای فیلم سینمایی ۱ قسمت اصلی در نظر گرفته می‌شود.' : 'تعداد دقیق قسمت‌های فصل'}
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">مدت هر قسمت (دقیقه)</label>
          <input
            type="number"
            min={1}
            max={300}
            value={draft.episodeDurationMinutes}
            onChange={(e) => handleEpisodeDurationChange(Number(e.target.value))}
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 tabular-nums focus:outline-none focus:border-violet-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">مدت کل اثر (دقیقه)</label>
          <input
            type="number"
            min={1}
            max={10000}
            value={draft.totalDurationMinutes}
            onChange={(e) =>
              setDraft((p) => ({ ...p, totalDurationMinutes: Math.max(1, Number(e.target.value) || 1) }))
            }
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 tabular-nums focus:outline-none focus:border-violet-500"
          />
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            محاسبه خودکار: {formatPersianNumber(draft.episodeCount * draft.episodeDurationMinutes)} دقیقه
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">مدت سفارشی / توضیح ریتم (اختیاری)</label>
          <input
            type="text"
            value={draft.customDurationNote || ''}
            onChange={(e) => setDraft((p) => ({ ...p, customDurationNote: e.target.value }))}
            placeholder="مثال: قسمت آخر ۴۵ دقیقه‌ای"
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {/* Genres */}
      <div className="space-y-2.5 border-t border-slate-800/70 pt-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200">ژانر اثر (تا ۴ ژانر قابل انتخاب)</span>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {formatPersianNumber(draft.genres.length)} ژانر انتخاب‌شده
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {STORY_GENRE_OPTIONS.map((g) => {
            const active = draft.genres.includes(g.value);
            return (
              <button
                key={g.value}
                type="button"
                onClick={() => toggleGenre(g.value)}
                className={`px-3 py-1.5 rounded-lg text-xs border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-violet-600/20 border-violet-500/50 text-violet-100 font-semibold'
                    : 'bg-[#0E111A] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {g.labelFa}
              </button>
            );
          })}
        </div>
      </div>

      {/* Story World & Narrative Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-t border-slate-800/70 pt-5">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">مخاطب هدف</label>
          <select
            value={draft.targetAudience}
            onChange={(e) => setSmartField('targetAudience', e.target.value)}
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
          >
            {AUDIENCE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.labelFa}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">لحن روایت</label>
          <select
            value={draft.narrativeTone}
            onChange={(e) => setSmartField('narrativeTone', e.target.value)}
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
          >
            {NARRATIVE_TONE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.labelFa}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">سبک بصری</label>
          <select
            value={draft.visualStyle}
            onChange={(e) => setSmartField('visualStyle', e.target.value)}
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
          >
            {VISUAL_STYLE_ARCHITECT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.labelFa}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">نوع پایان‌بندی</label>
          <select
            value={draft.endingType}
            onChange={(e) => setDraft((p) => ({ ...p, endingType: e.target.value as StoryEndingType }))}
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
          >
            {ENDING_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.labelFa}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-300">فضای داستان</label>
            <button
              type="button"
              onClick={() => setSmartField('storyAtmosphere', 'smart_suggest')}
              className="text-[11px] text-violet-400 hover:text-violet-300"
            >
              پیشنهاد هوشمند
            </button>
          </div>
          <input
            type="text"
            value={draft.storyAtmosphere === 'smart_suggest' ? '' : draft.storyAtmosphere}
            onChange={(e) => setSmartField('storyAtmosphere', e.target.value || 'smart_suggest')}
            placeholder="خالی = پیشنهاد هوشمند Gemini (مثال: مه‌آلود، شهری، رازآلود)"
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-300">زمان وقوع</label>
            <button
              type="button"
              onClick={() => setSmartField('timePeriod', 'smart_suggest')}
              className="text-[11px] text-violet-400 hover:text-violet-300"
            >
              پیشنهاد هوشمند
            </button>
          </div>
          <input
            type="text"
            value={draft.timePeriod === 'smart_suggest' ? '' : draft.timePeriod}
            onChange={(e) => setSmartField('timePeriod', e.target.value || 'smart_suggest')}
            placeholder="خالی = پیشنهاد هوشمند Gemini (مثال: معاصر، دهه ۵۰، ۲۰۸۵)"
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="md:col-span-2 lg:col-span-3">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-300">مکان وقوع</label>
            <button
              type="button"
              onClick={() => setSmartField('locationSetting', 'smart_suggest')}
              className="text-[11px] text-violet-400 hover:text-violet-300"
            >
              پیشنهاد هوشمند
            </button>
          </div>
          <input
            type="text"
            value={draft.locationSetting === 'smart_suggest' ? '' : draft.locationSetting}
            onChange={(e) => setSmartField('locationSetting', e.target.value || 'smart_suggest')}
            placeholder="خالی = پیشنهاد هوشمند Gemini (مثال: شهر ساحلی متروک، ایستگاه فضایی، کویر مرکزی)"
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="md:col-span-2 lg:col-span-3">
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            یادداشت‌ها یا محدودیت‌های اختیاری (اگر ایده‌ای ندارید کاملاً خالی بگذارید)
          </label>
          <textarea
            rows={2}
            value={draft.extraNotes || ''}
            onChange={(e) => setDraft((p) => ({ ...p, extraNotes: e.target.value }))}
            placeholder="اختیاری: اگر تِم، محدودیت سنی یا ایده خامی در ذهن دارید اینجا بنویسید..."
            className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {/* Explicit Approval Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
        <button
          type="button"
          disabled={saving}
          onClick={() => onSaveDraft(title.trim() || 'پروژه معمار داستان', draft)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/80 disabled:opacity-50 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
        >
          <Save className="w-4 h-4 text-slate-400" />
          <span>ذخیره پیش‌نویس تنظیمات</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => onApproveAndContinue(title.trim() || 'پروژه معمار داستان', draft)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{saving ? 'در حال ذخیره...' : 'تأیید تنظیمات و ورود به ایده‌پردازی'}</span>
        </button>
      </div>
    </div>
  );
}
