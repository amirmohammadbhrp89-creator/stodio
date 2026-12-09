import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCode,
  FileText,
  Film,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Trash2,
  Video,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatBytesPersian, formatDurationSeconds, formatPersianNumber } from '../../lib/persian';
import {
  exportProjectJsonPackage,
  exportScreenplayMarkdown,
  exportStoryboardHtml,
  renderRealAnimaticWebm,
} from '../../services/exportService';
import {
  deleteTimelineClip,
  logProjectActivity,
  saveTimelineClip,
  syncTimelineFromScenes,
  updateProject,
} from '../../services/firestoreService';
import {
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STAGES_ORDER,
  ProductionStatus,
  TimelineClip,
} from '../../types/studio';
import { NoActiveProjectNotice } from '../creative/NoActiveProjectNotice';

export function TimelineExportView({ onCreateProject }: { onCreateProject: () => void }) {
  const { user } = useAuth();
  const { activeProject, episodes, characters, scenes, scripts, assets, timeline } = useStudio();

  const [playing, setPlaying] = useState(false);
  const [playIndex, setPlayIndex] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [renderProgress, setRenderProgress] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const orderedScenes = [...scenes].sort((a, b) => a.orderIndex - b.orderIndex);
  const currentPreviewScene = orderedScenes[playIndex] || null;

  useEffect(() => {
    const audioEl = audioRef.current;
    if (!playing || orderedScenes.length === 0) {
      if (audioEl) {
        audioEl.pause();
        audioEl.currentTime = 0;
      }
      return;
    }
    const sc = orderedScenes[playIndex];
    if (!sc) {
      setPlaying(false);
      return;
    }

    if (audioEl) {
      if (sc.primaryAudioUrl) {
        audioEl.src = sc.primaryAudioUrl;
        audioEl.play().catch(() => {});
      } else {
        audioEl.pause();
      }
    }

    const durationMs = Math.max(1500, Math.min(8000, (sc.durationSeconds || 4) * 1000));
    const timer = setTimeout(() => {
      if (playIndex + 1 < orderedScenes.length) {
        setPlayIndex((i) => i + 1);
      } else {
        setPlaying(false);
        setPlayIndex(0);
      }
    }, durationMs);

    return () => {
      clearTimeout(timer);
      if (audioEl) {
        audioEl.pause();
      }
    };
  }, [playing, playIndex, orderedScenes.length]);

  if (!activeProject) {
    return <NoActiveProjectNotice onCreateProject={onCreateProject} />;
  }

  const handleStageChange = async (nextStatus: ProductionStatus) => {
    if (!user) return;
    setError(null);
    try {
      await updateProject(user.uid, activeProject.id, { status: nextStatus });
      setFeedback(`وضعیت تولید پروژه به «${PRODUCTION_STATUS_LABELS[nextStatus]}» تغییر یافت.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تغییر وضعیت پروژه ناموفق بود.');
    }
  };

  const handleSyncTimeline = async () => {
    if (!user) return;
    setSyncing(true);
    setError(null);
    try {
      const added = await syncTimelineFromScenes(user.uid, activeProject.id, scenes);
      setFeedback(
        added > 0
          ? `${formatPersianNumber(added)} کلیپ جدید از صحنه‌ها به تایم‌لاین اضافه شد.`
          : 'تمام صحنه‌ها هم‌اکنون در تایم‌لاین همگام هستند.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'همگام‌سازی تایم‌لاین ناموفق بود.');
    } finally {
      setSyncing(false);
    }
  };

  const handleUpdateClipTransition = async (clip: TimelineClip, transition: TimelineClip['transition']) => {
    if (!user) return;
    setError(null);
    try {
      await saveTimelineClip(user.uid, activeProject.id, {
        id: clip.id,
        sceneId: clip.sceneId,
        track: clip.track,
        orderIndex: clip.orderIndex,
        startSeconds: clip.startSeconds,
        durationSeconds: clip.durationSeconds,
        transition,
        notes: clip.notes,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'به‌روزرسانی ترنزیشن ناموفق بود.');
    }
  };

  const handleDeleteClip = async (clipId: string) => {
    setError(null);
    try {
      await deleteTimelineClip(activeProject.id, clipId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حذف کلیپ از تایم‌لاین ناموفق بود.');
    }
  };

  const handleExportJson = async () => {
    if (!user) return;
    setError(null);
    try {
      const res = exportProjectJsonPackage({
        project: activeProject,
        episodes,
        characters,
        scenes: orderedScenes,
        script: scripts[0] || null,
        assets,
        timeline,
      });
      await logProjectActivity(user.uid, activeProject.id, 'export_json', `بسته کامل پروژه (${res.filename}) صادر شد.`);
      setFeedback(`فایل ${res.filename} (${formatBytesPersian(res.bytes)}) با موفقیت دانلود شد.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خروجی JSON با خطا مواجه شد.');
    }
  };

  const handleExportMarkdown = async () => {
    if (!user) return;
    setError(null);
    try {
      const res = exportScreenplayMarkdown(activeProject, scripts[0] || null, orderedScenes, characters);
      await logProjectActivity(user.uid, activeProject.id, 'export_script', `فیلم‌نامه (${res.filename}) صادر شد.`);
      setFeedback(`فایل ${res.filename} (${formatBytesPersian(res.bytes)}) با موفقیت دانلود شد.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خروجی فیلم‌نامه با خطا مواجه شد.');
    }
  };

  const handleExportStoryboard = async () => {
    if (!user) return;
    setError(null);
    try {
      const res = exportStoryboardHtml(activeProject, orderedScenes);
      await logProjectActivity(user.uid, activeProject.id, 'export_storyboard', `استوری‌بورد (${res.filename}) صادر شد.`);
      setFeedback(`فایل ${res.filename} (${formatBytesPersian(res.bytes)}) با موفقیت دانلود شد.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خروجی استوری‌بورد با خطا مواجه شد.');
    }
  };

  const handleRenderWebm = async () => {
    if (!user) return;
    setError(null);
    setFeedback(null);
    setRenderProgress(0);
    try {
      const res = await renderRealAnimaticWebm(activeProject, orderedScenes, setRenderProgress);
      await logProjectActivity(user.uid, activeProject.id, 'export_webm', `ویدیوی انیماتیک (${res.filename}) رندر شد.`);
      setFeedback(`ویدیوی واقعی ${res.filename} (${formatBytesPersian(res.bytes)}) تولید و دانلود شد.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'رندر ویدیوی WebM ناموفق بود.');
    } finally {
      setRenderProgress(null);
    }
  };

  const totalTimelineSeconds = timeline.reduce((max, c) => Math.max(max, c.startSeconds + c.durationSeconds), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">تدوین، تایم‌لاین و خروجی فیلم</h1>
          <p className="text-xs text-slate-400 mt-1">
            ترتیب‌بندی صحنه‌ها، همگام‌سازی صدا و تصویر، پیش‌نمایش انیماتیک و خروجی‌های قابل استناد
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label className="text-xs text-slate-400">مرحله پروژه:</label>
          <select
            value={activeProject.status}
            onChange={(e) => handleStageChange(e.target.value as ProductionStatus)}
            className="bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
          >
            {PRODUCTION_STAGES_ORDER.map((st) => (
              <option key={st} value={st}>
                {PRODUCTION_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200">{error}</div>
      )}
      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Preview Monitor & Export Bar */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-[#12151F] border border-slate-800/80 rounded-xl overflow-hidden">
          <div className="aspect-[16/9] bg-[#07090E] relative flex items-center justify-center">
            {currentPreviewScene ? (
              <>
                {currentPreviewScene.primaryVideoUrl ? (
                  <video
                    src={currentPreviewScene.primaryVideoUrl}
                    controls
                    className="w-full h-full object-contain"
                  />
                ) : currentPreviewScene.primaryImageUrl ? (
                  <img
                    src={currentPreviewScene.primaryImageUrl}
                    alt={currentPreviewScene.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center space-y-2 p-6">
                    <Film className="w-10 h-10 text-violet-400 mx-auto" />
                    <div className="text-sm font-bold text-white">{currentPreviewScene.title}</div>
                    <div className="text-xs text-slate-400 max-w-md">{currentPreviewScene.description}</div>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
                  <div className="text-[11px] text-violet-300">
                    صحنه {formatPersianNumber(currentPreviewScene.sceneNumber)} · {currentPreviewScene.location}
                  </div>
                  {(currentPreviewScene.dialogue || currentPreviewScene.narration) && (
                    <div className="text-xs text-white mt-1 line-clamp-2">
                      {currentPreviewScene.dialogue || currentPreviewScene.narration}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-500">صحنه‌ای برای پیش‌نمایش وجود ندارد.</div>
            )}
            <audio ref={audioRef} className="hidden" />
          </div>

          <div className="p-4 border-t border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={orderedScenes.length === 0}
                onClick={() => setPlaying(!playing)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white disabled:opacity-40"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'توقف پیش‌نمایش' : 'پخش انیماتیک صحنه‌ها'}</span>
              </button>
              <span className="text-xs text-slate-400 font-mono-tabular">
                {orderedScenes.length > 0 ? `${playIndex + 1} / ${orderedScenes.length}` : '0 / 0'}
              </span>
            </div>

            <div className="text-xs text-slate-400 font-mono-tabular">
              مدت تایم‌لاین: {formatDurationSeconds(totalTimelineSeconds)}
            </div>
          </div>
        </section>

        {/* Verifiable Export Pipeline */}
        <section className="lg:col-span-5 bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-white">پایپ‌لاین خروجی و رندر</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            خروجی‌ها مستقیماً از داده‌های واقعی پروژه ساخته شده و تنها پس از تولید فایل معتبر قابل دانلود خواهند بود.
          </p>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={renderProgress !== null || orderedScenes.length === 0}
              onClick={handleRenderWebm}
              className="w-full flex items-center justify-between p-3.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-right transition-colors disabled:opacity-50"
            >
              <div>
                <div className="text-xs font-semibold text-white">
                  {renderProgress !== null
                    ? `در حال رندر ویدیوی WebM... (${formatPersianNumber(renderProgress)}٪)`
                    : 'رندر ویدیوی انیماتیک (WebM)'}
                </div>
                <div className="text-[11px] text-slate-400">تولید فایل ویدیویی واقعی از فریم‌ها و زیرنویس صحنه‌ها</div>
              </div>
              {renderProgress !== null ? (
                <Loader2 className="w-4 h-4 animate-spin text-violet-300 shrink-0" />
              ) : (
                <Video className="w-4 h-4 text-violet-300 shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={handleExportStoryboard}
              className="w-full flex items-center justify-between p-3.5 rounded-lg bg-[#161B28] hover:bg-slate-800 border border-slate-800 text-right transition-colors"
            >
              <div>
                <div className="text-xs font-semibold text-white">خروجی استوری‌بورد (HTML چاپی)</div>
                <div className="text-[11px] text-slate-400">سند بصری قابل چاپ و اشتراک‌گذاری</div>
              </div>
              <Download className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={handleExportMarkdown}
              className="w-full flex items-center justify-between p-3.5 rounded-lg bg-[#161B28] hover:bg-slate-800 border border-slate-800 text-right transition-colors"
            >
              <div>
                <div className="text-xs font-semibold text-white">خروجی فیلم‌نامه و دیالوگ (Markdown)</div>
                <div className="text-[11px] text-slate-400">متن کامل داستان، شخصیت‌ها و صحنه‌بندی</div>
              </div>
              <FileText className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="w-full flex items-center justify-between p-3.5 rounded-lg bg-[#161B28] hover:bg-slate-800 border border-slate-800 text-right transition-colors"
            >
              <div>
                <div className="text-xs font-semibold text-white">بسته کامل پروژه (JSON)</div>
                <div className="text-[11px] text-slate-400">پشتیبان‌گیری و انتقال ساختاریافته کل داده‌ها</div>
              </div>
              <FileCode className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </section>
      </div>

      {/* Timeline Track Organizer */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-bold text-white">کلیپ‌های تایم‌لاین و ترنزیشن‌ها</h2>
          <button
            type="button"
            disabled={syncing || scenes.length === 0}
            onClick={handleSyncTimeline}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#161B28] hover:bg-slate-800 border border-slate-700 text-xs text-white disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>همگام‌سازی خودکار از صحنه‌ها</span>
          </button>
        </div>

        {timeline.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">
            هنوز کلیپی در تایم‌لاین چیده نشده است. برای افزودن خودکار صحنه‌ها روی دکمه همگام‌سازی کلیک کنید.
          </p>
        ) : (
          <div className="space-y-2">
            {timeline.map((clip, idx) => {
              const sc = scenes.find((s) => s.id === clip.sceneId);
              return (
                <div
                  key={clip.id}
                  className="p-3.5 rounded-lg bg-[#161B28] border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-tabular text-violet-300">#{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const sIdx = orderedScenes.findIndex((s) => s.id === clip.sceneId);
                        if (sIdx >= 0) setPlayIndex(sIdx);
                      }}
                      className="font-semibold text-white hover:text-violet-300 truncate"
                    >
                      {sc ? `صحنه ${sc.sceneNumber}: ${sc.title}` : clip.notes || clip.sceneId}
                    </button>
                    <span className="text-slate-400 font-mono-tabular">
                      {formatDurationSeconds(clip.startSeconds)} → {formatDurationSeconds(clip.startSeconds + clip.durationSeconds)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={clip.transition}
                      onChange={(e) => handleUpdateClipTransition(clip, e.target.value as TimelineClip['transition'])}
                      className="bg-[#0B0D13] border border-slate-700 rounded-md px-2.5 py-1 text-[11px] text-slate-200"
                    >
                      <option value="cut">برش مستقیم (Cut)</option>
                      <option value="fade">محو (Fade)</option>
                      <option value="dissolve">دیزالو (Dissolve)</option>
                      <option value="wipe">وایپ (Wipe)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteClip(clip.id)}
                      className="p-1.5 text-slate-400 hover:text-red-400 rounded"
                      title="حذف از تایم‌لاین"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
