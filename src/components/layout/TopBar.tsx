import React from 'react';
import { Bot, Menu, Plus } from 'lucide-react';
import { StudioRoute, useStudio } from '../../contexts/StudioContext';

interface TopBarProps {
  onOpenMobileNav: () => void;
  onCreateProject: () => void;
}

const ROUTE_TITLES: Record<StudioRoute, string> = {
  dashboard: 'داشبورد تولید',
  projects: 'مدیریت پروژه‌ها',
  story_architect: 'معمار هوشمند داستان (AI Story Architect)',
  story: 'استودیو داستان و فیلم‌نامه',
  characters: 'استودیو شخصیت و انسجام بصری',
  scenes: 'اپیزودها و صحنه‌پردازی',
  prompt_engineer: 'مهندسی پرامپت',
  storyboard: 'استوری‌بورد بصری',
  media_gen: 'تولید تصویر، ویدیو و صدا',
  library: 'کتابخانه مرکزی رسانه',
  timeline: 'تدوین، تایم‌لاین و خروجی فیلم',
  settings: 'تنظیمات استودیو و انتقال داده',
};

export function TopBar({ onOpenMobileNav, onCreateProject }: TopBarProps) {
  const { route, activeProject, setAssistantOpen, assistantOpen } = useStudio();

  return (
    <header className="sticky top-0 z-30 bg-[#0B0D13]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors"
          aria-label="باز کردن منو"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0 truncate">
          <span className="font-semibold text-white whitespace-nowrap">{ROUTE_TITLES[route]}</span>
          {activeProject && (
            <>
              <span className="text-slate-600" aria-hidden="true">/</span>
              <span className="text-slate-400 truncate max-w-[200px] sm:max-w-[300px]">
                {activeProject.title}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => setAssistantOpen(!assistantOpen)}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
            assistantOpen
              ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-200'
              : 'bg-[#12151F] border-slate-700/80 text-slate-200 hover:border-slate-600'
          }`}
        >
          <Bot className="w-4 h-4 text-violet-400" />
          <span className="hidden sm:inline">دستیار هوشمند کارگردانی</span>
          <span className="sm:hidden">دستیار</span>
        </button>

        <button
          type="button"
          onClick={onCreateProject}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>پروژه جدید</span>
        </button>
      </div>
    </header>
  );
}
