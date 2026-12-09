import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Copy, FolderOpen, History, Search, Trash2 } from 'lucide-react';
import { formatPersianDateTime, formatPersianNumber } from '../../lib/persian';
import {
  BUILT_IN_PRESETS,
  CONTENT_TYPE_OPTIONS,
  getContentTypeLabel,
  getGenerationMethodLabel,
  getTargetAiLabel,
  PromptContentType,
  PromptPreset,
  PromptRecord,
} from '../../types/promptEngineer';
import { Episode } from '../../types/studio';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface PromptPresetsAndHistoryProps {
  savedPrompts: PromptRecord[];
  customPresets: PromptPreset[];
  activeProjectId: string | null;
  episodes: Episode[];
  onApplyPreset: (preset: PromptPreset) => void;
  onDeleteCustomPreset: (presetId: string) => Promise<void>;
  onLoadPromptRecord: (record: PromptRecord) => void;
  onDeletePromptRecord: (promptId: string) => Promise<void>;
}

export function PromptPresetsAndHistory({
  savedPrompts,
  customPresets,
  activeProjectId,
  episodes,
  onApplyPreset,
  onDeleteCustomPreset,
  onLoadPromptRecord,
  onDeletePromptRecord,
}: PromptPresetsAndHistoryProps) {
  const [activeTab, setActiveTab] = useState<'presets' | 'history'>('presets');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [onlyActiveProject, setOnlyActiveProject] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'prompt' | 'preset'; id: string; title: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const allPresets = useMemo(() => [...customPresets, ...BUILT_IN_PRESETS], [customPresets]);
  const episodeMap = useMemo(() => new Map(episodes.map((ep) => [ep.id, ep])), [episodes]);

  const filteredPrompts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedPrompts.filter((item) => {
      if (filterType !== 'all' && item.contentType !== (filterType as PromptContentType)) return false;
      if (onlyActiveProject && activeProjectId && item.projectId !== activeProjectId) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.generatedPrompt.toLowerCase().includes(q) ||
        getContentTypeLabel(item.contentType).toLowerCase().includes(q)
      );
    });
  }, [savedPrompts, search, filterType, onlyActiveProject, activeProjectId]);

  const handleCopySaved = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'prompt') {
        await onDeletePromptRecord(deleteTarget.id);
      } else {
        await onDeleteCustomPreset(deleteTarget.id);
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'presets'
                ? 'bg-violet-600/20 text-violet-200 border border-violet-500/40'
                : 'text-slate-300 hover:text-white bg-[#0E111A] border border-slate-800'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 text-violet-400" />
            <span>قالب‌ها و پریست‌های آماده ({formatPersianNumber(allPresets.length)})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'history'
                ? 'bg-violet-600/20 text-violet-200 border border-violet-500/40'
                : 'text-slate-300 hover:text-white bg-[#0E111A] border border-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5 text-indigo-400" />
            <span>تاریخچه پرامپت‌های ذخیره‌شده ({formatPersianNumber(savedPrompts.length)})</span>
          </button>
        </div>
      </div>

      {activeTab === 'presets' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {allPresets.map((preset) => (
            <div
              key={preset.id}
              className="bg-[#0E111A] border border-slate-800/90 hover:border-violet-500/40 rounded-lg p-3.5 flex flex-col justify-between gap-3 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-100">{preset.title}</h3>
                  {!preset.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: 'preset', id: preset.id, title: preset.title })}
                      className="text-slate-500 hover:text-red-400 p-0.5"
                      title="حذف پریست سفارشی"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{preset.description}</p>
                <div className="text-[11px] text-slate-500">
                  {getContentTypeLabel(preset.contentType)} · {getTargetAiLabel(preset.targetAi)}
                  {preset.generationMethod ? ` · ${getGenerationMethodLabel(preset.generationMethod)}` : ''}
                  {!preset.isBuiltIn ? ' · سفارشی' : ''}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onApplyPreset(preset)}
                className="w-full py-1.5 rounded-lg bg-slate-800/80 hover:bg-violet-600 text-slate-200 hover:text-white text-xs font-medium transition-colors"
              >
                اعمال پریست روی فرم
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {/* History Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو در عنوان یا متن پرامپت..."
                className="w-full bg-[#0E111A] border border-slate-700/70 rounded-lg pr-9 pl-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            >
              <option value="all">همه نوع خروجی‌ها</option>
              {CONTENT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            {activeProjectId && (
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyActiveProject}
                  onChange={(e) => setOnlyActiveProject(e.target.checked)}
                  className="rounded border-slate-600 text-violet-600 focus:ring-violet-500"
                />
                <span>فقط پرامپت‌های پروژه فعال</span>
              </label>
            )}
          </div>

          {filteredPrompts.length === 0 ? (
            <div className="bg-[#0E111A] border border-slate-800/80 rounded-lg p-6 text-center text-xs text-slate-400">
              {savedPrompts.length === 0
                ? 'هنوز پرامپتی در تاریخچه ذخیره نکرده‌اید. پس از تولید پرامپت، با دکمه «ذخیره در تاریخچه» آن را ثبت کنید.'
                : 'پرامپتی مطابق فیلترهای انتخاب‌شده یافت نشد.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredPrompts.map((item) => {
                const linkedEp = item.episodeId ? episodeMap.get(item.episodeId) : undefined;
                return (
                  <div
                    key={item.id}
                    className="bg-[#0E111A] border border-slate-800 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs font-bold text-slate-100 truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {getContentTypeLabel(item.contentType)}
                        <span className="mx-1.5 text-slate-600">·</span>
                        {getGenerationMethodLabel(item.generationMethod)}
                        <span className="mx-1.5 text-slate-600">·</span>
                        {getTargetAiLabel(item.targetAi, item.customTargetAi)}
                        {linkedEp && (
                          <>
                            <span className="mx-1.5 text-slate-600">·</span>
                            <span className="text-indigo-300">
                              قسمت {formatPersianNumber(linkedEp.episodeNumber)}: {linkedEp.title}
                            </span>
                          </>
                        )}
                        <span className="mx-1.5 text-slate-600">·</span>
                        نسخه {formatPersianNumber(item.version || 1)}
                        <span className="mx-1.5 text-slate-600">·</span>
                        {formatPersianDateTime(item.updatedAt ?? item.createdAt)}
                      </div>
                      <p dir="auto" className="text-xs text-slate-400 line-clamp-2">
                        {item.generatedPrompt}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadPromptRecord(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600 border border-violet-500/30 text-violet-200 hover:text-white text-xs font-medium transition-colors"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>بارگذاری</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopySaved(item.id, item.generatedPrompt)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                        title="کپی پرامپت"
                      >
                        {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'prompt', id: item.id, title: item.title })}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-600/20 text-slate-400 hover:text-red-300"
                        title="حذف پرامپت"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'preset' ? 'حذف پریست سفارشی' : 'حذف پرامپت از تاریخچه'}
        description={`آیا از حذف «${deleteTarget?.title || ''}» اطمینان دارید؟ این عملیات غیرقابل بازگشت است.`}
        confirmLabel="حذف"
        danger
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
