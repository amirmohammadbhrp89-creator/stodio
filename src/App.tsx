/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { StudioProvider, useStudio } from './contexts/StudioContext';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { LoginView } from './components/auth/LoginView';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { StudioAssistantDrawer } from './components/assistant/StudioAssistantDrawer';
import { DashboardView } from './components/dashboard/DashboardView';
import { ProjectsView } from './components/projects/ProjectsView';
import { ProjectModal } from './components/projects/ProjectModal';
import { StoryStudioView } from './components/creative/StoryStudioView';
import { CharactersStudioView } from './components/creative/CharactersStudioView';
import { ScenesEpisodesView } from './components/creative/ScenesEpisodesView';
import { StoryboardView } from './components/production/StoryboardView';
import { MediaGenerationView } from './components/production/MediaGenerationView';
import { MediaLibraryView } from './components/production/MediaLibraryView';
import { TimelineExportView } from './components/editing/TimelineExportView';
import { SettingsView } from './components/settings/SettingsView';
import { AdvancedPromptEngineerView } from './components/promptEngineer/AdvancedPromptEngineerView';
import { StoryArchitectView } from './components/storyArchitect/StoryArchitectView';
import { Project } from './types/studio';

function StudioShell() {
  const { user, authReady } = useAuth();
  const { route, setActiveProjectId } = useStudio();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0D13] flex items-center justify-center text-slate-300 text-sm" dir="rtl">
        در حال آماده‌سازی استودیوی STORY PIXEL AI...
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const openCreateModal = () => {
    setEditingProject(null);
    setProjectModalOpen(true);
  };

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setProjectModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#0B0D13] text-slate-100 flex" dir="rtl">
      <Sidebar mobileOpen={mobileNavOpen} onCloseMobile={() => setMobileNavOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onCreateProject={openCreateModal}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {route === 'dashboard' && <DashboardView onCreateProject={openCreateModal} />}
          {route === 'projects' && (
            <ProjectsView onCreateProject={openCreateModal} onEditProject={openEditModal} />
          )}
          {route === 'story_architect' && <StoryArchitectView />}
          {route === 'story' && <StoryStudioView onCreateProject={openCreateModal} />}
          {route === 'characters' && <CharactersStudioView onCreateProject={openCreateModal} />}
          {route === 'scenes' && <ScenesEpisodesView onCreateProject={openCreateModal} />}
          {route === 'prompt_engineer' && <AdvancedPromptEngineerView />}
          {route === 'storyboard' && <StoryboardView onCreateProject={openCreateModal} />}
          {route === 'media_gen' && <MediaGenerationView onCreateProject={openCreateModal} />}
          {route === 'library' && <MediaLibraryView onCreateProject={openCreateModal} />}
          {route === 'timeline' && <TimelineExportView onCreateProject={openCreateModal} />}
          {route === 'settings' && <SettingsView />}
        </main>
      </div>

      <StudioAssistantDrawer />

      <ProjectModal
        open={projectModalOpen}
        editingProject={editingProject}
        onClose={() => setProjectModalOpen(false)}
        onCreated={(proj) => setActiveProjectId(proj.id)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StudioProvider>
          <StudioShell />
        </StudioProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
