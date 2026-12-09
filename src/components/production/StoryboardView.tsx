import React, { useState } from 'react';
import { CheckCircle2, Film, Loader2, ShieldAlert, Sparkles, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatDurationSeconds, formatPersianNumber } from '../../lib/persian';
import { requestContinuityAnalysis, uploadLocalWorkspaceMedia } from '../../services/apiClient';
import { createMediaAsset, updateScene } from '../../services/firestoreService';
import { NoActiveProjectNotice } from '../creative/NoActiveProjectNotice';

export function StoryboardView({ onCreateProject }: { onCreateProject: () => void }) {
  const { user, settings } = useAuth();
  const { activeProject, scenes, characters, setRoute } = useStudio();

  const [checkingContinuity, setCheckingContinuity] = useState(false);
  const [continuityReport, setContinuityReport] = useState<{
    summary: string;
    issues: Array<{ severity: string; area: string; description: string; recommendation: string }>;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadingSceneId, setUploadingSceneId] = useState<string | null>(null);

  if (!activeProject) {
    return <NoActiveProjectNotice onCreateProject={onCreateProject} />;
  }

  const handleRunContinuityCheck = async () => {
    if (scenes.length === 0) return;
    setCheckingContinuity(true);
    setError(null);
    try {
      const res = await requestContinuityAnalysis({
        projectTitle: activeProject.title,
        visualStyle: activeProject.visualStyle,
        characters: characters.map((c) => ({
          name: c.name,
          appearance: c.appearanceDescription,
          clothing: c.clothing,
        })),
        scenes: scenes.map((s) => ({
          sceneNumber: s.sceneNumber,
          title: s.title,
          location: s.location,
          timeOfDay: s.timeOfDay,
          description: s.description,
          dialogue: s.dialogue || '',
        })),
        model: settings?.defaultTextModel,
      });
      setContinuityReport(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تحلیل پیوستگی با خطا مواجه شد.');
    } finally {
      setCheckingContinuity(false);
    }
  };

  const handleUploadFrame = async (sceneId: string, sceneTitle: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingSceneId(sceneId);
    setError(null);
    try {
      const uploaded = await uploadLocalWorkspaceMedia(file);
      await createMediaAsset(user.uid, activeProject.id, {
        assetType: 'storyboard',
        title: `فریم استوری‌بورد: ${sceneTitle}`,
        provider: 'manual_upload',
        storageAdapter: uploaded.storageAdapter,
        url: uploaded.url,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        sceneId,
      });
      await updateScene(activeProject.id, sceneId, { primaryImageUrl: uploaded.url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'آپلود تصویر فریم ناموفق بود.');
    } finally {
      setUploadingSceneId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">استوری‌بورد بصری و پیوستگی پروژه</h1>
          <p className="text-xs text-slate-400 mt-1">
            نمای بصری صحنه‌ها، زمان‌بندی کادربندی و تحلیل هوشمند انسجام داستان و شخصیت‌ها
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={checkingContinuity || scenes.length === 0}
            onClick={handleRunContinuityCheck}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#161B28] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-white disabled:opacity-50"
          >
            {checkingContinuity ? <Loader2 className="w-4 h-4 animate-spin text-violet-400" /> : <Sparkles className="w-4 h-4 text-violet-400" />}
            <span>تحلیل پیوستگی داستان</span>
          </button>
          <button
            type="button"
            onClick={() => setRoute('scenes')}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
          >
            مدیریت صحنه‌ها
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200">{error}</div>
      )}

      {continuityReport && (
        <section className="bg-[#12151F] border border-violet-500/30 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-violet-400" />
              <span>گزارش ناظر پیوستگی (Continuity)</span>
            </h2>
            <button type="button" onClick={() => setContinuityReport(null)} className="text-xs text-slate-400 hover:text-white">
              بستن
            </button>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{continuityReport.summary}</p>
          {continuityReport.issues.length > 0 && (
            <div className="grid md:grid-cols-2 gap-3">
              {continuityReport.issues.map((issue, idx) => (
                <div key={idx} className="p-3.5 rounded-lg bg-[#161B28] border border-slate-800 space-y-1.5">
                  <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>{issue.area} ({issue.severity})</span>
                  </div>
                  <p className="text-xs text-slate-300">{issue.description}</p>
                  <p className="text-[11px] text-emerald-300">پیشنهاد: {issue.recommendation}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {scenes.length === 0 ? (
        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-12 text-center space-y-3">
          <Film className="w-10 h-10 text-slate-500 mx-auto" />
          <p className="text-xs text-slate-400">برای مشاهده استوری‌بورد، ابتدا صحنه‌های پروژه را ایجاد یا از داستان استخراج کنید.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {scenes.map((sc) => {
            const assignedChars = characters.filter((c) => sc.characterIds?.includes(c.id));
            return (
              <article key={sc.id} className="bg-[#12151F] border border-slate-800/80 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[16/9] bg-[#0B0D13] relative overflow-hidden border-b border-slate-800/80">
                  {sc.primaryImageUrl ? (
                    <img
                      src={sc.primaryImageUrl}
                      alt={sc.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500 p-4 text-center">
                      <Film className="w-7 h-7" />
                      <span className="text-[11px]">فریم بصری ثبت نشده است</span>
                    </div>
                  )}

                  <label className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/75 hover:bg-black/90 text-[11px] text-white cursor-pointer border border-white/10">
                    <Upload className="w-3 h-3" />
                    <span>{uploadingSceneId === sc.id ? 'در حال آپلود...' : 'بارگذاری فریم'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadFrame(sc.id, sc.title, e)}
                    />
                  </label>
                </div>

                <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-400 flex items-center justify-between">
                      <span className="text-violet-300 font-semibold tabular-nums">
                        صحنه {formatPersianNumber(sc.sceneNumber)} · {sc.location}
                      </span>
                      <span className="font-mono-tabular">{formatDurationSeconds(sc.durationSeconds)}</span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{sc.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">{sc.description}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-800/70 space-y-1 text-[11px] text-slate-400">
                    {sc.cameraAngle && <div>کادربندی: {sc.cameraAngle}</div>}
                    {assignedChars.length > 0 && (
                      <div>شخصیت‌ها: {assignedChars.map((c) => c.name).join('، ')}</div>
                    )}
                    {sc.dialogue && (
                      <div className="text-slate-300 bg-[#0B0D13] p-2 rounded-lg line-clamp-2">
                        «{sc.dialogue}»
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
