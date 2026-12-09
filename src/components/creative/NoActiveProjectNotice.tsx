import React from 'react';
import { FolderPlus } from 'lucide-react';
import { useStudio } from '../../contexts/StudioContext';

interface NoActiveProjectNoticeProps {
  onCreateProject: () => void;
}

export function NoActiveProjectNotice({ onCreateProject }: NoActiveProjectNoticeProps) {
  const { setRoute, projects } = useStudio();

  return (
    <div className="bg-[#12151F] border border-slate-800/80 rounded-xl p-10 text-center space-y-4">
      <FolderPlus className="w-10 h-10 text-violet-400 mx-auto" />
      <div className="space-y-1.5">
        <h3 className="text-base font-bold text-white">پروژه فعالی انتخاب نشده است</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
          برای استفاده از این بخش استودیو، ابتدا یک پروژه جدید ایجاد کنید یا از فهرست پروژه‌ها یک پروژه را انتخاب نمایید.
        </p>
      </div>
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={onCreateProject}
          className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
        >
          ایجاد پروژه جدید
        </button>
        {projects.length > 0 && (
          <button
            type="button"
            onClick={() => setRoute('projects')}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors"
          >
            انتخاب از پروژه‌ها
          </button>
        )}
      </div>
    </div>
  );
}
