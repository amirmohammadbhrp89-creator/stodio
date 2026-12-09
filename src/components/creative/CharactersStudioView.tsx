import React, { useState } from 'react';
import { Edit3, ImagePlus, Plus, ShieldCheck, Trash2, Upload, Users, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { uploadLocalWorkspaceMedia } from '../../services/apiClient';
import { createCharacter, deleteCharacter, updateCharacter } from '../../services/firestoreService';
import { Character } from '../../types/studio';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { NoActiveProjectNotice } from './NoActiveProjectNotice';

export function CharactersStudioView({ onCreateProject }: { onCreateProject: () => void }) {
  const { user } = useAuth();
  const { activeProject, characters } = useStudio();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Character | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Character | null>(null);

  const [name, setName] = useState('');
  const [role, setRole] = useState('شخصیت اصلی');
  const [ageRange, setAgeRange] = useState('');
  const [description, setDescription] = useState('');
  const [personality, setPersonality] = useState('');
  const [appearanceDescription, setAppearanceDescription] = useState('');
  const [clothing, setClothing] = useState('');
  const [voiceDescription, setVoiceDescription] = useState('');
  const [voicePreset, setVoicePreset] = useState('Kore');
  const [consistencyAnchorPrompt, setConsistencyAnchorPrompt] = useState('');
  const [referenceImageUrls, setReferenceImageUrls] = useState<string[]>([]);
  const [newRefUrl, setNewRefUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [uploadingRef, setUploadingRef] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!activeProject) {
    return <NoActiveProjectNotice onCreateProject={onCreateProject} />;
  }

  const openCreate = () => {
    setEditing(null);
    setName('');
    setRole('شخصیت اصلی');
    setAgeRange('');
    setDescription('');
    setPersonality('');
    setAppearanceDescription('');
    setClothing('');
    setVoiceDescription('');
    setVoicePreset('Kore');
    setConsistencyAnchorPrompt('');
    setReferenceImageUrls([]);
    setNewRefUrl('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (c: Character) => {
    setEditing(c);
    setName(c.name);
    setRole(c.role);
    setAgeRange(c.ageRange || '');
    setDescription(c.description);
    setPersonality(c.personality);
    setAppearanceDescription(c.appearanceDescription);
    setClothing(c.clothing);
    setVoiceDescription(c.voiceDescription);
    setVoicePreset(c.voicePreset || 'Kore');
    setConsistencyAnchorPrompt(c.consistencyAnchorPrompt);
    setReferenceImageUrls(c.referenceImageUrls || []);
    setNewRefUrl('');
    setError(null);
    setModalOpen(true);
  };

  const buildConsistencyAnchor = () => {
    const parts = [
      name && `Character: ${name}`,
      ageRange && `Age: ${ageRange}`,
      appearanceDescription,
      clothing && `Outfit: ${clothing}`,
      `Visual Style: ${activeProject.visualStyle}`,
    ].filter(Boolean);
    setConsistencyAnchorPrompt(parts.join(', '));
  };

  const handleAddRefUrl = () => {
    if (!newRefUrl.trim()) return;
    if (referenceImageUrls.length >= 10) {
      setError('حداکثر ۱۰ تصویر مرجع برای هر شخصیت مجاز است.');
      return;
    }
    setReferenceImageUrls((prev) => [...prev, newRefUrl.trim()]);
    setNewRefUrl('');
  };

  const handleUploadReference = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingRef(true);
    setError(null);
    try {
      const uploaded = await uploadLocalWorkspaceMedia(file);
      setReferenceImageUrls((prev) => [...prev.slice(0, 9), uploaded.url]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'آپلود تصویر مرجع ناموفق بود.');
    } finally {
      setUploadingRef(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) {
      setError('نام شخصیت الزامی است.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const anchor =
        consistencyAnchorPrompt.trim() ||
        [name, appearanceDescription, clothing].filter(Boolean).join(', ');
      if (editing) {
        await updateCharacter(activeProject.id, editing.id, {
          name,
          role,
          ageRange,
          description,
          personality,
          appearanceDescription,
          clothing,
          voiceDescription,
          voicePreset,
          consistencyAnchorPrompt: anchor,
          referenceImageUrls,
        });
      } else {
        await createCharacter(user.uid, activeProject.id, {
          name,
          role,
          ageRange,
          description,
          personality,
          appearanceDescription,
          clothing,
          voiceDescription,
          voicePreset,
          consistencyAnchorPrompt: anchor,
          referenceImageUrls,
        });
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره شخصیت با خطا مواجه شد.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">استودیو شخصیت و انسجام بصری</h1>
          <p className="text-xs text-slate-400 mt-1">
            تعریف پروفایل‌های تکرارپذیر، تصاویر مرجع و توصیف ثابت برای حفظ شباهت چهره در تمام صحنه‌ها
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>شخصیت جدید</span>
        </button>
      </div>

      {/* Consistency Notice */}
      <div className="p-4 rounded-xl bg-[#12151F] border border-slate-800/80 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-300 leading-relaxed">
          توصیف متنی به‌تنهایی شباهت صددرصدی چهره را در مدل‌های تولید تصویر تضمین نمی‌کند. برای بهترین انسجام، حتماً حداقل یک تصویر مرجع (Reference Image) به پروفایل شخصیت پیوست کنید تا در گردش‌کارهای تولید تصویر و ویدیو به سرویس‌دهنده ارسال شود.
        </p>
      </div>

      {characters.length === 0 ? (
        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-12 text-center space-y-4">
          <Users className="w-10 h-10 text-slate-500 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">هنوز شخصیتی برای این پروژه ثبت نشده است</h3>
            <p className="text-xs text-slate-400">
              می‌توانید شخصیت را دستی بسازید یا از بخش «داستان و فیلم‌نامه» پیشنهاد هوش مصنوعی بگیرید.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" />
            <span>ساخت اولین شخصیت</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {characters.map((ch) => (
            <article key={ch.id} className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {ch.referenceImageUrls?.[0] ? (
                      <img
                        src={ch.referenceImageUrls[0]}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-slate-800 flex items-center justify-center text-sm font-bold text-violet-300 shrink-0">
                        {ch.name.slice(0, 1)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-white truncate">{ch.name}</h3>
                      <div className="text-xs text-violet-300">
                        {ch.role}
                        {ch.ageRange ? ` · ${ch.ageRange}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(ch)}
                      className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                      title="ویرایش"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ch)}
                      className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-800"
                      title="حذف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">{ch.description || '—'}</p>

                <div className="space-y-1.5 text-[11px] text-slate-400 pt-2 border-t border-slate-800/70">
                  <div>
                    <span className="text-slate-500">ظاهر:</span> {ch.appearanceDescription || 'ثبت‌نشده'}
                  </div>
                  <div>
                    <span className="text-slate-500">پوشش:</span> {ch.clothing || 'ثبت‌نشده'}
                  </div>
                  <div>
                    <span className="text-slate-500">صدا:</span> {ch.voiceDescription || ch.voicePreset || 'Kore'}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/70 space-y-1.5">
                <div className="text-[11px] text-slate-500 flex items-center justify-between">
                  <span>پرامپت مرجع انسجام</span>
                  <span>{ch.referenceImageUrls?.length || 0} تصویر مرجع</span>
                </div>
                <p className="text-[11px] font-mono-tabular text-slate-300 bg-[#0B0D13] p-2 rounded-lg line-clamp-2" dir="ltr">
                  {ch.consistencyAnchorPrompt || '—'}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Character Editor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#12151F] border border-slate-800 rounded-xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                {editing ? `ویرایش شخصیت: ${editing.name}` : 'ایجاد شخصیت جدید'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200">{error}</div>
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">نام شخصیت *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">نقش در داستان</label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">بازه سنی</label>
                  <input
                    type="text"
                    value={ageRange}
                    onChange={(e) => setAgeRange(e.target.value)}
                    placeholder="مثال: ۱۲ تا ۱۴ سال"
                    className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">معرفی و پیشینه</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">ویژگی‌های شخصیتی</label>
                  <textarea
                    rows={2}
                    value={personality}
                    onChange={(e) => setPersonality(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">توصیف دقیق ظاهر (چهره، مو، قد)</label>
                  <textarea
                    rows={2}
                    value={appearanceDescription}
                    onChange={(e) => setAppearanceDescription(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">پوشش و اکسسوری ثابت</label>
                  <textarea
                    rows={2}
                    value={clothing}
                    onChange={(e) => setClothing(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">توصیف صدا و لحن</label>
                  <input
                    type="text"
                    value={voiceDescription}
                    onChange={(e) => setVoiceDescription(e.target.value)}
                    placeholder="گرم، آرام و کنجکاو"
                    className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">پروفایل پیش‌فرض صدای TTS</label>
                  <select
                    value={voicePreset}
                    onChange={(e) => setVoicePreset(e.target.value)}
                    className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="Kore">Kore</option>
                    <option value="Puck">Puck</option>
                    <option value="Charon">Charon</option>
                    <option value="Fenrir">Fenrir</option>
                    <option value="Zephyr">Zephyr</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-slate-300">پرامپت ثابت انسجام شخصیت (Consistency Anchor)</label>
                  <button
                    type="button"
                    onClick={buildConsistencyAnchor}
                    className="text-[11px] text-violet-300 hover:text-violet-200"
                  >
                    ساخت خودکار از پروفایل
                  </button>
                </div>
                <textarea
                  rows={2}
                  dir="ltr"
                  value={consistencyAnchorPrompt}
                  onChange={(e) => setConsistencyAnchorPrompt(e.target.value)}
                  placeholder="Detailed consistent character anchor prompt..."
                  className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs font-mono-tabular text-white"
                />
              </div>

              {/* Reference Images */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="block text-xs text-slate-300">تصاویر مرجع شخصیت (حداکثر ۱۰ تصویر)</label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="url"
                    dir="ltr"
                    value={newRefUrl}
                    onChange={(e) => setNewRefUrl(e.target.value)}
                    placeholder="https://example.com/character-sheet.png"
                    className="flex-1 min-w-[200px] bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddRefUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>افزودن لینک</span>
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingRef ? 'در حال آپلود...' : 'آپلود تصویر'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleUploadReference} />
                  </label>
                </div>

                {referenceImageUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {referenceImageUrls.map((url, idx) => (
                      <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-700">
                        <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setReferenceImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-300 bg-slate-800 rounded-lg"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg disabled:opacity-60"
                >
                  {saving ? 'در حال ذخیره...' : 'ذخیره شخصیت'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف شخصیت"
        description={`آیا از حذف شخصیت «${deleteTarget?.name || ''}» مطمئن هستید؟`}
        confirmLabel="حذف"
        danger
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteCharacter(activeProject.id, deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
