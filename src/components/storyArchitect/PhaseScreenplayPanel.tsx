import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  History,
  MessageSquareQuote,
  RefreshCw,
  Save,
  Sparkles,
} from 'lucide-react';
import { formatPersianNumber } from '../../lib/persian';
import {
  ArchitectEpisode,
  ArchitectScene,
  WORKFLOW_STATUS_LABELS,
} from '../../types/storyArchitect';

interface PhaseScreenplayPanelProps {
  episodesApproved: boolean;
  episodes: ArchitectEpisode[];
  selectedEpisodeId: string;
  onSelectEpisodeId: (id: string) => void;
  busyAction: string | null;
  onGenerateScreenplay: (episode: ArchitectEpisode, userInstruction?: string) => Promise<void>;
  onRewriteScene: (episode: ArchitectEpisode, sceneId: string, instruction: string) => Promise<void>;
  onPolishDialogues: (episode: ArchitectEpisode, sceneId?: string, instruction?: string) => Promise<void>;
  onSaveManualEpisodeScript: (episode: ArchitectEpisode) => Promise<void>;
  onApproveEpisodeScript: (episode: ArchitectEpisode) => Promise<void>;
  onGoToEpisodes: () => void;
}

export function PhaseScreenplayPanel({
  episodesApproved,
  episodes,
  selectedEpisodeId,
  onSelectEpisodeId,
  busyAction,
  onGenerateScreenplay,
  onRewriteScene,
  onPolishDialogues,
  onSaveManualEpisodeScript,
  onApproveEpisodeScript,
  onGoToEpisodes,
}: PhaseScreenplayPanelProps) {
  const [rewriteNote, setRewriteNote] = useState('');
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [sceneDraft, setSceneDraft] = useState<ArchitectScene | null>(null);
  const [sceneRewritePrompt, setSceneRewritePrompt] = useState<Record<string, string>>({});
  const [editingMeta, setEditingMeta] = useState(false);
  const [metaSummary, setMetaSummary] = useState('');
  const [metaEnding, setMetaEnding] = useState('');
  const [showRevisions, setShowRevisions] = useState(false);

  const selectedEpisode = useMemo(
    () => episodes.find((e) => e.id === selectedEpisodeId) || episodes[0] || null,
    [episodes, selectedEpisodeId]
  );

  useEffect(() => {
    setEditingSceneId(null);
    setSceneDraft(null);
    setEditingMeta(false);
    if (selectedEpisode) {
      setMetaSummary(selectedEpisode.scriptSummary || selectedEpisode.summary || '');
      setMetaEnding(selectedEpisode.episodeEnding || '');
    }
  }, [selectedEpisode?.id]);

  if (!episodesApproved) {
    return (
      <div className="py-10 text-center space-y-3">
        <p className="text-sm text-slate-300 font-semibold">ابتدا قسمت‌بندی را در مرحله ۳ تأیید کنید.</p>
        <p className="text-xs text-slate-400">
          نگارش فیلم‌نامه هر قسمت پس از تأیید ساختار کامل قسمت‌ها باز می‌شود.
        </p>
        <button
          type="button"
          onClick={onGoToEpisodes}
          className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
        >
          بازگشت به مرحله قسمت‌بندی
        </button>
      </div>
    );
  }

  if (!selectedEpisode) {
    return <div className="text-xs text-slate-400 py-8 text-center">قسمتی برای نگارش فیلم‌نامه یافت نشد.</div>;
  }

  const scenes = selectedEpisode.scenes || [];
  const totalSeconds = scenes.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);
  const totalMinutesApprox = Math.round((totalSeconds / 60) * 10) / 10;

  const handleSaveSceneEdit = async () => {
    if (!sceneDraft) return;
    const updatedScenes = scenes.map((s) => (s.sceneId === sceneDraft.sceneId ? sceneDraft : s));
    await onSaveManualEpisodeScript({
      ...selectedEpisode,
      scenes: updatedScenes,
      scriptStatus: 'REVISED',
    });
    setEditingSceneId(null);
    setSceneDraft(null);
  };

  const handleSaveMetaEdit = async () => {
    await onSaveManualEpisodeScript({
      ...selectedEpisode,
      scriptSummary: metaSummary,
      episodeEnding: metaEnding,
      scriptStatus: 'REVISED',
    });
    setEditingMeta(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-base font-bold text-white">مرحله ۴: نگارش و ویرایش فیلم‌نامه قسمت‌ها</h2>
          <p className="text-xs text-slate-400 mt-1">
            هر قسمت به‌صورت مستقل نگارش، بازبینی و تأیید می‌شود. تغییر هر سکانس فقط همان سکانس را اصلاح می‌کند و به
            قسمت‌های دیگر آسیبی نمی‌زند.
          </p>
        </div>
      </div>

      {/* Episode Selector Strip */}
      <div className="flex flex-wrap gap-2">
        {episodes.map((ep) => {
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
              <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                {WORKFLOW_STATUS_LABELS[ep.scriptStatus]} · {formatPersianNumber(ep.scenes?.length || 0)} سکانس
              </div>
            </button>
          );
        })}
      </div>

      {/* Episode Header & Action Bar */}
      <div className="bg-[#0E111A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-bold text-white tabular-nums">
              فیلم‌نامه قسمت {formatPersianNumber(selectedEpisode.episodeNumber)}: {selectedEpisode.title}
            </h3>
            <div className="text-xs text-slate-400 tabular-nums">
              <span>مدت هدف: {formatPersianNumber(selectedEpisode.durationMinutes)} دقیقه</span>
              <span className="mx-2 text-slate-600">·</span>
              <span>برآورد فعلی سکانس‌ها: {formatPersianNumber(totalMinutesApprox)} دقیقه</span>
              <span className="mx-2 text-slate-600">·</span>
              <span>نسخه: {formatPersianNumber(selectedEpisode.scriptVersion || 0)}</span>
              <span className="mx-2 text-slate-600">·</span>
              <span className="text-slate-200 font-medium">
                وضعیت: {WORKFLOW_STATUS_LABELS[selectedEpisode.scriptStatus]}
              </span>
            </div>
          </div>

          {(selectedEpisode.scriptVersions?.length || 0) > 0 && (
            <button
              type="button"
              onClick={() => setShowRevisions((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#12151F] border border-slate-700/80 text-xs text-slate-200 whitespace-nowrap"
            >
              <History className="w-3.5 h-3.5 text-violet-400" />
              <span>نسخه‌های قبلی ({formatPersianNumber(selectedEpisode.scriptVersions?.length || 0)})</span>
            </button>
          )}
        </div>

        {/* Generation / Full Rewrite Instruction */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={rewriteNote}
            onChange={(e) => setRewriteNote(e.target.value)}
            placeholder="توضیح یا دستور اختیاری برای نگارش یا بازنویسی فیلم‌نامه این قسمت..."
            className="flex-1 bg-[#12151F] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => onGenerateScreenplay(selectedEpisode, rewriteNote.trim() || undefined)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap shrink-0"
          >
            {scenes.length > 0 ? (
              <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'generate_screenplay' ? 'animate-spin' : ''}`} />
            ) : (
              <Sparkles className={`w-3.5 h-3.5 ${busyAction === 'generate_screenplay' ? 'animate-spin' : ''}`} />
            )}
            <span>
              {busyAction === 'generate_screenplay'
                ? 'در حال نگارش فیلم‌نامه...'
                : scenes.length > 0
                  ? 'بازنویسی کامل قسمت'
                  : 'تولید فیلم‌نامه این قسمت'}
            </span>
          </button>

          {scenes.length > 0 && (
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => onPolishDialogues(selectedEpisode, undefined, rewriteNote.trim() || undefined)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#12151F] hover:bg-slate-800 border border-slate-700/80 disabled:opacity-50 text-xs text-slate-200 whitespace-nowrap shrink-0"
            >
              <MessageSquareQuote className="w-3.5 h-3.5 text-sky-400" />
              <span>{busyAction === 'polish_dialogues' ? 'در حال اصلاح دیالوگ‌ها...' : 'اصلاح دیالوگ‌های کل قسمت'}</span>
            </button>
          )}
        </div>

        {/* Script Summary, Characters Present, Episode Ending */}
        {scenes.length > 0 && (
          <div className="space-y-4 pt-2">
            {!editingMeta ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-[#12151F] border border-slate-800/80 rounded-lg p-4">
                <div>
                  <div className="text-[11px] text-slate-400 mb-1">خلاصه اجرایی فیلم‌نامه</div>
                  <p className="text-slate-200 leading-relaxed">
                    {selectedEpisode.scriptSummary || selectedEpisode.summary}
                  </p>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 mb-1">شخصیت‌های حاضر در این قسمت</div>
                  <p className="text-slate-200 leading-relaxed">
                    {(selectedEpisode.charactersPresent || []).join(' · ') || 'ثبت نشده'}
                  </p>
                  <div className="text-[11px] text-slate-400 mt-3 mb-1">پایان قسمت</div>
                  <p className="text-slate-200 leading-relaxed">{selectedEpisode.episodeEnding || '—'}</p>
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setEditingMeta(true)}
                    className="inline-flex items-center gap-1 text-xs text-sky-300 hover:text-sky-200"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>ویرایش خلاصه و پایان قسمت</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 bg-[#12151F] border border-slate-700/80 rounded-lg p-4 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">خلاصه فیلم‌نامه</label>
                  <textarea
                    rows={2}
                    value={metaSummary}
                    onChange={(e) => setMetaSummary(e.target.value)}
                    className="w-full bg-[#0E111A] border border-slate-700 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">پایان قسمت</label>
                  <textarea
                    rows={2}
                    value={metaEnding}
                    onChange={(e) => setMetaEnding(e.target.value)}
                    className="w-full bg-[#0E111A] border border-slate-700 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMeta(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200"
                  >
                    انصراف
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveMetaEdit}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold"
                  >
                    ذخیره
                  </button>
                </div>
              </div>
            )}

            {/* Independent Scenes */}
            <div className="space-y-4">
              {scenes.map((sc) => {
                const isEditing = editingSceneId === sc.sceneId && sceneDraft;
                const rewritingThis = busyAction === `rewrite_scene:${sc.sceneId}`;
                const polishingThis = busyAction === `polish_scene:${sc.sceneId}`;

                return (
                  <div
                    key={sc.sceneId}
                    className="bg-[#12151F] border border-slate-800/90 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-white tabular-nums">
                        <span className="text-violet-400">سکانس {formatPersianNumber(sc.sceneNumber)}</span>
                        <span className="text-slate-600">·</span>
                        <span>{sc.title}</span>
                        <span className="text-[11px] font-mono text-slate-500" dir="ltr">
                          ({sc.sceneId})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 tabular-nums">
                        <span>{sc.location}</span>
                        <span className="text-slate-600">·</span>
                        <span>{sc.timeOfDay}</span>
                        <span className="text-slate-600">·</span>
                        <span>{formatPersianNumber(sc.durationSeconds)} ثانیه</span>
                      </div>
                    </div>

                    {!isEditing ? (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div>
                            <div className="text-[11px] text-slate-400 mb-1">شرح تصویری اتفاقات</div>
                            <p className="text-slate-200 leading-relaxed whitespace-pre-line">{sc.visualAction}</p>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-400 mb-1">حرکت شخصیت‌ها</div>
                            <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                              {sc.characterMovements}
                            </p>
                          </div>
                          <div className="md:col-span-2 bg-[#0E111A] border border-slate-800/80 rounded-lg p-3">
                            <div className="text-[11px] text-slate-400 mb-1">دیالوگ‌ها</div>
                            <p className="text-slate-100 leading-relaxed whitespace-pre-line">{sc.dialogue || '—'}</p>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-400 mb-1">حالات و احساسات</div>
                            <p className="text-slate-300 leading-relaxed">{sc.emotions}</p>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-400 mb-1">دستورهای کارگردانی و دوربین</div>
                            <p className="text-slate-300 leading-relaxed">{sc.directingNotes}</p>
                          </div>
                          <div className="md:col-span-2">
                            <div className="text-[11px] text-slate-400 mb-1">فضای صوتی و موسیقی</div>
                            <p className="text-slate-300 leading-relaxed">{sc.soundAtmosphere}</p>
                          </div>
                        </div>

                        {/* Isolated Per-Scene Controls */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-800/70">
                          <input
                            type="text"
                            value={sceneRewritePrompt[sc.sceneId] || ''}
                            onChange={(e) =>
                              setSceneRewritePrompt((p) => ({ ...p, [sc.sceneId]: e.target.value }))
                            }
                            placeholder="دستور اختیاری برای بازنویسی همین سکانس یا اصلاح دیالوگ آن..."
                            className="flex-1 bg-[#0E111A] border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500"
                          />
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSceneId(sc.sceneId);
                                setSceneDraft({ ...sc });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/80 text-xs text-slate-200 whitespace-nowrap"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                              <span>ویرایش دستی</span>
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(busyAction)}
                              onClick={() =>
                                onRewriteScene(
                                  selectedEpisode,
                                  sc.sceneId,
                                  sceneRewritePrompt[sc.sceneId] || 'تنش دراماتیک و توصیف بصری این سکانس را قوی‌تر کن.'
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-amber-500/40 disabled:opacity-50 text-xs text-amber-200 whitespace-nowrap"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${rewritingThis ? 'animate-spin' : ''}`} />
                              <span>{rewritingThis ? 'در حال بازنویسی...' : 'بازنویسی این سکانس'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(busyAction)}
                              onClick={() =>
                                onPolishDialogues(
                                  selectedEpisode,
                                  sc.sceneId,
                                  sceneRewritePrompt[sc.sceneId] || undefined
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700/80 disabled:opacity-50 text-xs text-slate-200 whitespace-nowrap"
                            >
                              <MessageSquareQuote className="w-3.5 h-3.5 text-violet-400" />
                              <span>{polishingThis ? 'در حال اصلاح...' : 'اصلاح دیالوگ'}</span>
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-3 text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <input
                            type="text"
                            value={sceneDraft.title}
                            onChange={(e) => setSceneDraft({ ...sceneDraft, title: e.target.value })}
                            placeholder="عنوان سکانس"
                            className="bg-[#0E111A] border border-slate-700 rounded-lg px-3 py-2 text-white"
                          />
                          <input
                            type="text"
                            value={sceneDraft.location}
                            onChange={(e) => setSceneDraft({ ...sceneDraft, location: e.target.value })}
                            placeholder="مکان"
                            className="bg-[#0E111A] border border-slate-700 rounded-lg px-3 py-2 text-white"
                          />
                          <input
                            type="text"
                            value={sceneDraft.timeOfDay}
                            onChange={(e) => setSceneDraft({ ...sceneDraft, timeOfDay: e.target.value })}
                            placeholder="زمان"
                            className="bg-[#0E111A] border border-slate-700 rounded-lg px-3 py-2 text-white"
                          />
                        </div>
                        <textarea
                          rows={3}
                          value={sceneDraft.visualAction}
                          onChange={(e) => setSceneDraft({ ...sceneDraft, visualAction: e.target.value })}
                          placeholder="شرح تصویری اتفاقات"
                          className="w-full bg-[#0E111A] border border-slate-700 rounded-lg p-2.5 text-white"
                        />
                        <textarea
                          rows={2}
                          value={sceneDraft.characterMovements}
                          onChange={(e) => setSceneDraft({ ...sceneDraft, characterMovements: e.target.value })}
                          placeholder="حرکت شخصیت‌ها"
                          className="w-full bg-[#0E111A] border border-slate-700 rounded-lg p-2.5 text-white"
                        />
                        <textarea
                          rows={3}
                          value={sceneDraft.dialogue}
                          onChange={(e) => setSceneDraft({ ...sceneDraft, dialogue: e.target.value })}
                          placeholder="دیالوگ‌ها"
                          className="w-full bg-[#0E111A] border border-slate-700 rounded-lg p-2.5 text-white"
                        />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={sceneDraft.emotions}
                            onChange={(e) => setSceneDraft({ ...sceneDraft, emotions: e.target.value })}
                            placeholder="حالات و احساسات"
                            className="bg-[#0E111A] border border-slate-700 rounded-lg px-3 py-2 text-white"
                          />
                          <input
                            type="text"
                            value={sceneDraft.directingNotes}
                            onChange={(e) => setSceneDraft({ ...sceneDraft, directingNotes: e.target.value })}
                            placeholder="دستورهای کارگردانی"
                            className="bg-[#0E111A] border border-slate-700 rounded-lg px-3 py-2 text-white"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <input
                            type="text"
                            value={sceneDraft.soundAtmosphere}
                            onChange={(e) => setSceneDraft({ ...sceneDraft, soundAtmosphere: e.target.value })}
                            placeholder="فضای صوتی"
                            className="md:col-span-2 bg-[#0E111A] border border-slate-700 rounded-lg px-3 py-2 text-white"
                          />
                          <input
                            type="number"
                            min={5}
                            max={3600}
                            value={sceneDraft.durationSeconds}
                            onChange={(e) =>
                              setSceneDraft({ ...sceneDraft, durationSeconds: Number(e.target.value) || 30 })
                            }
                            className="bg-[#0E111A] border border-slate-700 rounded-lg px-3 py-2 text-white tabular-nums"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSceneId(null);
                              setSceneDraft(null);
                            }}
                            className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-200"
                          >
                            انصراف
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveSceneEdit}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>ذخیره این سکانس</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Approve Episode Screenplay */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
              <div className="text-xs text-slate-400">
                تأیید فیلم‌نامه این قسمت، تولید بسته پرامپت اجرایی را برای همین قسمت فعال می‌کند.
              </div>
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => onApproveEpisodeScript(selectedEpisode)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>تأیید فیلم‌نامه قسمت {formatPersianNumber(selectedEpisode.episodeNumber)}</span>
              </button>
            </div>
          </div>
        )}

        {/* Revisions Drawer */}
        {showRevisions && (selectedEpisode.scriptVersions?.length || 0) > 0 && (
          <div className="border-t border-slate-800/80 pt-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-200">تاریخچه نسخه‌های فیلم‌نامه این قسمت</h4>
            {selectedEpisode.scriptVersions?.map((rev) => (
              <div
                key={rev.version}
                className="bg-[#12151F] border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-slate-300 tabular-nums"
              >
                نسخه {formatPersianNumber(rev.version)} · {formatPersianNumber(rev.sceneCount)} سکانس · {rev.note}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
