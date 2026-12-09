import React, { useMemo, useState } from 'react';
import { Download, ExternalLink, Library, Link2, Search, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatBytesPersian, formatPersianDateTime, formatPersianNumber } from '../../lib/persian';
import { uploadLocalWorkspaceMedia } from '../../services/apiClient';
import { createMediaAsset, deleteMediaAsset } from '../../services/firestoreService';
import { ASSET_TYPE_LABELS, AssetType, MediaAsset } from '../../types/studio';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { NoActiveProjectNotice } from '../creative/NoActiveProjectNotice';

export function MediaLibraryView({ onCreateProject }: { onCreateProject: () => void }) {
  const { user } = useAuth();
  const { activeProject, assets, scenes, storageProviders } = useStudio();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | AssetType>('all');
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newType, setNewType] = useState<AssetType>('image');
  const [newSceneId, setNewSceneId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);

  if (!activeProject) {
    return <NoActiveProjectNotice onCreateProject={onCreateProject} />;
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (typeFilter !== 'all' && a.assetType !== typeFilter) return false;
      if (q && !`${a.title} ${a.provider} ${a.prompt || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assets, typeFilter, search]);

  const handleRegisterUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTitle.trim() || !newUrl.trim()) {
      setError('عنوان و نشانی فایل الزامی است.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await createMediaAsset(user.uid, activeProject.id, {
        assetType: newType,
        title: newTitle,
        provider: 'external_reference',
        storageAdapter: 'external_url',
        url: newUrl,
        sceneId: newSceneId || undefined,
      });
      setNewTitle('');
      setNewUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت نشانی رسانه ناموفق بود.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadLocalWorkspaceMedia(file);
      const inferredType: AssetType = file.type.startsWith('video/')
        ? 'video'
        : file.type.startsWith('audio/')
        ? 'audio'
        : 'image';
      await createMediaAsset(user.uid, activeProject.id, {
        assetType: inferredType,
        title: file.name,
        provider: 'local_upload',
        storageAdapter: uploaded.storageAdapter,
        url: uploaded.url,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        sceneId: newSceneId || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'آپلود فایل ناموفق بود.');
    } finally {
      setBusy(false);
    }
  };

  const driveReady = storageProviders.find((s) => s.id === 'google_drive')?.configured;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">کتابخانه مرکزی رسانه</h1>
          <p className="text-xs text-slate-400 mt-1">
            مدیریت متمرکز تصاویر، ویدیوها، فایل‌های صوتی و اسناد خروجی پروژه ({formatPersianNumber(assets.length)} مورد)
          </p>
        </div>
        <div className="text-[11px] text-slate-400">
          ذخیره‌سازی گوگل درایو: {driveReady ? 'پیکربندی‌شده' : 'آماده اتصال در تنظیمات OAuth (فاز ۶)'}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200">{error}</div>
      )}

      {/* Upload / Register Asset Panel */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-white">افزودن دارایی به کتابخانه</h2>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{busy ? 'در حال پردازش...' : 'آپلود فایل از سیستم (حداکثر ۵MB)'}</span>
            <input type="file" accept="image/*,audio/*,video/*" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>

        <form onSubmit={handleRegisterUrl} className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-800/70">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="عنوان فایل یا مرجع..."
            className="sm:col-span-3 bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
          />
          <input
            type="url"
            dir="ltr"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="https://... (لینک مستقیم یا Google Drive)"
            className="sm:col-span-4 bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
          />
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as AssetType)}
            className="sm:col-span-2 bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
          >
            {(Object.keys(ASSET_TYPE_LABELS) as AssetType[]).map((k) => (
              <option key={k} value={k}>
                {ASSET_TYPE_LABELS[k]}
              </option>
            ))}
          </select>
          <select
            value={newSceneId}
            onChange={(e) => setNewSceneId(e.target.value)}
            className="sm:col-span-2 bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
          >
            <option value="">بدون صحنه</option>
            {scenes.map((s) => (
              <option key={s.id} value={s.id}>
                صحنه {s.sceneNumber}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy}
            className="sm:col-span-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>ثبت</span>
          </button>
        </form>
      </section>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در نام فایل یا سرویس‌دهنده..."
            className="w-full bg-[#12151F] border border-slate-800 rounded-lg pr-9 pl-3 py-2 text-xs text-white"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | AssetType)}
          className="bg-[#12151F] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
        >
          <option value="all">همه فرمت‌ها</option>
          {(Object.keys(ASSET_TYPE_LABELS) as AssetType[]).map((k) => (
            <option key={k} value={k}>
              {ASSET_TYPE_LABELS[k]}
            </option>
          ))}
        </select>
      </div>

      {/* Assets Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-12 text-center space-y-3">
          <Library className="w-10 h-10 text-slate-500 mx-auto" />
          <p className="text-xs text-slate-400">هنوز دارایی رسانه‌ای متناسب با این فیلتر ثبت نشده است.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((asset) => (
            <article key={asset.id} className="bg-[#12151F] border border-slate-800/80 rounded-xl overflow-hidden flex flex-col justify-between">
              <div className="bg-[#0B0D13] border-b border-slate-800/80">
                {(asset.assetType === 'image' || asset.assetType === 'storyboard') && (
                  <img
                    src={asset.url}
                    alt={asset.title}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[16/9] object-cover"
                  />
                )}
                {asset.assetType === 'audio' && (
                  <div className="p-4">
                    <audio controls src={asset.url} className="w-full" />
                  </div>
                )}
                {asset.assetType === 'video' && (
                  <video controls src={asset.url} className="w-full aspect-[16/9] bg-black" />
                )}
              </div>

              <div className="p-4 space-y-3">
                <div className="space-y-1">
                  <div className="text-[11px] text-slate-400">
                    {ASSET_TYPE_LABELS[asset.assetType]} · {asset.storageAdapter} · {formatBytesPersian(asset.sizeBytes)}
                  </div>
                  <h3 className="text-sm font-bold text-white truncate">{asset.title}</h3>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {formatPersianDateTime(asset.createdAt)}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/70">
                  <div className="flex items-center gap-2">
                    <a
                      href={asset.url}
                      download={asset.title}
                      className="inline-flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>دانلود</span>
                    </a>
                    <a
                      href={asset.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(asset)}
                    className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg"
                    title="حذف دارایی"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف دارایی رسانه"
        description={`آیا از حذف «${deleteTarget?.title || ''}» از کتابخانه پروژه مطمئن هستید؟`}
        confirmLabel="حذف"
        danger
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteMediaAsset(activeProject.id, deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
