export type ProjectType =
  | 'animated_film'
  | 'animated_series'
  | 'short_film'
  | 'cinematic_story'
  | 'educational_animation'
  | 'social_media_video';

export type ProductionStatus =
  | 'planning'
  | 'scriptwriting'
  | 'storyboarding'
  | 'asset_generation'
  | 'animation'
  | 'audio_production'
  | 'editing'
  | 'completed';

export type Genre =
  | 'fantasy'
  | 'adventure'
  | 'comedy'
  | 'drama'
  | 'mystery'
  | 'scifi'
  | 'educational'
  | 'family'
  | 'historical';

export type VisualStyle =
  | 'cinematic'
  | '2d_animation'
  | '3d_animation'
  | 'anime'
  | 'illustration'
  | 'realistic';

export type ProjectLanguage = 'fa' | 'en';
export type StorageAdapterType = 'external_url' | 'google_drive' | 'local_workspace';
export type AssetType = 'image' | 'video' | 'audio' | 'storyboard' | 'script' | 'export';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  preferredLanguage: ProjectLanguage;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudioSettings {
  ownerId: string;
  defaultTextModel: string;
  defaultVisualStyle: VisualStyle;
  defaultProjectLanguage: ProjectLanguage;
  preferredStorageProvider: StorageAdapterType;
  updatedAt?: unknown;
}

export interface Project {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  genre: Genre;
  visualStyle: VisualStyle;
  language: ProjectLanguage;
  projectType: ProjectType;
  status: ProductionStatus;
  archived: boolean;
  thumbnailUrl?: string;
  episodeCount: number;
  characterCount: number;
  sceneCount: number;
  assetCount: number;
  legacySqliteId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Episode {
  id: string;
  ownerId: string;
  projectId: string;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  synopsis: string;
  status: ProductionStatus;
  durationSeconds: number;
  legacySqliteId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Character {
  id: string;
  ownerId: string;
  projectId: string;
  name: string;
  role: string;
  ageRange?: string;
  description: string;
  personality: string;
  appearanceDescription: string;
  clothing: string;
  voiceDescription: string;
  voicePreset?: string;
  consistencyAnchorPrompt: string;
  referenceImageUrls: string[];
  legacySqliteId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Scene {
  id: string;
  ownerId: string;
  projectId: string;
  episodeId?: string;
  sceneNumber: number;
  orderIndex: number;
  title: string;
  description: string;
  location: string;
  timeOfDay: string;
  characterIds: string[];
  cameraAngle?: string;
  cameraMovement?: string;
  lighting?: string;
  atmosphere?: string;
  dialogue?: string;
  narration?: string;
  durationSeconds: number;
  imagePrompt?: string;
  videoPrompt?: string;
  primaryImageUrl?: string;
  primaryVideoUrl?: string;
  primaryAudioUrl?: string;
  continuityNotes?: string;
  legacySqliteId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ScriptDoc {
  id: string;
  ownerId: string;
  projectId: string;
  episodeId?: string;
  title: string;
  idea?: string;
  concepts?: string;
  synopsis?: string;
  fullStory?: string;
  screenplay?: string;
  tone?: string;
  targetAudience?: string;
  targetDurationMinutes?: number;
  targetSceneCount?: number;
  version: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaAsset {
  id: string;
  ownerId: string;
  projectId: string;
  sceneId?: string;
  characterId?: string;
  assetType: AssetType;
  title: string;
  provider: string;
  model?: string;
  storageAdapter: StorageAdapterType;
  url: string;
  mimeType?: string;
  prompt?: string;
  sizeBytes?: number;
  createdAt?: unknown;
}

export interface GenerationJob {
  id: string;
  ownerId: string;
  projectId: string;
  modality: 'text' | 'image' | 'video' | 'audio' | 'export';
  provider: string;
  model: string;
  promptSummary?: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'unconfigured';
  errorMessage?: string;
  createdAt?: unknown;
}

export interface ActivityLog {
  id: string;
  ownerId: string;
  projectId: string;
  actionType: string;
  summary: string;
  createdAt?: unknown;
}

export interface TimelineClip {
  id: string;
  ownerId: string;
  projectId: string;
  sceneId: string;
  track: 'video' | 'dialogue' | 'music' | 'sfx';
  orderIndex: number;
  startSeconds: number;
  durationSeconds: number;
  transition: 'cut' | 'fade' | 'dissolve' | 'wipe';
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProviderStatusItem {
  modality: 'text' | 'image' | 'video' | 'audio' | 'music';
  providerId: string;
  providerNameFa: string;
  defaultModel: string;
  availableModels: Array<{
    id: string;
    labelFa: string;
    requiresPaidKey: boolean;
    supported: boolean;
  }>;
  configured: boolean;
  requiresPaidKey: boolean;
  status: 'ready' | 'unconfigured' | 'paid_key_required';
  messageFa: string;
}

export interface StorageProviderItem {
  id: StorageAdapterType;
  nameFa: string;
  configured: boolean;
  persistentAcrossRestarts: boolean;
  requiresOAuth: boolean;
  notesFa: string;
}

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  animated_film: 'فیلم انیمیشن بلند',
  animated_series: 'سریال انیمیشن',
  short_film: 'فیلم کوتاه',
  cinematic_story: 'داستان سینمایی',
  educational_animation: 'انیمیشن آموزشی',
  social_media_video: 'ویدیوی شبکه‌های اجتماعی',
};

export const PRODUCTION_STATUS_LABELS: Record<ProductionStatus, string> = {
  planning: 'برنامه‌ریزی و ایده',
  scriptwriting: 'نگارش فیلم‌نامه',
  storyboarding: 'طراحی استوری‌بورد',
  asset_generation: 'تولید دارایی‌های بصری',
  animation: 'انیمیشن و متحرک‌سازی',
  audio_production: 'صداگذاری و دوبله',
  editing: 'تدوین و همگام‌سازی',
  completed: 'تکمیل‌شده',
};

export const PRODUCTION_STAGES_ORDER: ProductionStatus[] = [
  'planning',
  'scriptwriting',
  'storyboarding',
  'asset_generation',
  'animation',
  'audio_production',
  'editing',
  'completed',
];

export const GENRE_LABELS: Record<Genre, string> = {
  fantasy: 'فانتزی',
  adventure: 'ماجراجویی',
  comedy: 'کمدی',
  drama: 'درام',
  mystery: 'معمایی',
  scifi: 'علمی‌تخیلی',
  educational: 'آموزشی',
  family: 'خانوادگی',
  historical: 'تاریخی',
};

export const VISUAL_STYLE_LABELS: Record<VisualStyle, string> = {
  cinematic: 'سینمایی واقع‌گرا',
  '2d_animation': 'انیمیشن دوبعدی',
  '3d_animation': 'انیمیشن سه‌بعدی',
  anime: 'انیمه',
  illustration: 'تصویرسازی هنری',
  realistic: 'رئال و مستندگونه',
};

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  image: 'تصویر',
  video: 'ویدیو',
  audio: 'صدا و گفتار',
  storyboard: 'استوری‌بورد',
  script: 'فیلم‌نامه',
  export: 'خروجی نهایی',
};

export const STUDIO_HERO_IMAGE = '/images/studio_hero_backdrop_1794988534213.jpg';

export const STYLE_THUMBNAILS: Partial<Record<VisualStyle, string>> = {
  cinematic: '/images/style_cinematic_film_1794988534681.jpg',
  '2d_animation': '/images/style_2d_animation_1794988535383.jpg',
  '3d_animation': '/images/style_3d_animation_1794988536106.jpg',
};
