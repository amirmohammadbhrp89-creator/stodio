import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { createProject, updateProject } from '../../services/firestoreService';
import {
  GENRE_LABELS,
  Genre,
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STAGES_ORDER,
  PROJECT_TYPE_LABELS,
  ProductionStatus,
  Project,
  ProjectLanguage,
  ProjectType,
  STYLE_THUMBNAILS,
  VISUAL_STYLE_LABELS,
  VisualStyle,
} from '../../types/studio';

interface ProjectModalProps {
  open: boolean;
  editingProject: Project | null;
  onClose: () => void;
  onCreated?: (project: Project) => void;
}

export function ProjectModal({ open, editingProject, onClose, onCreated }: ProjectModalProps) {
  const { user, settings } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('animated_film');
  const [genre, setGenre] = useState<Genre>('fantasy');
  const [visualStyle, setVisualStyle] = useState<VisualStyle>('cinematic');
  const [language, setLanguage] = useState<ProjectLanguage>('fa');
  const [status, setStatus] = useState<ProductionStatus>('planning');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingProject) {
      setTitle(editingProject.title);
      setDescription(editingProject.description);
      setProjectType(editingProject.projectType);
      setGenre(editingProject.genre);
      setVisualStyle(editingProject.visualStyle);
      setLanguage(editingProject.language);
      setStatus(editingProject.status);
      setThumbnailUrl(editingProject.thumbnailUrl || '');
    } else {
      setTitle('');
      setDescription('');
      setProjectType('animated_film');
      setGenre('fantasy');
      setVisualStyle(settings?.defaultVisualStyle || 'cinematic');
      setLanguage(settings?.defaultProjectLanguage || 'fa');
      setStatus('planning');
      setThumbnailUrl('');
    }
    setError(null);
  }, [open, editingProject, settings]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim()) {
      setError('عنوان پروژه الزامی است.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (editingProject) {
        await updateProject(user.uid, editingProject.id, {
          title,
          description,
          projectType,
          genre,
          visualStyle,
          language,
          status,
          thumbnailUrl: thumbnailUrl.trim() || STYLE_THUMBNAILS[visualStyle] || '',
        });
      } else {
        const created = await createProject(user.uid, {
          title,
          description,
          projectType,
          genre,
          visualStyle,
          language,
          status,
          thumbnailUrl: thumbnailUrl.trim() || undefined,
        });
        onCreated?.(created);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره‌سازی پروژه با خطا مواجه شد.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-[#12151F] border border-slate-800 rounded-xl shadow-2xl overflow-hidden my-8">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            {editingProject ? 'ویرایش مشخصات پروژه' : 'ایجاد پروژه تولید جدید'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg"
            aria-label="بستن"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-300 mb-1.5">عنوان پروژه *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                placeholder="مثال: مسافر رصدخانه کویر"
                className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-300 mb-1.5">توضیحات و خلاصه ایده</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={3000}
                placeholder="توضیح مختصر درباره خط داستانی، مخاطب هدف یا فضای اثر..."
                className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">نوع پروژه</label>
              <select
                value={projectType}
                onChange={(e) => setProjectType(e.target.value as ProjectType)}
                className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
              >
                {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map((key) => (
                  <option key={key} value={key}>
                    {PROJECT_TYPE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">ژانر</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value as Genre)}
                className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
              >
                {(Object.keys(GENRE_LABELS) as Genre[]).map((key) => (
                  <option key={key} value={key}>
                    {GENRE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">سبک بصری</label>
              <select
                value={visualStyle}
                onChange={(e) => setVisualStyle(e.target.value as VisualStyle)}
                className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
              >
                {(Object.keys(VISUAL_STYLE_LABELS) as VisualStyle[]).map((key) => (
                  <option key={key} value={key}>
                    {VISUAL_STYLE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">زبان اصلی تولید</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as ProjectLanguage)}
                className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
              >
                <option value="fa">فارسی</option>
                <option value="en">انگلیسی (English)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">مرحله تولید</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductionStatus)}
                className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
              >
                {PRODUCTION_STAGES_ORDER.map((key) => (
                  <option key={key} value={key}>
                    {PRODUCTION_STATUS_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">لینک تصویر کاور (اختیاری)</label>
              <input
                type="url"
                dir="ltr"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-[#161B28] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/70 rounded-lg transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors disabled:opacity-60"
            >
              {saving ? 'در حال ذخیره...' : editingProject ? 'ذخیره تغییرات' : 'ایجاد پروژه'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
