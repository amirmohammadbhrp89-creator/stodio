import React, { useMemo } from 'react';
import {
  ArrowLeft,
  Clapperboard,
  Film,
  FolderPlus,
  LayoutGrid,
  PenTool,
  Plus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatPersianDateTime, formatPersianNumber } from '../../lib/persian';
import {
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STAGES_ORDER,
  PROJECT_TYPE_LABELS,
  STUDIO_HERO_IMAGE,
  STYLE_THUMBNAILS,
} from '../../types/studio';

interface DashboardViewProps {
  onCreateProject: () => void;
}

export function DashboardView({ onCreateProject }: DashboardViewProps) {
  const { profile } = useAuth();
  const {
    projects,
    projectsLoading,
    activeProject,
    setActiveProjectId,
    history,
    providers,
    setRoute,
  } = useStudio();

  const stats = useMemo(() => {
    const active = projects.filter((p) => !p.archived);
    return {
      totalProjects: active.length,
      totalEpisodes: active.reduce((sum, p) => sum + (p.episodeCount || 0), 0),
      totalCharacters: active.reduce((sum, p) => sum + (p.characterCount || 0), 0),
      totalAssets: active.reduce((sum, p) => sum + (p.assetCount || 0), 0),
      totalScenes: active.reduce((sum, p) => sum + (p.sceneCount || 0), 0),
    };
  }, [projects]);

  const recentProjects = useMemo(() => projects.filter((p) => !p.archived).slice(0, 4), [projects]);

  const stageDistribution = useMemo(() => {
    const active = projects.filter((p) => !p.archived);
    return PRODUCTION_STAGES_ORDER.map((stage) => {
      const count = active.filter((p) => p.status === stage).length;
      const pct = active.length > 0 ? Math.round((count / active.length) * 100) : 0;
      return { stage, label: PRODUCTION_STATUS_LABELS[stage], count, pct };
    });
  }, [projects]);

  const textProvider = providers.find((p) => p.modality === 'text');

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="relative rounded-xl overflow-hidden border border-slate-800/80 bg-[#12151F] grid lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-2.5">
            <div className="text-xs text-violet-300 font-medium">
              خوش آمدید، {profile?.displayName || 'کارگردان استودیو'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug">
              میز کار تولید فیلم و انیمیشن STORY PIXEL AI
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              ایده خام را به فیلم‌نامه، پروفایل‌های همسان شخصیت، استوری‌بورد صحنه‌ها و خروجی تدوین‌شده تبدیل کنید. تمام آمار و پروژه‌های شما به صورت زنده در پایگاه‌داده ابری ذخیره می‌شوند.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onCreateProject}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>ایجاد پروژه جدید</span>
            </button>
            <button
              type="button"
              onClick={() => setRoute('story')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-100 text-xs font-medium border border-slate-700/70 transition-colors whitespace-nowrap"
            >
              <PenTool className="w-4 h-4 text-violet-400" />
              <span>تولید داستان و فیلم‌نامه</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[200px] hidden sm:block">
          <img
            src={STUDIO_HERO_IMAGE}
            alt="فضای استودیوی STORY PIXEL AI"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-transparent via-[#12151F]/40 to-[#12151F]" />
        </div>
      </section>

      {/* Real Database-Driven KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-2">
          <div className="text-xs text-slate-400">کل پروژه‌های فعال</div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {projectsLoading ? '—' : formatPersianNumber(stats.totalProjects)}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            {formatPersianNumber(stats.totalScenes)} صحنه ثبت‌شده
          </div>
        </div>

        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-2">
          <div className="text-xs text-slate-400">کل اپیزودها</div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {projectsLoading ? '—' : formatPersianNumber(stats.totalEpisodes)}
          </div>
          <div className="text-[11px] text-slate-500">ساختار فصل و قسمت</div>
        </div>

        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-2">
          <div className="text-xs text-slate-400">کل شخصیت‌ها</div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {projectsLoading ? '—' : formatPersianNumber(stats.totalCharacters)}
          </div>
          <div className="text-[11px] text-slate-500">پروفایل‌های همسان بصری</div>
        </div>

        <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-5 space-y-2">
          <div className="text-xs text-slate-400">دارایی‌های تولیدشده</div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {projectsLoading ? '—' : formatPersianNumber(stats.totalAssets)}
          </div>
          <div className="text-[11px] text-slate-500">تصویر، صدا، استوری‌بورد و خروجی</div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-white">دسترسی سریع استودیو</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={onCreateProject}
            className="flex items-center justify-between p-4 rounded-xl bg-[#12151F] hover:bg-[#171B28] border border-slate-800/80 text-right transition-colors"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold text-white">ساخت پروژه جدید</div>
              <div className="text-[11px] text-slate-400">تعریف فیلم، سریال یا انیمیشن</div>
            </div>
            <FolderPlus className="w-5 h-5 text-violet-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setRoute('characters')}
            className="flex items-center justify-between p-4 rounded-xl bg-[#12151F] hover:bg-[#171B28] border border-slate-800/80 text-right transition-colors"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold text-white">استودیو شخصیت</div>
              <div className="text-[11px] text-slate-400">طراحی ظاهر و مرجع همسان</div>
            </div>
            <Users className="w-5 h-5 text-indigo-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setRoute('storyboard')}
            className="flex items-center justify-between p-4 rounded-xl bg-[#12151F] hover:bg-[#171B28] border border-slate-800/80 text-right transition-colors"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold text-white">استوری‌بورد صحنه‌ها</div>
              <div className="text-[11px] text-slate-400">چیدمان بصری و کادربندی</div>
            </div>
            <LayoutGrid className="w-5 h-5 text-violet-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setRoute('settings')}
            className="flex items-center justify-between p-4 rounded-xl bg-[#12151F] hover:bg-[#171B28] border border-slate-800/80 text-right transition-colors"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold text-white">وضعیت سرویس‌های AI</div>
              <div className="text-[11px] text-slate-400">
                {textProvider?.configured ? 'Gemini متنی متصل است' : 'نیازمند بررسی کلید سرور'}
              </div>
            </div>
            <Clapperboard className="w-5 h-5 text-emerald-400 shrink-0" />
          </button>
        </div>
      </section>

      {/* Main Split: Recent Projects & Production Progress + Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Recent Projects */}
        <section className="lg:col-span-7 bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">پروژه‌های اخیر</h2>
            <button
              type="button"
              onClick={() => setRoute('projects')}
              className="inline-flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200"
            >
              <span>مشاهده همه</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {projectsLoading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div key={n} className="h-16 rounded-lg bg-slate-800/40 animate-pulse" />
              ))}
            </div>
          ) : recentProjects.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-slate-800 rounded-xl">
              <Film className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-400">هنوز هیچ پروژه‌ای ثبت نشده است.</p>
              <button
                type="button"
                onClick={onCreateProject}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ساخت اولین پروژه</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {recentProjects.map((project) => {
                const thumb = project.thumbnailUrl || STYLE_THUMBNAILS[project.visualStyle];
                return (
                  <div
                    key={project.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-16 h-11 rounded-lg bg-slate-900 overflow-hidden shrink-0 border border-slate-800">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={project.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Film className="w-4 h-4 text-slate-600" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="text-sm font-semibold text-white truncate">{project.title}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {PROJECT_TYPE_LABELS[project.projectType]} · {PRODUCTION_STATUS_LABELS[project.status]}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(project.id);
                        setRoute('story');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-200 whitespace-nowrap shrink-0 transition-colors"
                    >
                      باز کردن
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Production Progress + Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-white">پیشرفت خط تولید پروژه‌ها</h2>
            {projects.filter((p) => !p.archived).length === 0 ? (
              <p className="text-xs text-slate-400">با ایجاد پروژه، وضعیت مراحل تولید اینجا نمایش داده می‌شود.</p>
            ) : (
              <div className="space-y-2.5">
                {stageDistribution
                  .filter((s) => s.count > 0)
                  .map((s) => (
                    <div key={s.stage} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">{s.label}</span>
                        <span className="text-slate-400 tabular-nums">
                          {formatPersianNumber(s.count)} پروژه ({formatPersianNumber(s.pct)}٪)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-violet-500 rounded-full"
                          style={{ width: `${s.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </section>

          <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">فعالیت‌های اخیر پروژه فعال</h2>
              {activeProject && (
                <span className="text-[11px] text-slate-400 truncate max-w-[140px]">
                  {activeProject.title}
                </span>
              )}
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-slate-400">
                {activeProject
                  ? 'هنوز رویدادی برای این پروژه ثبت نشده است.'
                  : 'پروژه‌ای برای نمایش تاریخچه انتخاب نشده است.'}
              </p>
            ) : (
              <ul className="space-y-3">
                {history.slice(0, 6).map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 text-xs border-b border-slate-800/60 pb-2.5 last:border-none last:pb-0">
                    <span className="text-slate-200 leading-relaxed">{item.summary}</span>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                      {formatPersianDateTime(item.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
