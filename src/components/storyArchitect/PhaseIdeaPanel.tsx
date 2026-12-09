import React, { useEffect, useState } from 'react';
import { CheckCircle2, Edit3, History, RefreshCw, Sparkles } from 'lucide-react';
import { formatPersianNumber } from '../../lib/persian';
import {
  ArchitectWorkflowStatus,
  StoryIdeaVersion,
  WORKFLOW_STATUS_LABELS,
} from '../../types/storyArchitect';

interface PhaseIdeaPanelProps {
  configApproved: boolean;
  currentIdea?: StoryIdeaVersion;
  ideaVersions: StoryIdeaVersion[];
  phaseStatus: ArchitectWorkflowStatus;
  busy: boolean;
  onGenerateIdea: (isRethink: boolean, userDirection?: string) => Promise<void>;
  onApproveIdea: (idea: StoryIdeaVersion) => Promise<void>;
  onSaveManualEdit: (edited: StoryIdeaVersion) => Promise<void>;
  onRestoreVersion: (version: StoryIdeaVersion) => Promise<void>;
  onGoToConfig: () => void;
}

export function PhaseIdeaPanel({
  configApproved,
  currentIdea,
  ideaVersions,
  phaseStatus,
  busy,
  onGenerateIdea,
  onApproveIdea,
  onSaveManualEdit,
  onRestoreVersion,
  onGoToConfig,
}: PhaseIdeaPanelProps) {
  const [userDirection, setUserDirection] = useState('');
  const [editing, setEditing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [draft, setDraft] = useState<StoryIdeaVersion | null>(currentIdea || null);

  useEffect(() => {
    setDraft(currentIdea || null);
    setEditing(false);
  }, [currentIdea]);

  if (!configApproved) {
    return (
      <div className="py-10 text-center space-y-3">
        <p className="text-sm text-slate-300 font-semibold">ابتدا مرحله ۱ (پیکربندی اولیه اثر) را تأیید کنید.</p>
        <p className="text-xs text-slate-400">هیچ مرحله‌ای بدون تأیید صریح شما فعال نمی‌شود.</p>
        <button
          type="button"
          onClick={onGoToConfig}
          className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
        >
          بازگشت به مرحله پیکربندی
        </button>
      </div>
    );
  }

  const handleSaveEdit = async () => {
    if (!draft) return;
    await onSaveManualEdit({
      ...draft,
      userEdited: true,
      status: 'REVISED',
    });
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-base font-bold text-white">مرحله ۲: خلق، بازنگری و تأیید ایده داستانی</h2>
          <p className="text-xs text-slate-400 mt-1">
            حتی اگر هیچ ایده‌ای ندارید، Gemini بر اساس تنظیمات شما یک ایده کامل پیشنهاد می‌دهد. در این مرحله فقط ایده
            ارائه می‌شود (بدون قسمت‌بندی یا فیلم‌نامه).
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400 tabular-nums">
          <span>
            وضعیت: <strong className="text-slate-200">{WORKFLOW_STATUS_LABELS[phaseStatus]}</strong>
          </span>
          {ideaVersions.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/80 text-slate-200 whitespace-nowrap"
            >
              <History className="w-3.5 h-3.5 text-violet-400" />
              <span>نسخه‌های قبلی ({formatPersianNumber(ideaVersions.length)})</span>
            </button>
          )}
        </div>
      </div>

      {/* Optional Direction Input */}
      <div className="space-y-2">
        <label className="block text-xs font-medium text-slate-300">
          جهت‌دهی اختیاری برای تولید یا فکر مجدد (کاملاً اختیاری — برای تولید کاملاً خلاقانه خالی بگذارید)
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={userDirection}
            onChange={(e) => setUserDirection(e.target.value)}
            placeholder="مثال: قهرمان اصلی یک زن معمار باشد، یا فضا بیشتر معمایی و بارانی باشد..."
            className="flex-1 bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
          {!currentIdea && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onGenerateIdea(false, userDirection.trim() || undefined)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
              <span>{busy ? 'در حال خلق ایده...' : 'تولید ایده با Gemini'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {!currentIdea && !busy && (
        <div className="bg-[#0E111A] border border-slate-800/80 rounded-xl p-8 text-center space-y-3">
          <div className="text-sm font-semibold text-slate-200">هنوز ایده‌ای تولید نشده است</div>
          <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed">
            روی دکمه «تولید ایده با Gemini» کلیک کنید تا بر اساس قالب، تعداد قسمت، مدت‌زمان و ژانر انتخابی شما یک کانسپت
            جذاب و منحصربه‌فرد ساخته شود.
          </p>
        </div>
      )}

      {/* Active Idea Display or Manual Editor */}
      {currentIdea && draft && (
        <div className="bg-[#0E111A] border border-slate-800/90 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div className="text-xs text-slate-400 tabular-nums">
              <span>نسخه ایده {formatPersianNumber(currentIdea.version)}</span>
              <span className="mx-2 text-slate-600">·</span>
              <span>وضعیت: {WORKFLOW_STATUS_LABELS[currentIdea.status]}</span>
              {currentIdea.userEdited && (
                <>
                  <span className="mx-2 text-slate-600">·</span>
                  <span className="text-indigo-300">ویرایش‌شده توسط کاربر</span>
                </>
              )}
            </div>
            <div className="text-[11px] text-slate-500">{currentIdea.genre}</div>
          </div>

          {!editing ? (
            <div className="space-y-4">
              <div>
                <div className="text-[11px] text-slate-400 mb-1">عنوان پیشنهادی</div>
                <h3 className="text-lg font-bold text-white">{currentIdea.title}</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <div className="text-[11px] text-slate-400 mb-1">خلاصه کوتاه</div>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                    {currentIdea.shortSummary}
                  </p>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 mb-1">ایده مرکزی (Core Premise)</div>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                    {currentIdea.corePremise}
                  </p>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 mb-1">ویژگی متمایز</div>
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                    {currentIdea.uniqueHook}
                  </p>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 mb-1">جذابیت داستان برای مخاطب</div>
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                    {currentIdea.audienceAppeal}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">عنوان</label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    className="w-full bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">ژانر</label>
                  <input
                    type="text"
                    value={draft.genre}
                    onChange={(e) => setDraft({ ...draft, genre: e.target.value })}
                    className="w-full bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">خلاصه کوتاه</label>
                <textarea
                  rows={3}
                  value={draft.shortSummary}
                  onChange={(e) => setDraft({ ...draft, shortSummary: e.target.value })}
                  className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-3 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">ایده مرکزی</label>
                <textarea
                  rows={3}
                  value={draft.corePremise}
                  onChange={(e) => setDraft({ ...draft, corePremise: e.target.value })}
                  className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-3 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">ویژگی متمایز</label>
                  <textarea
                    rows={2}
                    value={draft.uniqueHook}
                    onChange={(e) => setDraft({ ...draft, uniqueHook: e.target.value })}
                    className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-3 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">جذابیت داستان</label>
                  <textarea
                    rows={2}
                    value={draft.audienceAppeal}
                    onChange={(e) => setDraft({ ...draft, audienceAppeal: e.target.value })}
                    className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-3 text-xs text-white"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraft(currentIdea);
                    setEditing(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-200"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveEdit}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  ذخیره ویرایش دستی
                </button>
              </div>
            </div>
          )}

          {/* Three Mandatory Primary Buttons */}
          {!editing && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#12151F] hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                  <span>ویرایش دستی</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onGenerateIdea(true, userDirection.trim() || undefined)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#12151F] hover:bg-slate-800 border border-amber-500/40 text-xs font-medium text-amber-200 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                  <span>{busy ? 'در حال خلق ایده کاملاً متفاوت...' : 'فکر مجدد (ایده کاملاً جدید)'}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => onApproveIdea(currentIdea)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>تأیید ایده و ورود به قسمت‌بندی</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Archived Idea Versions */}
      {showHistory && ideaVersions.length > 0 && (
        <div className="space-y-3 border-t border-slate-800/80 pt-4">
          <h3 className="text-xs font-bold text-slate-200">تاریخچه ایده‌های تولیدشده و ذخیره‌شده</h3>
          <div className="space-y-2.5">
            {ideaVersions.map((ver) => (
              <div
                key={ver.id}
                className="bg-[#0E111A] border border-slate-800/80 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-bold text-white">
                    نسخه {formatPersianNumber(ver.version)}: {ver.title}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    وضعیت: {WORKFLOW_STATUS_LABELS[ver.status]} · {ver.genre}
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2">{ver.shortSummary}</p>
                </div>
                <button
                  type="button"
                  disabled={busy || currentIdea?.id === ver.id}
                  onClick={() => onRestoreVersion(ver)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs text-slate-200 whitespace-nowrap shrink-0"
                >
                  {currentIdea?.id === ver.id ? 'نسخه فعال' : 'بازگردانی این نسخه'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
