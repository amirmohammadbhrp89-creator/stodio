import React, { useState } from 'react';
import { CheckCircle2, Edit3, History, RefreshCw, Save, Sparkles } from 'lucide-react';
import { formatPersianNumber } from '../../lib/persian';
import {
  ArchitectEpisode,
  ArchitectWorkflowStatus,
  EpisodePlanSnapshot,
  StoryProjectConfig,
  WORKFLOW_STATUS_LABELS,
} from '../../types/storyArchitect';

interface PhaseEpisodesPanelProps {
  ideaApproved: boolean;
  config: StoryProjectConfig;
  episodes: ArchitectEpisode[];
  planVersion: number;
  planStatus: ArchitectWorkflowStatus;
  planHistory: EpisodePlanSnapshot[];
  busy: boolean;
  onGenerateEpisodes: (isRethink: boolean, userDirection?: string) => Promise<void>;
  onUpdateEpisodePlan: (episode: ArchitectEpisode) => Promise<void>;
  onApproveEpisodePlan: () => Promise<void>;
  onGoToIdea: () => void;
}

export function PhaseEpisodesPanel({
  ideaApproved,
  config,
  episodes,
  planVersion,
  planStatus,
  planHistory,
  busy,
  onGenerateEpisodes,
  onUpdateEpisodePlan,
  onApproveEpisodePlan,
  onGoToIdea,
}: PhaseEpisodesPanelProps) {
  const [userDirection, setUserDirection] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<ArchitectEpisode | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  if (!ideaApproved) {
    return (
      <div className="py-10 text-center space-y-3">
        <p className="text-sm text-slate-300 font-semibold">ابتدا ایده داستان را در مرحله ۲ تأیید کنید.</p>
        <p className="text-xs text-slate-400">طراحی ساختار قسمت‌ها تنها پس از تأیید صریح ایده مرکزی انجام می‌شود.</p>
        <button
          type="button"
          onClick={onGoToIdea}
          className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
        >
          بازگشت به مرحله ایده‌پردازی
        </button>
      </div>
    );
  }

  const startEdit = (ep: ArchitectEpisode) => {
    setEditingId(ep.id);
    setEditDraft({ ...ep });
  };

  const saveEdit = async () => {
    if (!editDraft) return;
    await onUpdateEpisodePlan(editDraft);
    setEditingId(null);
    setEditDraft(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-base font-bold text-white">مرحله ۳: طراحی ساختار و قسمت‌بندی اثر</h2>
          <p className="text-xs text-slate-400 mt-1 tabular-nums">
            ساختار داستانی دقیقاً برای {formatPersianNumber(config.episodeCount)} قسمت (هر قسمت حدود{' '}
            {formatPersianNumber(config.episodeDurationMinutes)} دقیقه) طراحی می‌شود.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 tabular-nums">
          <span>
            نسخه طرح: <strong className="text-slate-200">{formatPersianNumber(planVersion)}</strong>
          </span>
          <span className="text-slate-600">·</span>
          <span>
            وضعیت: <strong className="text-slate-200">{WORKFLOW_STATUS_LABELS[planStatus]}</strong>
          </span>
          {planHistory.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/80 text-slate-200 whitespace-nowrap"
            >
              <History className="w-3.5 h-3.5 text-violet-400" />
              <span>نسخه‌های قبلی ({formatPersianNumber(planHistory.length)})</span>
            </button>
          )}
        </div>
      </div>

      {/* Direction + Generate Controls */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={userDirection}
          onChange={(e) => setUserDirection(e.target.value)}
          placeholder="جهت‌دهی اختیاری برای قسمت‌بندی (مثال: قسمت میانی یک چرخش غیرمنتظره داشته باشد...)"
          className="flex-1 bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
        />
        {episodes.length === 0 ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onGenerateEpisodes(false, userDirection.trim() || undefined)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap shrink-0"
          >
            <Sparkles className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
            <span>
              {busy
                ? 'در حال طراحی قسمت‌ها...'
                : `تولید دقیق ${formatPersianNumber(config.episodeCount)} قسمت`}
            </span>
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => onGenerateEpisodes(true, userDirection.trim() || undefined)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-amber-500/40 disabled:opacity-50 text-amber-200 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            <span>{busy ? 'در حال طراحی ساختار جدید...' : 'فکر مجدد (قسمت‌بندی کاملاً جدید)'}</span>
          </button>
        )}
      </div>

      {/* Episodes List */}
      {episodes.length === 0 && !busy ? (
        <div className="bg-[#0E111A] border border-slate-800/80 rounded-xl p-8 text-center space-y-2">
          <div className="text-sm font-semibold text-slate-200">هنوز قسمت‌بندی تولید نشده است</div>
          <p className="text-xs text-slate-400">
            با فشردن دکمه تولید، ساختار کامل {formatPersianNumber(config.episodeCount)} قسمت همراه با هدف دراماتیک، قوس
            شخصیت‌ها، پیوند اپیزودها و نقطه اوج ساخته می‌شود.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {episodes.map((ep) => {
            const isEditing = editingId === ep.id && editDraft;
            return (
              <div key={ep.id} className="bg-[#0E111A] border border-slate-800/90 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-white tabular-nums">
                    <span className="text-violet-400">قسمت {formatPersianNumber(ep.episodeNumber)}</span>
                    <span className="text-slate-600">·</span>
                    <span>{ep.title}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400 tabular-nums">
                    <span>{formatPersianNumber(ep.durationMinutes)} دقیقه</span>
                    <span className="text-slate-600">·</span>
                    <span>پایان: {ep.endingStyle === 'cliffhanger' ? 'تعلیقی' : 'معمولی'}</span>
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startEdit(ep)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#12151F] hover:bg-slate-800 border border-slate-700/80 text-slate-200"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                        <span>ویرایش دستی</span>
                      </button>
                    )}
                  </div>
                </div>

                {!isEditing ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="md:col-span-2">
                      <div className="text-[11px] text-slate-400 mb-1">خلاصه قسمت</div>
                      <p className="text-slate-200 leading-relaxed">{ep.summary}</p>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 mb-1">اتفاق اصلی</div>
                      <p className="text-slate-300 leading-relaxed">{ep.mainEvent}</p>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 mb-1">هدف دراماتیک</div>
                      <p className="text-slate-300 leading-relaxed">{ep.dramaticGoal}</p>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 mb-1">پیشرفت داستان</div>
                      <p className="text-slate-300 leading-relaxed">{ep.storyProgression}</p>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 mb-1">پیشرفت شخصیت‌ها</div>
                      <p className="text-slate-300 leading-relaxed">{ep.characterProgression}</p>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 mb-1">ارتباط با قسمت قبلی</div>
                      <p className="text-slate-300 leading-relaxed">{ep.prevConnection}</p>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 mb-1">ارتباط با قسمت بعدی</div>
                      <p className="text-slate-300 leading-relaxed">{ep.nextConnection}</p>
                    </div>
                    <div className="md:col-span-2">
                      <div className="text-[11px] text-slate-400 mb-1">نقطه اوج</div>
                      <p className="text-slate-200 font-medium leading-relaxed">{ep.climax}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2">
                        <label className="block text-slate-400 mb-1">عنوان قسمت</label>
                        <input
                          type="text"
                          value={editDraft.title}
                          onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                          className="w-full bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">نوع پایان</label>
                        <select
                          value={editDraft.endingStyle}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              endingStyle: e.target.value as 'cliffhanger' | 'standard',
                            })
                          }
                          className="w-full bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-white"
                        >
                          <option value="cliffhanger">تعلیقی (Cliffhanger)</option>
                          <option value="standard">معمولی / جمع‌بندی‌شده</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">خلاصه</label>
                      <textarea
                        rows={2}
                        value={editDraft.summary}
                        onChange={(e) => setEditDraft({ ...editDraft, summary: e.target.value })}
                        className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">اتفاق اصلی</label>
                        <textarea
                          rows={2}
                          value={editDraft.mainEvent}
                          onChange={(e) => setEditDraft({ ...editDraft, mainEvent: e.target.value })}
                          className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">هدف دراماتیک</label>
                        <textarea
                          rows={2}
                          value={editDraft.dramaticGoal}
                          onChange={(e) => setEditDraft({ ...editDraft, dramaticGoal: e.target.value })}
                          className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">پیشرفت داستان</label>
                        <textarea
                          rows={2}
                          value={editDraft.storyProgression}
                          onChange={(e) => setEditDraft({ ...editDraft, storyProgression: e.target.value })}
                          className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">پیشرفت شخصیت‌ها</label>
                        <textarea
                          rows={2}
                          value={editDraft.characterProgression}
                          onChange={(e) => setEditDraft({ ...editDraft, characterProgression: e.target.value })}
                          className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">ارتباط با قسمت قبلی</label>
                        <input
                          type="text"
                          value={editDraft.prevConnection}
                          onChange={(e) => setEditDraft({ ...editDraft, prevConnection: e.target.value })}
                          className="w-full bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">ارتباط با قسمت بعدی</label>
                        <input
                          type="text"
                          value={editDraft.nextConnection}
                          onChange={(e) => setEditDraft({ ...editDraft, nextConnection: e.target.value })}
                          className="w-full bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">نقطه اوج</label>
                      <input
                        type="text"
                        value={editDraft.climax}
                        onChange={(e) => setEditDraft({ ...editDraft, climax: e.target.value })}
                        className="w-full bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-white"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                        className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-200"
                      >
                        انصراف
                      </button>
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>ذخیره تغییرات قسمت</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Approve Episode Plan */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
            <div className="text-xs text-slate-400 tabular-nums">
              تعداد قسمت‌های ساخته‌شده: {formatPersianNumber(episodes.length)} از {formatPersianNumber(config.episodeCount)}
            </div>
            <button
              type="button"
              disabled={busy || episodes.length !== config.episodeCount}
              onClick={onApproveEpisodePlan}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>تأیید قسمت‌بندی و ورود به نگارش فیلم‌نامه</span>
            </button>
          </div>
        </div>
      )}

      {/* Plan History */}
      {showHistory && planHistory.length > 0 && (
        <div className="space-y-3 border-t border-slate-800/80 pt-4">
          <h3 className="text-xs font-bold text-slate-200">نسخه‌های قبلی قسمت‌بندی (محفوظ‌شده)</h3>
          <div className="space-y-2.5">
            {planHistory.map((snap) => (
              <div
                key={`${snap.version}_${snap.createdAtIso}`}
                className="bg-[#0E111A] border border-slate-800/80 rounded-lg p-3.5 space-y-1.5"
              >
                <div className="text-xs font-semibold text-white tabular-nums">
                  نسخه {formatPersianNumber(snap.version)} · {formatPersianNumber(snap.episodes.length)} قسمت ·{' '}
                  {WORKFLOW_STATUS_LABELS[snap.status]}
                </div>
                <div className="text-[11px] text-slate-400 leading-relaxed">
                  {snap.episodes.map((e) => `${formatPersianNumber(e.episodeNumber)}. ${e.title}`).join('  |  ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
