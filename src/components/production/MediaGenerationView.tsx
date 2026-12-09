import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Loader2,
  Mic,
  Music,
  Upload,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatPersianDateTime, formatPersianNumber } from '../../lib/persian';
import {
  requestImageGenerationAdapter,
  requestMusicGenerationAdapter,
  requestTtsGeneration,
  requestVideoGenerationAdapter,
  uploadLocalWorkspaceMedia,
} from '../../services/apiClient';
import { createMediaAsset, recordGenerationJob, updateScene } from '../../services/firestoreService';
import { VISUAL_STYLE_LABELS, VisualStyle } from '../../types/studio';
import { NoActiveProjectNotice } from '../creative/NoActiveProjectNotice';

export function MediaGenerationView({ onCreateProject }: { onCreateProject: () => void }) {
  const { user } = useAuth();
  const { activeProject, scenes, characters, jobs, providers } = useStudio();

  const [tab, setTab] = useState<'voice' | 'image' | 'video' | 'history'>('voice');
  const [selectedSceneId, setSelectedSceneId] = useState<string>('');

  // Voice / TTS State
  const [ttsText, setTtsText] = useState('');
  const [voiceName, setVoiceName] = useState<'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr'>('Kore');
  const [voiceStyle, setVoiceStyle] = useState('راوی سینمایی با لحن گرم و واضح');
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [ttsBusy, setTtsBusy] = useState(false);

  // Image / Video / Music Adapter States
  const [imagePrompt, setImagePrompt] = useState('');
  const [imageStyle, setImageStyle] = useState<VisualStyle>('cinematic');
  const [videoPrompt, setVideoPrompt] = useState('');
  const [videoAspect, setVideoAspect] = useState<'16:9' | '9:16' | '1:1'>('16:9');
  const [videoDuration, setVideoDuration] = useState(5);
  const [musicPrompt, setMusicPrompt] = useState('');

  const [adapterBusy, setAdapterBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!activeProject) {
    return <NoActiveProjectNotice onCreateProject={onCreateProject} />;
  }

  const selectedScene = scenes.find((s) => s.id === selectedSceneId) || scenes[0] || null;
  const imageProvider = providers.find((p) => p.modality === 'image');
  const videoProvider = providers.find((p) => p.modality === 'video');
  const audioProvider = providers.find((p) => p.modality === 'audio');
  const musicProvider = providers.find((p) => p.modality === 'music');

  const fillFromScene = (sceneId: string) => {
    setSelectedSceneId(sceneId);
    const sc = scenes.find((s) => s.id === sceneId);
    if (!sc) return;
    setTtsText(sc.dialogue || sc.narration || sc.description || '');
    const assignedChars = characters.filter((c) => sc.characterIds?.includes(c.id));
    const charAnchors = assignedChars.map((c) => c.consistencyAnchorPrompt).filter(Boolean).join('; ');
    setImagePrompt(
      [sc.imagePrompt || sc.description, charAnchors, `Style: ${VISUAL_STYLE_LABELS[activeProject.visualStyle]}`]
        .filter(Boolean)
        .join(' | ')
    );
    setVideoPrompt(sc.videoPrompt || sc.description || '');
  };

  const handleGenerateTts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !ttsText.trim()) {
      setErrorMessage('لطفاً متن گفتار یا دیالوگ را وارد کنید.');
      return;
    }

    setTtsBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setTtsAudioUrl(null);

    try {
      const res = await requestTtsGeneration({
        text: ttsText,
        voiceName,
        style: voiceStyle,
      });

      const resolvedUrl = res.url || res.audioDataUrl;
      if (!resolvedUrl) {
        throw new Error('فایل صوتی معتبری دریافت نشد.');
      }

      setTtsAudioUrl(resolvedUrl);

      // Register real audio asset metadata (URL or local workspace path, never raw blob in Firestore)
      if (res.url) {
        await createMediaAsset(user.uid, activeProject.id, {
          assetType: 'audio',
          title: selectedScene ? `صداگذاری صحنه ${selectedScene.sceneNumber}` : `گفتار (${voiceName})`,
          provider: 'google-gemini-tts',
          model: res.model,
          storageAdapter: res.storageAdapter,
          url: res.url,
          mimeType: res.mimeType,
          sizeBytes: res.sizeBytes,
          prompt: ttsText.slice(0, 500),
          sceneId: selectedScene?.id,
        });
        if (selectedScene) {
          await updateScene(activeProject.id, selectedScene.id, { primaryAudioUrl: res.url });
        }
      }

      await recordGenerationJob(user.uid, activeProject.id, {
        modality: 'audio',
        provider: 'google-gemini-tts',
        model: res.model,
        promptSummary: ttsText.slice(0, 150),
        status: 'completed',
      });
      setStatusMessage('فایل صوتی با موفقیت تولید و در کتابخانه رسانه ثبت شد.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در تولید صدا';
      setErrorMessage(msg);
      await recordGenerationJob(user.uid, activeProject.id, {
        modality: 'audio',
        provider: 'google-gemini-tts',
        model: 'gemini-3.8-flash-lite-tts',
        promptSummary: ttsText.slice(0, 150),
        status: 'failed',
        errorMessage: msg.slice(0, 500),
      }).catch(() => {});
    } finally {
      setTtsBusy(false);
    }
  };

  const handleTestPaidAdapter = async (modality: 'image' | 'video' | 'music') => {
    if (!user) return;
    setAdapterBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      if (modality === 'image') {
        await requestImageGenerationAdapter({ prompt: imagePrompt, style: imageStyle });
      } else if (modality === 'video') {
        await requestVideoGenerationAdapter({ prompt: videoPrompt, aspect: videoAspect, duration: videoDuration });
      } else {
        await requestMusicGenerationAdapter({ prompt: musicPrompt });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'سرویس‌دهنده پیکربندی نشده است.';
      setErrorMessage(msg);
      await recordGenerationJob(user.uid, activeProject.id, {
        modality: modality === 'music' ? 'audio' : modality,
        provider: `${modality}-adapter`,
        model: modality === 'image' ? 'gemini-3.1-flash-lite-image' : modality === 'video' ? 'gemini-omni-1.2-flash' : 'lyria-3-clip-preview',
        promptSummary: (imagePrompt || videoPrompt || musicPrompt || modality).slice(0, 150),
        status: 'unconfigured',
        errorMessage: msg.slice(0, 500),
      }).catch(() => {});
    } finally {
      setAdapterBusy(false);
    }
  };

  const handleAttachManualMedia = async (
    e: React.ChangeEvent<HTMLInputElement>,
    assetType: 'image' | 'video' | 'audio'
  ) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setAdapterBusy(true);
    setErrorMessage(null);
    try {
      const uploaded = await uploadLocalWorkspaceMedia(file);
      await createMediaAsset(user.uid, activeProject.id, {
        assetType,
        title: selectedScene ? `${file.name} (صحنه ${selectedScene.sceneNumber})` : file.name,
        provider: 'manual_upload',
        storageAdapter: uploaded.storageAdapter,
        url: uploaded.url,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        sceneId: selectedScene?.id,
      });
      if (selectedScene) {
        if (assetType === 'image') await updateScene(activeProject.id, selectedScene.id, { primaryImageUrl: uploaded.url });
        if (assetType === 'video') await updateScene(activeProject.id, selectedScene.id, { primaryVideoUrl: uploaded.url });
        if (assetType === 'audio') await updateScene(activeProject.id, selectedScene.id, { primaryAudioUrl: uploaded.url });
      }
      setStatusMessage(`فایل «${file.name}» با موفقیت آپلود و به پروژه متصل شد.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'آپلود فایل ناموفق بود.');
    } finally {
      setAdapterBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">تولید تصویر، ویدیو و صدا</h1>
          <p className="text-xs text-slate-400 mt-1">
            آداپتورهای ماژولار هوش مصنوعی برای صداگذاری (TTS)، تصویرسازی و ویدیو با نمایش وضعیت واقعی سرویس‌ها
          </p>
        </div>

        {scenes.length > 0 && (
          <select
            value={selectedScene?.id || ''}
            onChange={(e) => fillFromScene(e.target.value)}
            className="bg-[#12151F] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
          >
            <option value="">انتخاب صحنه برای بارگذاری خودکار پرامپت...</option>
            {scenes.map((s) => (
              <option key={s.id} value={s.id}>
                صحنه {s.sceneNumber}: {s.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Sub-Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#12151F] border border-slate-800 rounded-lg">
        {[
          { id: 'voice', label: 'استودیو صدا و گفتار (TTS)', icon: Mic },
          { id: 'image', label: 'آداپتور تولید تصویر', icon: ImageIcon },
          { id: 'video', label: 'آداپتور تولید ویدیو', icon: Film },
          { id: 'history', label: `تاریخچه درخواست‌ها (${formatPersianNumber(jobs.length)})`, icon: Volume2 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id as typeof tab);
                setErrorMessage(null);
                setStatusMessage(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                tab === item.id ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Voice & Audio Tab */}
      {tab === 'voice' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleGenerateTts}
            className="lg:col-span-7 bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">تبدیل متن به گفتار و دیالوگ</h2>
              <span className="text-[11px] text-slate-400">
                وضعیت: {audioProvider?.configured ? 'آماده اتصال (Gemini TTS)' : 'کلید سرور تنظیم نشده'}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">پروفایل صدا</label>
                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value as typeof voiceName)}
                  className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="Kore">Kore — متعادل و واضح</option>
                  <option value="Puck">Puck — پرانرژی</option>
                  <option value="Charon">Charon — عمیق و جدی</option>
                  <option value="Fenrir">Fenrir — حماسی</option>
                  <option value="Zephyr">Zephyr — نرم و داستانی</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">لحن و سبک اجرا</label>
                <input
                  type="text"
                  value={voiceStyle}
                  onChange={(e) => setVoiceStyle(e.target.value)}
                  className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">متن نریشن یا دیالوگ</label>
              <textarea
                rows={5}
                value={ttsText}
                onChange={(e) => setTtsText(e.target.value)}
                placeholder="متن فارسی یا انگلیسی مورد نظر را بنویسید یا از منوی بالا یک صحنه انتخاب کنید..."
                className="w-full bg-[#161B28] border border-slate-700 rounded-lg p-3 text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={ttsBusy}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white disabled:opacity-60"
              >
                {ttsBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
                <span>{ttsBusy ? 'در حال تولید صدا...' : 'تولید فایل صوتی (WAV)'}</span>
              </button>

              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>آپلود صدا یا موسیقی پس‌زمینه</span>
                <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleAttachManualMedia(e, 'audio')} />
              </label>
            </div>

            {ttsAudioUrl && (
              <div className="p-4 rounded-lg bg-[#0B0D13] border border-slate-800 space-y-2">
                <div className="text-xs text-emerald-300 font-medium">پیش‌نمایش خروجی واقعی صدا:</div>
                <audio controls src={ttsAudioUrl} className="w-full" />
              </div>
            )}
          </form>

          {/* Music & SFX Adapter Panel */}
          <div className="lg:col-span-5 bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Music className="w-4 h-4 text-violet-400" />
              <h2 className="text-sm font-bold text-white">آداپتور موسیقی متن و افکت صوتی</h2>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {musicProvider?.messageFa || 'تولید موسیقی خودکار نیازمند فعال‌سازی مدل Lyria با کلید پولی است.'}
            </p>
            <textarea
              rows={3}
              value={musicPrompt}
              onChange={(e) => setMusicPrompt(e.target.value)}
              placeholder="توصیف موسیقی متن (مثال: 30s melancholic Persian ney and strings orchestral underscore)"
              className="w-full bg-[#161B28] border border-slate-700 rounded-lg p-3 text-xs text-white"
            />
            <button
              type="button"
              disabled={adapterBusy}
              onClick={() => handleTestPaidAdapter('music')}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
            >
              بررسی و فراخوانی آداپتور Lyria
            </button>
          </div>
        </div>
      )}

      {/* Image Adapter Tab */}
      {tab === 'image' && (
        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">آداپتور تولید تصویر (Text-to-Image / Character Reference)</h2>
            <span className="text-xs text-amber-300">
              وضعیت سرویس: {imageProvider?.configured ? 'فعال' : 'نیازمند کلید پولی (غیرفعال برای جلوگیری از هزینه)'}
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">{imageProvider?.messageFa}</p>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">سبک بصری</label>
              <select
                value={imageStyle}
                onChange={(e) => setImageStyle(e.target.value as VisualStyle)}
                className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                {(Object.keys(VISUAL_STYLE_LABELS) as VisualStyle[]).map((k) => (
                  <option key={k} value={k}>
                    {VISUAL_STYLE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">تصاویر مرجع شخصیت‌های متصل</label>
              <div className="bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-300">
                {formatPersianNumber(characters.reduce((sum, c) => sum + (c.referenceImageUrls?.length || 0), 0))} تصویر مرجع آماده ارسال در پروفایل شخصیت‌ها
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">پرامپت تصویر (انگلیسی)</label>
            <textarea
              rows={4}
              dir="ltr"
              value={imagePrompt}
              onChange={(e) => setImagePrompt(e.target.value)}
              placeholder="Cinematic wide shot, warm lantern glow, consistent character reference..."
              className="w-full bg-[#161B28] border border-slate-700 rounded-lg p-3 text-xs font-mono-tabular text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={adapterBusy}
              onClick={() => handleTestPaidAdapter('image')}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white"
            >
              درخواست از آداپتور تصویر
            </button>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>آپلود مستقیم فریم برای صحنه انتخاب‌شده</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleAttachManualMedia(e, 'image')} />
            </label>
          </div>
        </div>
      )}

      {/* Video Adapter Tab */}
      {tab === 'video' && (
        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">آداپتور تولید ویدیو (Text-to-Video / Image-to-Video)</h2>
            <span className="text-xs text-amber-300">
              وضعیت سرویس: {videoProvider?.configured ? 'فعال' : 'نیازمند کلید پولی (غیرفعال)'}
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">{videoProvider?.messageFa}</p>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">نسبت تصویر</label>
              <select
                value={videoAspect}
                onChange={(e) => setVideoAspect(e.target.value as typeof videoAspect)}
                className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="16:9">16:9 سینمایی</option>
                <option value="9:16">9:16 عمودی (موبایل)</option>
                <option value="1:1">1:1 مربعی</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">مدت کلیپ (ثانیه)</label>
              <input
                type="number"
                min={2}
                max={30}
                value={videoDuration}
                onChange={(e) => setVideoDuration(Number(e.target.value) || 5)}
                className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">پرامپت حرکت و ویدیو</label>
            <textarea
              rows={4}
              dir="ltr"
              value={videoPrompt}
              onChange={(e) => setVideoPrompt(e.target.value)}
              className="w-full bg-[#161B28] border border-slate-700 rounded-lg p-3 text-xs font-mono-tabular text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={adapterBusy}
              onClick={() => handleTestPaidAdapter('video')}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white"
            >
              بررسی آداپتور ویدیو
            </button>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>آپلود کلیپ ویدیویی برای صحنه</span>
              <input type="file" accept="video/*" className="hidden" onChange={(e) => handleAttachManualMedia(e, 'video')} />
            </label>
          </div>
        </div>
      )}

      {/* Jobs History Tab */}
      {tab === 'history' && (
        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl overflow-hidden">
          {jobs.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              هنوز هیچ درخواست تولیدی در این پروژه ثبت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#0F121B] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-medium">نوع</th>
                    <th className="py-3 px-4 font-medium">مدل / سرویس</th>
                    <th className="py-3 px-4 font-medium">خلاصه</th>
                    <th className="py-3 px-4 font-medium">وضعیت</th>
                    <th className="py-3 px-4 font-medium">زمان</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-800/20">
                      <td className="py-3 px-4 text-slate-200">{job.modality}</td>
                      <td className="py-3 px-4 font-mono-tabular text-slate-300" dir="ltr">{job.model}</td>
                      <td className="py-3 px-4 text-slate-400 max-w-xs truncate">{job.promptSummary || job.errorMessage || '—'}</td>
                      <td className="py-3 px-4">
                        <span
                          className={
                            job.status === 'completed'
                              ? 'text-emerald-400'
                              : job.status === 'unconfigured'
                              ? 'text-amber-300'
                              : 'text-red-400'
                          }
                        >
                          {job.status === 'completed'
                            ? 'تکمیل‌شده'
                            : job.status === 'unconfigured'
                            ? 'پیکربندی‌نشده'
                            : 'ناموفق'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 tabular-nums">{formatPersianDateTime(job.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
