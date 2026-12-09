import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Copy,
  Edit3,
  Film,
  FolderOpen,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatPersianDate, formatPersianNumber } from '../../lib/persian';
import {
  deleteProjectCascade,
  duplicateProject,
  toggleProjectArchive,
} from '../../services/firestoreService';
import {
  GENRE_LABELS,
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STAGES_ORDER,
  PROJECT_TYPE_LABELS,
  ProductionStatus,
  Project,
  ProjectType,
  STYLE_THUMBNAILS,
  VISUAL_STYLE_LABELS,
} from '../../types/studio';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface ProjectsViewProps {
  onCreateProject: () => void;
  onEditProject: (project: Project) => void;
}

export function ProjectsView({ onCreateProject, onEditProject }: ProjectsViewProps) {
  const { user } = useAuth();
  const { projects, projectsLoading, activeProjectId, setActiveProjectId, setRoute } = useStudio();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ProjectType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductionStatus>('all');
  const [archiveTab, setArchiveTab] = useState<'active' | 'archived'>('active');
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (archiveTab === 'active' && p.archived) return false;
      if (archiveTab === 'archived' && !p.archived) return false;
      if (typeFilter !== 'all' && p.projectType !== typeFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.description} ${GENRE_LABELS[p.genre]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, archiveTab, typeFilter, statusFilter, search]);

  const handleDuplicate = async (project: Project) => {
    if (!user) return;
    setBusyId(project.id);
    try {
      const cloned = await duplicateProject(user.uid, project);
      setActiveProjectId(cloned.id);
      setFeedback(`پروژه «${cloned.title}» با موفقیت تکثیر شد.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleArchiveToggle = async (project: Project) => {
    if (!user) return;
    setBusyId(project.id);
    try {
      await toggleProjectArchive(user.uid, project.id, !project.archived);
      setFeedback(project.archived ? 'پروژه بازیابی شد.' : 'پروژه به بایگانی منتقل شد.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteProjectCascade(user.uid, deleteTarget.id);
      if (activeProjectId === deleteTarget.id) {
        setActiveProjectId(null);
      }
      setFeedback(`پروژه «${deleteTarget.title}» حذف شد.`);
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">پروژه‌های تولید</h1>
          <p className="text-xs text-slate-400 mt-1">
            ایجاد، جستجو، بایگانی و مدیریت کامل آثار سینمایی و انیمیشن
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center p-1 bg-[#12151F] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setArchiveTab('active')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                archiveTab === 'active'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              پروژه‌های فعال ({formatPersianNumber(projects.filter((p) => !p.archived).length)})
            </button>
            <button
              type="button"
              onClick={() => setArchiveTab('archived')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                archiveTab === 'archived'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              بایگانی ({formatPersianNumber(projects.filter((p) => p.archived).length)})
            </button>
          </div>

          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>پروژه جدید</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#12151F] border border-slate-800/80 rounded-xl p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در عنوان یا توضیحات..."
            className="w-full bg-[#161B28] border border-slate-700/70 rounded-lg pr-9 pl-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | ProjectType)}
          className="bg-[#161B28] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
        >
          <option value="all">همه انواع پروژه</option>
          {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map((key) => (
            <option key={key} value={key}>
              {PROJECT_TYPE_LABELS[key]}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ProductionStatus)}
          className="bg-[#161B28] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
        >
          <option value="all">همه مراحل تولید</option>
          {PRODUCTION_STAGES_ORDER.map((key) => (
            <option key={key} value={key}>
              {PRODUCTION_STATUS_LABELS[key]}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-emerald-300 hover:text-white">
            بستن
          </button>
        </div>
      )}

      {/* Projects List */}
      {projectsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-xl bg-[#12151F] border border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-12 text-center space-y-4">
          <Film className="w-10 h-10 text-slate-500 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">
              {projects.length === 0 ? 'هنوز پروژه‌ای نساخته‌اید' : 'پروژه‌ای با این فیلتر یافت نشد'}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {projects.length === 0
                ? 'اولین فیلم، سریال یا داستان انیمیشنی خود را ایجاد کنید تا استودیو داستان، شخصیت و استوری‌بورد فعال شود.'
                : 'عبارت جستجو یا فیلتر نوع و وضعیت پروژه را تغییر دهید.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>ایجاد اولین پروژه</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((project) => {
            const thumb = project.thumbnailUrl || STYLE_THUMBNAILS[project.visualStyle];
            const isSelected = activeProjectId === project.id;
            return (
              <article
                key={project.id}
                className={`bg-[#12151F] border rounded-xl overflow-hidden flex flex-col transition-colors ${
                  isSelected ? 'border-violet-500/60' : 'border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="aspect-[16/9] bg-[#0E1119] relative overflow-hidden">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-950/60">
                      <Film className="w-8 h-8 text-slate-600" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#12151F] via-transparent to-transparent" />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-1.5">
                      <span className="text-violet-300 font-medium">{PRODUCTION_STATUS_LABELS[project.status]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{PROJECT_TYPE_LABELS[project.projectType]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{GENRE_LABELS[project.genre]}</span>
                    </div>

                    <h3 className="text-base font-bold text-white line-clamp-1">{project.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 min-h-[2.4rem]">
                      {project.description || 'بدون توضیحات تکمیلی'}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-800/70">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                      <span>
                        {formatPersianNumber(project.sceneCount)} صحنه ·{' '}
                        {formatPersianNumber(project.characterCount)} شخصیت ·{' '}
                        {formatPersianNumber(project.assetCount)} دارایی
                      </span>
                      <span>{formatPersianDate(project.updatedAt)}</span>
                    </div>

                    <div className="text-[11px] text-slate-500">
                      سبک: {VISUAL_STYLE_LABELS[project.visualStyle]} · زبان:{' '}
                      {project.language === 'fa' ? 'فارسی' : 'English'}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProjectId(project.id);
                          setRoute('story');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/30 text-violet-200 text-xs font-medium transition-colors"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>ورود به استودیو</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditProject(project)}
                          title="ویرایش پروژه"
                          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === project.id}
                          onClick={() => handleDuplicate(project)}
                          title="تکثیر پروژه"
                          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === project.id}
                          onClick={() => handleArchiveToggle(project)}
                          title={project.archived ? 'بازیابی از بایگانی' : 'بایگانی پروژه'}
                          className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {project.archived ? (
                            <ArchiveRestore className="w-3.5 h-3.5" />
                          ) : (
                            <Archive className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === project.id}
                          onClick={() => setDeleteTarget(project)}
                          title="حذف پروژه"
                          className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف دائمی پروژه"
        description={`آیا از حذف پروژه «${deleteTarget?.title || ''}» و تمام اپیزودها، شخصیت‌ها و صحنه‌های آن مطمئن هستید؟ این عملیات قابل بازگشت نیست.`}
        confirmLabel="حذف دائمی"
        danger
        busy={Boolean(busyId)}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
