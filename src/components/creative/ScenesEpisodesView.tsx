import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  Film,
  Layers,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatDurationSeconds, formatPersianNumber } from '../../lib/persian';
import {
  createEpisode,
  createScene,
  deleteEpisode,
  deleteScene,
  reorderScenesBatch,
  updateEpisode,
  updateScene,
} from '../../services/firestoreService';
import { Episode, PRODUCTION_STATUS_LABELS, PRODUCTION_STAGES_ORDER, ProductionStatus, Scene } from '../../types/studio';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { NoActiveProjectNotice } from './NoActiveProjectNotice';

export function ScenesEpisodesView({ onCreateProject }: { onCreateProject: () => void }) {
  const { user } = useAuth();
  const { activeProject, episodes, scenes, characters } = useStudio();

  const [selectedEpisodeFilter, setSelectedEpisodeFilter] = useState<string>('all');
  const [episodeModalOpen, setEpisodeModalOpen] = useState(false);
  const [editingEpisode, setEditingEpisode] = useState<Episode | null>(null);

  const [epSeason, setEpSeason] = useState(1);
  const [epNumber, setEpNumber] = useState(1);
  const [epTitle, setEpTitle] = useState('');
  const [epSynopsis, setEpSynopsis] = useState('');
  const [epDuration, setEpDuration] = useState(180);
  const [epStatus, setEpStatus] = useState<ProductionStatus>('planning');

  const [sceneModalOpen, setSceneModalOpen] = useState(false);
  const [editingScene, setEditingScene] = useState<Scene | null>(null);
  const [scTitle, setScTitle] = useState('');
  const [scDescription, setScDescription] = useState('');
  const [scEpisodeId, setScEpisodeId] = useState('');
  const [scLocation, setScLocation] = useState('');
  const [scTimeOfDay, setScTimeOfDay] = useState('روز');
  const [scCameraAngle, setScCameraAngle] = useState('نمای متوسط (Medium Shot)');
  const [scCameraMovement, setScCameraMovement] = useState('ثابت / حرکت نرم');
  const [scLighting, setScLighting] = useState('نورپردازی سینمایی نرم');
  const [scAtmosphere, setScAtmosphere] = useState('مرموز و پرعمق');
  const [scDialogue, setScDialogue] = useState('');
  const [scNarration, setScNarration] = useState('');
  const [scDuration, setScDuration] = useState(8);
  const [scCharacterIds, setScCharacterIds] = useState<string[]>([]);
  const [scImagePrompt, setScImagePrompt] = useState('');
  const [scVideoPrompt, setScVideoPrompt] = useState('');
  const [scContinuityNotes, setScContinuityNotes] = useState('');

  const [deleteSceneTarget, setDeleteSceneTarget] = useState<Scene | null>(null);
  const [saving, setSaving] = useState(false);

  if (!activeProject) {
    return <NoActiveProjectNotice onCreateProject={onCreateProject} />;
  }

  const filteredScenes = useMemo(() => {
    if (selectedEpisodeFilter === 'all') return scenes;
    if (selectedEpisodeFilter === 'unassigned') return scenes.filter((s) => !s.episodeId);
    return scenes.filter((s) => s.episodeId === selectedEpisodeFilter);
  }, [scenes, selectedEpisodeFilter]);

  const openNewEpisode = () => {
    setEditingEpisode(null);
    setEpSeason(1);
    setEpNumber(episodes.length + 1);
    setEpTitle('');
    setEpSynopsis('');
    setEpDuration(180);
    setEpStatus('planning');
    setEpisodeModalOpen(true);
  };

  const openEditEpisode = (ep: Episode) => {
    setEditingEpisode(ep);
    setEpSeason(ep.seasonNumber);
    setEpNumber(ep.episodeNumber);
    setEpTitle(ep.title);
    setEpSynopsis(ep.synopsis);
    setEpDuration(ep.durationSeconds);
    setEpStatus(ep.status);
    setEpisodeModalOpen(true);
  };

  const saveEp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !epTitle.trim()) return;
    setSaving(true);
    try {
      if (editingEpisode) {
        await updateEpisode(activeProject.id, editingEpisode.id, {
          seasonNumber: epSeason,
          episodeNumber: epNumber,
          title: epTitle,
          synopsis: epSynopsis,
          durationSeconds: epDuration,
          status: epStatus,
        });
      } else {
        await createEpisode(user.uid, activeProject.id, {
          seasonNumber: epSeason,
          episodeNumber: epNumber,
          title: epTitle,
          synopsis: epSynopsis,
          durationSeconds: epDuration,
        });
      }
      setEpisodeModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const openNewScene = () => {
    setEditingScene(null);
    setScTitle('');
    setScDescription('');
    setScEpisodeId(selectedEpisodeFilter !== 'all' && selectedEpisodeFilter !== 'unassigned' ? selectedEpisodeFilter : '');
    setScLocation('');
    setScTimeOfDay('روز');
    setScCameraAngle('نمای متوسط (Medium Shot)');
    setScCameraMovement('حرکت نرم دوربین');
    setScLighting('نورپردازی سینمایی');
    setScAtmosphere('آرام و سینمایی');
    setScDialogue('');
    setScNarration('');
    setScDuration(8);
    setScCharacterIds([]);
    setScImagePrompt('');
    setScVideoPrompt('');
    setScContinuityNotes('');
    setSceneModalOpen(true);
  };

  const openEditScene = (sc: Scene) => {
    setEditingScene(sc);
    setScTitle(sc.title);
    setScDescription(sc.description);
    setScEpisodeId(sc.episodeId || '');
    setScLocation(sc.location);
    setScTimeOfDay(sc.timeOfDay);
    setScCameraAngle(sc.cameraAngle || '');
    setScCameraMovement(sc.cameraMovement || '');
    setScLighting(sc.lighting || '');
    setScAtmosphere(sc.atmosphere || '');
    setScDialogue(sc.dialogue || '');
    setScNarration(sc.narration || '');
    setScDuration(sc.durationSeconds || 8);
    setScCharacterIds(sc.characterIds || []);
    setScImagePrompt(sc.imagePrompt || '');
    setScVideoPrompt(sc.videoPrompt || '');
    setScContinuityNotes(sc.continuityNotes || '');
    setSceneModalOpen(true);
  };

  const saveSc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !scTitle.trim()) return;
    setSaving(true);
    try {
      if (editingScene) {
        await updateScene(activeProject.id, editingScene.id, {
          title: scTitle,
          description: scDescription,
          episodeId: scEpisodeId || undefined,
          location: scLocation,
          timeOfDay: scTimeOfDay,
          cameraAngle: scCameraAngle,
          cameraMovement: scCameraMovement,
          lighting: scLighting,
          atmosphere: scAtmosphere,
          dialogue: scDialogue,
          narration: scNarration,
          durationSeconds: scDuration,
          characterIds: scCharacterIds,
          imagePrompt: scImagePrompt,
          videoPrompt: scVideoPrompt,
          continuityNotes: scContinuityNotes,
        });
      } else {
        await createScene(user.uid, activeProject.id, {
          episodeId: scEpisodeId || undefined,
          sceneNumber: scenes.length + 1,
          orderIndex: scenes.length,
          title: scTitle,
          description: scDescription,
          location: scLocation || 'نامشخص',
          timeOfDay: scTimeOfDay,
          characterIds: scCharacterIds,
          cameraAngle: scCameraAngle,
          cameraMovement: scCameraMovement,
          lighting: scLighting,
          atmosphere: scAtmosphere,
          dialogue: scDialogue,
          narration: scNarration,
          durationSeconds: scDuration,
          imagePrompt: scImagePrompt,
          videoPrompt: scVideoPrompt,
          continuityNotes: scContinuityNotes,
        });
      }
      setSceneModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicateScene = async (sc: Scene) => {
    if (!user) return;
    await createScene(user.uid, activeProject.id, {
      episodeId: sc.episodeId,
      sceneNumber: scenes.length + 1,
      orderIndex: scenes.length,
      title: `${sc.title} (کپی)`,
      description: sc.description,
      location: sc.location,
      timeOfDay: sc.timeOfDay,
      characterIds: sc.characterIds,
      cameraAngle: sc.cameraAngle,
      cameraMovement: sc.cameraMovement,
      lighting: sc.lighting,
      atmosphere: sc.atmosphere,
      dialogue: sc.dialogue,
      narration: sc.narration,
      durationSeconds: sc.durationSeconds,
      imagePrompt: sc.imagePrompt,
      videoPrompt: sc.videoPrompt,
      continuityNotes: sc.continuityNotes,
    });
  };

  const moveScene = async (indexInAll: number, direction: -1 | 1) => {
    const targetIdx = indexInAll + direction;
    if (targetIdx < 0 || targetIdx >= scenes.length) return;
    const copy = [...scenes];
    const [removed] = copy.splice(indexInAll, 1);
    copy.splice(targetIdx, 0, removed);
    await reorderScenesBatch(activeProject.id, copy);
  };

  const toggleSceneChar = (charId: string) => {
    setScCharacterIds((prev) =>
      prev.includes(charId) ? prev.filter((id) => id !== charId) : [...prev, charId]
    );
  };

  return (
    <div className="space-y-8">
      {/* Episodes & Seasons */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white">اپیزودها و صحنه‌پردازی</h1>
            <p className="text-xs text-slate-400 mt-1">
              سازمان‌دهی فصل‌ها، قسمت‌ها، صحنه‌ها، چیدمان دوربین و پیوستگی شخصیت‌ها
            </p>
          </div>
          <button
            type="button"
            onClick={openNewEpisode}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#161B28] hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-white whitespace-nowrap"
          >
            <Layers className="w-4 h-4 text-violet-400" />
            <span>افزودن اپیزود</span>
          </button>
        </div>

        {episodes.length === 0 ? (
          <div className="p-5 rounded-xl bg-[#12151F] border border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
            <span>هنوز اپیزودی برای این پروژه تعریف نشده است (برای فیلم‌های کوتاه می‌توانید مستقیماً صحنه بسازید).</span>
            <button type="button" onClick={openNewEpisode} className="text-violet-300 hover:text-violet-200 whitespace-nowrap">
              تعریف اپیزود
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {episodes.map((ep) => (
              <div key={ep.id} className="bg-[#12151F] border border-slate-800/80 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-violet-300 font-medium tabular-nums">
                    فصل {formatPersianNumber(ep.seasonNumber)} · قسمت {formatPersianNumber(ep.episodeNumber)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditEpisode(ep)}
                      className="p-1 text-slate-400 hover:text-white rounded"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEpisode(activeProject.id, ep.id)}
                      className="p-1 text-slate-400 hover:text-red-400 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-sm font-bold text-white">{ep.title}</div>
                <div className="text-[11px] text-slate-400 flex items-center justify-between">
                  <span>{PRODUCTION_STATUS_LABELS[ep.status]}</span>
                  <span className="font-mono-tabular">{formatDurationSeconds(ep.durationSeconds)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Scenes Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-white">
              فهرست صحنه‌ها ({formatPersianNumber(filteredScenes.length)})
            </h2>
            {episodes.length > 0 && (
              <select
                value={selectedEpisodeFilter}
                onChange={(e) => setSelectedEpisodeFilter(e.target.value)}
                className="bg-[#12151F] border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-200"
              >
                <option value="all">همه صحنه‌ها</option>
                <option value="unassigned">بدون اپیزود</option>
                {episodes.map((ep) => (
                  <option key={ep.id} value={ep.id}>
                    فصل {ep.seasonNumber} - قسمت {ep.episodeNumber}: {ep.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <button
            type="button"
            onClick={openNewScene}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>صحنه جدید</span>
          </button>
        </div>

        {filteredScenes.length === 0 ? (
          <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-10 text-center space-y-3">
            <Film className="w-9 h-9 text-slate-500 mx-auto" />
            <p className="text-xs text-slate-400">صحنه‌ای در این بخش ثبت نشده است.</p>
            <button
              type="button"
              onClick={openNewScene}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs text-white"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن اولین صحنه</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredScenes.map((sc) => {
              const allIdx = scenes.findIndex((x) => x.id === sc.id);
              const assignedChars = characters.filter((c) => sc.characterIds?.includes(c.id));
              return (
                <div
                  key={sc.id}
                  className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 flex flex-col md:flex-row md:items-start justify-between gap-4"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-bold text-violet-300 tabular-nums">
                        صحنه {formatPersianNumber(sc.sceneNumber)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{sc.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sc.timeOfDay}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{formatDurationSeconds(sc.durationSeconds)}</span>
                    </div>
                    <h3 className="text-base font-bold text-white">{sc.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{sc.description}</p>

                    {(sc.cameraAngle || sc.lighting || assignedChars.length > 0) && (
                      <div className="text-[11px] text-slate-400 flex flex-wrap gap-x-4 gap-y-1 pt-1">
                        {sc.cameraAngle && <span>دوربین: {sc.cameraAngle}</span>}
                        {sc.lighting && <span>نور: {sc.lighting}</span>}
                        {assignedChars.length > 0 && (
                          <span>شخصیت‌ها: {assignedChars.map((c) => c.name).join('، ')}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={allIdx <= 0}
                      onClick={() => moveScene(allIdx, -1)}
                      title="انتقال به بالا"
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={allIdx >= scenes.length - 1}
                      onClick={() => moveScene(allIdx, 1)}
                      title="انتقال به پایین"
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditScene(sc)}
                      title="ویرایش صحنه"
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateScene(sc)}
                      title="تکثیر صحنه"
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteSceneTarget(sc)}
                      title="حذف صحنه"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Episode Modal */}
      {episodeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#12151F] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">{editingEpisode ? 'ویرایش اپیزود' : 'ایجاد اپیزود جدید'}</h3>
              <button type="button" onClick={() => setEpisodeModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveEp} className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">فصل</label>
                  <input
                    type="number"
                    min={1}
                    value={epSeason}
                    onChange={(e) => setEpSeason(Number(e.target.value) || 1)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">شماره قسمت</label>
                  <input
                    type="number"
                    min={1}
                    value={epNumber}
                    onChange={(e) => setEpNumber(Number(e.target.value) || 1)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">مدت (ثانیه)</label>
                  <input
                    type="number"
                    min={0}
                    value={epDuration}
                    onChange={(e) => setEpDuration(Number(e.target.value) || 0)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">عنوان اپیزود *</label>
                <input
                  type="text"
                  value={epTitle}
                  onChange={(e) => setEpTitle(e.target.value)}
                  className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              {editingEpisode && (
                <div>
                  <label className="block text-xs text-slate-300 mb-1">وضعیت تولید</label>
                  <select
                    value={epStatus}
                    onChange={(e) => setEpStatus(e.target.value as ProductionStatus)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {PRODUCTION_STAGES_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {PRODUCTION_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs text-slate-300 mb-1">خلاصه اپیزود</label>
                <textarea
                  rows={3}
                  value={epSynopsis}
                  onChange={(e) => setEpSynopsis(e.target.value)}
                  className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEpisodeModalOpen(false)} className="px-4 py-2 text-xs bg-slate-800 rounded-lg text-slate-300">
                  انصراف
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 text-xs font-semibold bg-violet-600 rounded-lg text-white">
                  {saving ? 'در حال ذخیره...' : 'ذخیره'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Scene Modal */}
      {sceneModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-[#12151F] border border-slate-800 rounded-xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">{editingScene ? `ویرایش صحنه: ${editingScene.title}` : 'ایجاد صحنه جدید'}</h3>
              <button type="button" onClick={() => setSceneModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveSc} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-300 mb-1">عنوان صحنه *</label>
                  <input
                    type="text"
                    value={scTitle}
                    onChange={(e) => setScTitle(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">مدت زمان (ثانیه)</label>
                  <input
                    type="number"
                    min={1}
                    max={3600}
                    value={scDuration}
                    onChange={(e) => setScDuration(Number(e.target.value) || 8)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">مکان</label>
                  <input
                    type="text"
                    value={scLocation}
                    onChange={(e) => setScLocation(e.target.value)}
                    placeholder="داخلی - کارگاه ساعت‌سازی"
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">زمان روز</label>
                  <input
                    type="text"
                    value={scTimeOfDay}
                    onChange={(e) => setScTimeOfDay(e.target.value)}
                    placeholder="غروب / شب"
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">اپیزود مرتبط</label>
                  <select
                    value={scEpisodeId}
                    onChange={(e) => setScEpisodeId(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="">بدون اپیزود</option>
                    {episodes.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        فصل {ep.seasonNumber} - قسمت {ep.episodeNumber}: {ep.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">توضیح اکشن و رویداد صحنه</label>
                <textarea
                  rows={3}
                  value={scDescription}
                  onChange={(e) => setScDescription(e.target.value)}
                  className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>

              {characters.length > 0 && (
                <div>
                  <label className="block text-xs text-slate-300 mb-1.5">شخصیت‌های حاضر در صحنه</label>
                  <div className="flex flex-wrap gap-2">
                    {characters.map((ch) => {
                      const active = scCharacterIds.includes(ch.id);
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => toggleSceneChar(ch.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                            active
                              ? 'bg-violet-600/25 border-violet-500 text-violet-200'
                              : 'bg-[#161B28] border-slate-700 text-slate-300'
                          }`}
                        >
                          {ch.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">زاویه دوربین</label>
                  <input
                    type="text"
                    value={scCameraAngle}
                    onChange={(e) => setScCameraAngle(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">حرکت دوربین</label>
                  <input
                    type="text"
                    value={scCameraMovement}
                    onChange={(e) => setScCameraMovement(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">نورپردازی</label>
                  <input
                    type="text"
                    value={scLighting}
                    onChange={(e) => setScLighting(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">فضا و اتمسفر</label>
                  <input
                    type="text"
                    value={scAtmosphere}
                    onChange={(e) => setScAtmosphere(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">دیالوگ صحنه</label>
                  <textarea
                    rows={2}
                    value={scDialogue}
                    onChange={(e) => setScDialogue(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">نریشن (گفتار متن)</label>
                  <textarea
                    rows={2}
                    value={scNarration}
                    onChange={(e) => setScNarration(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">پرامپت تصویر (انگلیسی)</label>
                  <textarea
                    rows={2}
                    dir="ltr"
                    value={scImagePrompt}
                    onChange={(e) => setScImagePrompt(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono-tabular text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">پرامپت ویدیو (انگلیسی)</label>
                  <textarea
                    rows={2}
                    dir="ltr"
                    value={scVideoPrompt}
                    onChange={(e) => setScVideoPrompt(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono-tabular text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">یادداشت‌های پیوستگی صحنه (Continuity)</label>
                <input
                  type="text"
                  value={scContinuityNotes}
                  onChange={(e) => setScContinuityNotes(e.target.value)}
                  className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button type="button" onClick={() => setSceneModalOpen(false)} className="px-4 py-2 text-xs bg-slate-800 rounded-lg text-slate-300">
                  انصراف
                </button>
                <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold bg-violet-600 rounded-lg text-white">
                  {saving ? 'در حال ذخیره...' : 'ذخیره صحنه'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteSceneTarget)}
        title="حذف صحنه"
        description={`آیا از حذف «${deleteSceneTarget?.title || ''}» مطمئن هستید؟`}
        confirmLabel="حذف صحنه"
        danger
        onConfirm={async () => {
          if (!deleteSceneTarget) return;
          await deleteScene(activeProject.id, deleteSceneTarget.id);
          setDeleteSceneTarget(null);
        }}
        onCancel={() => setDeleteSceneTarget(null)}
      />
    </div>
  );
}
