import React from 'react';
import {
  Clapperboard,
  Compass,
  Film,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutGrid,
  Library,
  LogOut,
  PenTool,
  Scissors,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { StudioRoute, useStudio } from '../../contexts/StudioContext';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ id: StudioRoute; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    title: 'مدیریت استودیو',
    items: [
      { id: 'dashboard', label: 'داشبورد', icon: LayoutDashboard },
      { id: 'projects', label: 'پروژه‌ها', icon: FolderKanban },
    ],
  },
  {
    title: 'هسته خلاقیت',
    items: [
      { id: 'story_architect', label: 'معمار هوشمند داستان', icon: Compass },
      { id: 'story', label: 'داستان و فیلم‌نامه', icon: PenTool },
      { id: 'characters', label: 'استودیو شخصیت', icon: Users },
      { id: 'scenes', label: 'اپیزودها و صحنه‌ها', icon: Film },
      { id: 'prompt_engineer', label: 'مهندسی پرامپت', icon: Sparkles },
    ],
  },
  {
    title: 'تولید و رسانه',
    items: [
      { id: 'storyboard', label: 'استوری‌بورد بصری', icon: LayoutGrid },
      { id: 'media_gen', label: 'تولید تصویر، ویدیو و صدا', icon: ImageIcon },
      { id: 'library', label: 'کتابخانه رسانه', icon: Library },
    ],
  },
  {
    title: 'تدوین و خروجی',
    items: [
      { id: 'timeline', label: 'تایم‌لاین و خروجی فیلم', icon: Scissors },
      { id: 'settings', label: 'تنظیمات و انتقال داده', icon: Settings },
    ],
  },
];

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { user, profile, logout } = useAuth();
  const { route, setRoute, projects, activeProjectId, setActiveProjectId } = useStudio();

  const handleSelect = (id: StudioRoute) => {
    setRoute(id);
    onCloseMobile();
  };

  const activeProjects = projects.filter((p) => !p.archived);

  const content = (
    <div className="h-full flex flex-col bg-[#0F121B] border-l border-slate-800/80 w-[264px]">
      <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center shrink-0">
            <Clapperboard className="w-4 h-4 text-violet-400" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white tracking-wide truncate" dir="ltr">
              STORY PIXEL AI
            </div>
            <div className="text-[11px] text-slate-400 truncate">استودیو تولید انیمیشن</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg"
          aria-label="بستن منو"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Active Project Switcher */}
      <div className="px-4 py-3 border-b border-slate-800/60">
        <label className="block text-[11px] text-slate-400 mb-1.5" htmlFor="active-project-select">
          پروژه فعال استودیو
        </label>
        <select
          id="active-project-select"
          value={activeProjectId || ''}
          onChange={(e) => setActiveProjectId(e.target.value || null)}
          className="w-full bg-[#161B28] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500"
        >
          {activeProjects.length === 0 ? (
            <option value="">پروژه فعالی ثبت نشده</option>
          ) : (
            activeProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-3 text-[11px] font-medium text-slate-500">{group.title}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-violet-600/20 text-violet-200 border border-violet-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/50 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-violet-400' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {profile?.photoURL ? (
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-violet-300 shrink-0">
              {(profile?.displayName || user?.email || 'U').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-200 truncate">
              {profile?.displayName || 'کاربر استودیو'}
            </div>
            <div className="text-[11px] text-slate-500 truncate" dir="ltr">
              {user?.email || ''}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          title="خروج از حساب"
          className="p-2 text-slate-400 hover:text-red-300 hover:bg-slate-800/60 rounded-lg transition-colors shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{content}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
