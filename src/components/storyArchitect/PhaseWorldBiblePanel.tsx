import React, { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, Plus, Save, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { formatPersianNumber } from '../../lib/persian';
import { generateStableId } from '../../lib/persian';
import { StoryWorldBible } from '../../types/storyArchitect';

interface PhaseWorldBiblePanelProps {
  ideaApproved: boolean;
  worldBible: StoryWorldBible;
  busyAction: string | null;
  onBuildBibleWithAi: () => Promise<void>;
  onAuditBibleWithAi: () => Promise<void>;
  onSaveBible: (bible: StoryWorldBible) => Promise<void>;
  onGoToIdea: () => void;
}

type BibleTab = 'characters' | 'locations' | 'rules' | 'timeline' | 'audit';

export function PhaseWorldBiblePanel({
  ideaApproved,
  worldBible,
  busyAction,
  onBuildBibleWithAi,
  onAuditBibleWithAi,
  onSaveBible,
  onGoToIdea,
}: PhaseWorldBiblePanelProps) {
  const [tab, setTab] = useState<BibleTab>('characters');
  const [draft, setDraft] = useState<StoryWorldBible>(worldBible);
  const [newRule, setNewRule] = useState('');
  const [newMajorEvent, setNewMajorEvent] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(worldBible);
  }, [worldBible]);

  if (!ideaApproved) {
    return (
      <div className="py-10 text-center space-y-3">
        <p className="text-sm text-slate-300 font-semibold">ابتدا ایده داستان را در مرحله ۲ تأیید کنید.</p>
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

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveBible({ ...draft, updatedAtIso: new Date().toISOString() });
    } finally {
      setSaving(false);
    }
  };

  const addCharacter = () => {
    setDraft((p) => ({
      ...p,
      characters: [
        ...p.characters,
        {
          id: generateStableId('bchar'),
          name: 'شخصیت جدید',
          role: 'نقش اصلی / مکمل',
          appearance: '',
          clothing: '',
          behaviorTraits: '',
          relationships: '',
          backstory: '',
          arcAcrossEpisodes: '',
        },
      ],
    }));
  };

  const addLocation = () => {
    setDraft((p) => ({
      ...p,
      locations: [
        ...p.locations,
        {
          id: generateStableId('bloc'),
          name: 'مکان جدید',
          description: '',
          visualSignature: '',
          narrativeRole: '',
        },
      ],
    }));
  };

  const addTimelineEvent = () => {
    setDraft((p) => ({
      ...p,
      timelineEvents: [
        ...p.timelineEvents,
        {
          id: generateStableId('btl'),
          orderLabel: `رویداد ${p.timelineEvents.length + 1}`,
          episodeRef: 'قسمت ۱',
          eventTitle: '',
          impact: '',
        },
      ],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-violet-400" />
            <span>مرحله ۵: انجیل شخصیت و دنیای داستان (Character & World Bible)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            مرجع دائمی و مرکزی پروژه که در تمام مراحل قسمت‌بندی، فیلم‌نامه‌نویسی و ساخت پرامپت برای حفظ ثبات استفاده
            می‌شود.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={onBuildBibleWithAi}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Sparkles className={`w-3.5 h-3.5 ${busyAction === 'build_bible' ? 'animate-spin' : ''}`} />
            <span>{busyAction === 'build_bible' ? 'در حال استخراج...' : 'تولید / غنی‌سازی با Gemini'}</span>
          </button>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={async () => {
              setTab('audit');
              await onAuditBibleWithAi();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-amber-500/40 disabled:opacity-50 text-amber-200 text-xs font-semibold whitespace-nowrap"
          >
            <ShieldCheck className={`w-3.5 h-3.5 ${busyAction === 'audit_bible' ? 'animate-spin' : ''}`} />
            <span>{busyAction === 'audit_bible' ? 'در حال بررسی تناقض‌ها...' : 'بررسی تناقض‌های داستانی'}</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'در حال ذخیره...' : 'ذخیره انجیل داستان'}</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0E111A] rounded-lg border border-slate-800/80">
        {(
          [
            { id: 'characters', label: `شخصیت‌ها (${formatPersianNumber(draft.characters.length)})` },
            { id: 'locations', label: `مکان‌ها (${formatPersianNumber(draft.locations.length)})` },
            { id: 'rules', label: `قوانین دنیا و رویدادها (${formatPersianNumber(draft.worldRules.length)})` },
            { id: 'timeline', label: `خط زمانی (${formatPersianNumber(draft.timelineEvents.length)})` },
            { id: 'audit', label: `گزارش تناقض‌ها (${formatPersianNumber(draft.consistencyWarnings.length)})` },
          ] as Array<{ id: BibleTab; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
              tab === t.id ? 'bg-violet-600/25 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Characters Tab */}
      {tab === 'characters' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addCharacter}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700 text-xs text-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن شخصیت</span>
            </button>
          </div>
          {draft.characters.length === 0 ? (
            <div className="bg-[#0E111A] border border-slate-800/80 rounded-xl p-6 text-center text-xs text-slate-400">
              شخصیتی ثبت نشده است. روی «تولید / غنی‌سازی با Gemini» یا «افزودن شخصیت» کلیک کنید.
            </div>
          ) : (
            draft.characters.map((ch, idx) => (
              <div key={ch.id} className="bg-[#0E111A] border border-slate-800/90 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                    <input
                      type="text"
                      value={ch.name}
                      onChange={(e) => {
                        const list = [...draft.characters];
                        list[idx] = { ...ch, name: e.target.value };
                        setDraft({ ...draft, characters: list });
                      }}
                      placeholder="نام شخصیت"
                      className="bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-white font-semibold"
                    />
                    <input
                      type="text"
                      value={ch.role}
                      onChange={(e) => {
                        const list = [...draft.characters];
                        list[idx] = { ...ch, role: e.target.value };
                        setDraft({ ...draft, characters: list });
                      }}
                      placeholder="نقش در داستان"
                      className="bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-slate-200"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, characters: draft.characters.filter((c) => c.id !== ch.id) })
                    }
                    className="p-2 text-slate-400 hover:text-red-300"
                    aria-label="حذف شخصیت"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">ظاهر و مشخصات چهره</label>
                    <textarea
                      rows={2}
                      value={ch.appearance}
                      onChange={(e) => {
                        const list = [...draft.characters];
                        list[idx] = { ...ch, appearance: e.target.value };
                        setDraft({ ...draft, characters: list });
                      }}
                      className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">پوشش و جزئیات لباس ثابت</label>
                    <textarea
                      rows={2}
                      value={ch.clothing}
                      onChange={(e) => {
                        const list = [...draft.characters];
                        list[idx] = { ...ch, clothing: e.target.value };
                        setDraft({ ...draft, characters: list });
                      }}
                      className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">ویژگی‌های رفتاری و اخلاقی</label>
                    <textarea
                      rows={2}
                      value={ch.behaviorTraits}
                      onChange={(e) => {
                        const list = [...draft.characters];
                        list[idx] = { ...ch, behaviorTraits: e.target.value };
                        setDraft({ ...draft, characters: list });
                      }}
                      className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">روابط با دیگر شخصیت‌ها</label>
                    <textarea
                      rows={2}
                      value={ch.relationships}
                      onChange={(e) => {
                        const list = [...draft.characters];
                        list[idx] = { ...ch, relationships: e.target.value };
                        setDraft({ ...draft, characters: list });
                      }}
                      className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">گذشته (Backstory)</label>
                    <textarea
                      rows={2}
                      value={ch.backstory}
                      onChange={(e) => {
                        const list = [...draft.characters];
                        list[idx] = { ...ch, backstory: e.target.value };
                        setDraft({ ...draft, characters: list });
                      }}
                      className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">تغییرات شخصیت در طول قسمت‌ها</label>
                    <textarea
                      rows={2}
                      value={ch.arcAcrossEpisodes}
                      onChange={(e) => {
                        const list = [...draft.characters];
                        list[idx] = { ...ch, arcAcrossEpisodes: e.target.value };
                        setDraft({ ...draft, characters: list });
                      }}
                      className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-slate-200"
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Locations Tab */}
      {tab === 'locations' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addLocation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700 text-xs text-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن مکان</span>
            </button>
          </div>
          {draft.locations.length === 0 ? (
            <div className="bg-[#0E111A] border border-slate-800/80 rounded-xl p-6 text-center text-xs text-slate-400">
              مکانی ثبت نشده است.
            </div>
          ) : (
            draft.locations.map((loc, idx) => (
              <div key={loc.id} className="bg-[#0E111A] border border-slate-800/90 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={loc.name}
                    onChange={(e) => {
                      const list = [...draft.locations];
                      list[idx] = { ...loc, name: e.target.value };
                      setDraft({ ...draft, locations: list });
                    }}
                    className="flex-1 bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-white font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, locations: draft.locations.filter((l) => l.id !== loc.id) })
                    }
                    className="p-2 text-slate-400 hover:text-red-300"
                    aria-label="حذف مکان"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">توصیف فضا</label>
                    <textarea
                      rows={2}
                      value={loc.description}
                      onChange={(e) => {
                        const list = [...draft.locations];
                        list[idx] = { ...loc, description: e.target.value };
                        setDraft({ ...draft, locations: list });
                      }}
                      className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">امضای بصری ثابت</label>
                    <textarea
                      rows={2}
                      value={loc.visualSignature}
                      onChange={(e) => {
                        const list = [...draft.locations];
                        list[idx] = { ...loc, visualSignature: e.target.value };
                        setDraft({ ...draft, locations: list });
                      }}
                      className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">نقش داستانی</label>
                    <textarea
                      rows={2}
                      value={loc.narrativeRole}
                      onChange={(e) => {
                        const list = [...draft.locations];
                        list[idx] = { ...loc, narrativeRole: e.target.value };
                        setDraft({ ...draft, locations: list });
                      }}
                      className="w-full bg-[#12151F] border border-slate-700 rounded-lg p-2.5 text-slate-200"
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* World Rules & Major Events Tab */}
      {tab === 'rules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="bg-[#0E111A] border border-slate-800/90 rounded-xl p-4 space-y-3">
            <h3 className="font-bold text-white">قوانین ثابت دنیای داستان</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newRule}
                onChange={(e) => setNewRule(e.target.value)}
                placeholder="افزودن قانون جدید دنیا..."
                className="flex-1 bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newRule.trim()) return;
                  setDraft({ ...draft, worldRules: [...draft.worldRules, newRule.trim()] });
                  setNewRule('');
                }}
                className="px-3 py-2 rounded-lg bg-violet-600 text-white font-semibold"
              >
                افزودن
              </button>
            </div>
            <ul className="space-y-2">
              {draft.worldRules.map((rule, idx) => (
                <li key={idx} className="flex items-start justify-between gap-2 border-b border-slate-800/70 pb-2">
                  <span className="text-slate-200 leading-relaxed">{rule}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, worldRules: draft.worldRules.filter((_, i) => i !== idx) })
                    }
                    className="text-slate-500 hover:text-red-300 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#0E111A] border border-slate-800/90 rounded-xl p-4 space-y-3">
            <h3 className="font-bold text-white">اتفاقات مهم و نقاط عطف کلیدی</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newMajorEvent}
                onChange={(e) => setNewMajorEvent(e.target.value)}
                placeholder="افزودن اتفاق کلیدی..."
                className="flex-1 bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newMajorEvent.trim()) return;
                  setDraft({ ...draft, majorEvents: [...draft.majorEvents, newMajorEvent.trim()] });
                  setNewMajorEvent('');
                }}
                className="px-3 py-2 rounded-lg bg-violet-600 text-white font-semibold"
              >
                افزودن
              </button>
            </div>
            <ul className="space-y-2">
              {draft.majorEvents.map((ev, idx) => (
                <li key={idx} className="flex items-start justify-between gap-2 border-b border-slate-800/70 pb-2">
                  <span className="text-slate-200 leading-relaxed">{ev}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, majorEvents: draft.majorEvents.filter((_, i) => i !== idx) })
                    }
                    className="text-slate-500 hover:text-red-300 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Timeline Tab */}
      {tab === 'timeline' && (
        <div className="space-y-4 text-xs">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addTimelineEvent}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E111A] hover:bg-slate-800 border border-slate-700 text-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن رویداد زمانی</span>
            </button>
          </div>
          {draft.timelineEvents.map((ev, idx) => (
            <div key={ev.id} className="bg-[#0E111A] border border-slate-800/90 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                value={ev.orderLabel}
                onChange={(e) => {
                  const list = [...draft.timelineEvents];
                  list[idx] = { ...ev, orderLabel: e.target.value };
                  setDraft({ ...draft, timelineEvents: list });
                }}
                placeholder="زمان / ترتیب"
                className="bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-slate-200"
              />
              <input
                type="text"
                value={ev.episodeRef}
                onChange={(e) => {
                  const list = [...draft.timelineEvents];
                  list[idx] = { ...ev, episodeRef: e.target.value };
                  setDraft({ ...draft, timelineEvents: list });
                }}
                placeholder="مرجع قسمت"
                className="bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-slate-200"
              />
              <input
                type="text"
                value={ev.eventTitle}
                onChange={(e) => {
                  const list = [...draft.timelineEvents];
                  list[idx] = { ...ev, eventTitle: e.target.value };
                  setDraft({ ...draft, timelineEvents: list });
                }}
                placeholder="عنوان رویداد"
                className="bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-white font-semibold"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ev.impact}
                  onChange={(e) => {
                    const list = [...draft.timelineEvents];
                    list[idx] = { ...ev, impact: e.target.value };
                    setDraft({ ...draft, timelineEvents: list });
                  }}
                  placeholder="پیامد داستانی"
                  className="flex-1 bg-[#12151F] border border-slate-700 rounded-lg px-3 py-2 text-slate-200"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft({ ...draft, timelineEvents: draft.timelineEvents.filter((t) => t.id !== ev.id) })
                  }
                  className="p-2 text-slate-400 hover:text-red-300"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Consistency Audit Tab */}
      {tab === 'audit' && (
        <div className="space-y-4">
          {draft.lastAuditSummary && (
            <div className="bg-[#0E111A] border border-slate-800 rounded-xl p-4 text-xs text-slate-200 leading-relaxed">
              <div className="font-bold text-white mb-1">خلاصه بررسی پیوستگی و تناقض‌های داستانی</div>
              {draft.lastAuditSummary}
            </div>
          )}

          {draft.consistencyWarnings.length === 0 ? (
            <div className="bg-[#0E111A] border border-slate-800/80 rounded-xl p-6 text-center text-xs text-slate-400">
              تناقض ثبت‌شده‌ای وجود ندارد. برای بررسی دقیق شخصیت‌ها، مکان‌ها، خط زمانی و فیلم‌نامه‌ها روی «بررسی تناقض‌های
              داستانی» کلیک کنید.
            </div>
          ) : (
            <div className="space-y-3">
              {draft.consistencyWarnings.map((w) => (
                <div
                  key={w.id}
                  className="bg-[#0E111A] border border-amber-500/30 rounded-xl p-4 space-y-1.5 text-xs"
                >
                  <div className="flex items-center gap-2 font-bold text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{w.category}</span>
                    <span className="text-slate-500">·</span>
                    <span>
                      شدت: {w.severity === 'high' ? 'زیاد' : w.severity === 'medium' ? 'متوسط' : 'کم'}
                    </span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{w.description}</p>
                  <p className="text-slate-400 leading-relaxed">پیشنهاد اصلاح: {w.recommendation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
