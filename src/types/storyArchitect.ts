import { GenerationMethod, PromptContentType, TargetAiModel } from './promptEngineer';

export type ArchitectWorkflowStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'REVISED';

export type ArchitectPhaseId =
  | 'config'
  | 'idea'
  | 'episodes'
  | 'screenplay'
  | 'bible'
  | 'prompts'
  | 'guide';

export type StoryFormatType =
  | 'feature_film'
  | 'tv_series'
  | 'mini_series'
  | 'animated_feature'
  | 'animated_series'
  | 'web_short_series'
  | 'documentary'
  | 'other';

export type StoryGenreType =
  | 'drama'
  | 'comedy'
  | 'adventure'
  | 'mystery'
  | 'scifi'
  | 'fantasy'
  | 'family'
  | 'historical'
  | 'crime'
  | 'documentary'
  | 'hybrid';

export type StoryEndingType =
  | 'closed_satisfying'
  | 'open_ambiguous'
  | 'bittersweet'
  | 'plot_twist'
  | 'cliffhanger_sequel'
  | 'smart_suggest';

export interface ArchitectOptionItem<T extends string = string> {
  value: T;
  labelFa: string;
  descriptionFa?: string;
}

export const WORKFLOW_STATUS_LABELS: Record<ArchitectWorkflowStatus, string> = {
  DRAFT: 'پیش‌نویس',
  PENDING_APPROVAL: 'در انتظار تأیید',
  APPROVED: 'تأییدشده',
  REJECTED: 'ردشده',
  REVISED: 'بازنگری‌شده',
};

export const ARCHITECT_PHASES: Array<{
  id: ArchitectPhaseId;
  stepNumber: number;
  titleFa: string;
  shortTitleFa: string;
  descriptionFa: string;
}> = [
  {
    id: 'config',
    stepNumber: 1,
    titleFa: 'پیکربندی اولیه اثر',
    shortTitleFa: 'پیکربندی',
    descriptionFa: 'تعیین قالب، تعداد قسمت، مدت‌زمان، ژانر و فضای داستان',
  },
  {
    id: 'idea',
    stepNumber: 2,
    titleFa: 'خلق و تأیید ایده',
    shortTitleFa: 'ایده‌پردازی',
    descriptionFa: 'تولید ایده اصلی با Gemini، فکر مجدد، ویرایش دستی و تأیید نهایی',
  },
  {
    id: 'episodes',
    stepNumber: 3,
    titleFa: 'طراحی و قسمت‌بندی',
    shortTitleFa: 'قسمت‌بندی',
    descriptionFa: 'ساختار دقیق قسمت‌ها، قوس داستانی، نقطه اوج و پیوند اپیزودها',
  },
  {
    id: 'screenplay',
    stepNumber: 4,
    titleFa: 'نگارش فیلم‌نامه',
    shortTitleFa: 'فیلم‌نامه',
    descriptionFa: 'سکانس‌بندی کامل با شناسه مستقل، دیالوگ، کارگردانی و بازنویسی سکانس',
  },
  {
    id: 'bible',
    stepNumber: 5,
    titleFa: 'انجیل شخصیت و دنیا',
    shortTitleFa: 'دنیا و شخصیت',
    descriptionFa: 'مرجع دائمی شخصیت‌ها، مکان‌ها، قوانین دنیا، خط زمانی و کشف تناقض‌ها',
  },
  {
    id: 'prompts',
    stepNumber: 6,
    titleFa: 'بسته پرامپت قسمت',
    shortTitleFa: 'بسته پرامپت',
    descriptionFa: 'تولید پرامپت جامع، شخصیت، سکانس، تصویر، ویدئو، صدا و حالت کدنویسی',
  },
  {
    id: 'guide',
    stepNumber: 7,
    titleFa: 'راهنمای اجرا و انتقال',
    shortTitleFa: 'راهنمای اجرا',
    descriptionFa: 'ترتیب اجرای پرامپت‌ها، فایل‌های مرجع و انتقال مستقیم به مهندسی پرامپت',
  },
];

export const STORY_FORMAT_OPTIONS: ArchitectOptionItem<StoryFormatType>[] = [
  { value: 'feature_film', labelFa: 'فیلم سینمایی', descriptionFa: 'ساختار یک‌قسمتی کامل سینمایی' },
  { value: 'tv_series', labelFa: 'سریال', descriptionFa: 'چندقسمتی با قوس فصلی و پیوستگی اپیزودها' },
  { value: 'mini_series', labelFa: 'مینی‌سریال', descriptionFa: 'مجموعه کوتاه و متمرکز با پایان مشخص' },
  { value: 'animated_feature', labelFa: 'انیمیشن سینمایی', descriptionFa: 'فیلم انیمیشن بلند با دنیای بصری ویژه' },
  { value: 'animated_series', labelFa: 'سریال انیمیشنی', descriptionFa: 'مجموعه انیمیشنی چندقسمتی با ثبات کاراکتر' },
  { value: 'web_short_series', labelFa: 'مجموعه کوتاه اینترنتی', descriptionFa: 'قسمت‌های کوتاه و پرکشش برای پلتفرم‌های آنلاین' },
  { value: 'documentary', labelFa: 'مستند', descriptionFa: 'ساختار پژوهشی، روایی یا مستند درام' },
  { value: 'other', labelFa: 'سایر موارد', descriptionFa: 'قالب سفارشی مطابق توضیحات شما' },
];

export const STORY_GENRE_OPTIONS: ArchitectOptionItem<StoryGenreType>[] = [
  { value: 'drama', labelFa: 'درام' },
  { value: 'comedy', labelFa: 'کمدی' },
  { value: 'adventure', labelFa: 'ماجراجویی' },
  { value: 'mystery', labelFa: 'معمایی' },
  { value: 'scifi', labelFa: 'علمی‌تخیلی' },
  { value: 'fantasy', labelFa: 'فانتزی' },
  { value: 'family', labelFa: 'خانوادگی' },
  { value: 'historical', labelFa: 'تاریخی' },
  { value: 'crime', labelFa: 'جنایی' },
  { value: 'documentary', labelFa: 'مستند' },
  { value: 'hybrid', labelFa: 'ترکیبی' },
];

export const AUDIENCE_OPTIONS: ArchitectOptionItem[] = [
  { value: 'smart_suggest', labelFa: 'پیشنهاد هوشمند Gemini' },
  { value: 'children', labelFa: 'کودک (۶ تا ۱۱ سال)' },
  { value: 'teens', labelFa: 'نوجوان (۱۲ تا ۱۷ سال)' },
  { value: 'young_adult', labelFa: 'جوان و بزرگسال (۱۸+)' },
  { value: 'family_all', labelFa: 'خانوادگی و همه‌سنین' },
  { value: 'festival_cinephile', labelFa: 'مخاطب جدی و جشنواره‌ای' },
];

export const NARRATIVE_TONE_OPTIONS: ArchitectOptionItem[] = [
  { value: 'smart_suggest', labelFa: 'پیشنهاد هوشمند Gemini' },
  { value: 'cinematic_dramatic', labelFa: 'دراماتیک و سینمایی' },
  { value: 'suspense_dark', labelFa: 'پرتنش، رازآلود و تاریک' },
  { value: 'warm_hopeful', labelFa: 'گرم، انسانی و امیدبخش' },
  { value: 'epic_mythic', labelFa: 'حماسی و اسطوره‌ای' },
  { value: 'witty_satirical', labelFa: 'طنز هوشمندانه و کنایه‌آمیز' },
  { value: 'poetic_contemplative', labelFa: 'شاعرانه و تأمل‌برانگیز' },
  { value: 'documentary_realistic', labelFa: 'واقع‌گرایانه و مستندگونه' },
];

export const VISUAL_STYLE_ARCHITECT_OPTIONS: ArchitectOptionItem[] = [
  { value: 'smart_suggest', labelFa: 'پیشنهاد هوشمند Gemini' },
  { value: 'cinematic_live', labelFa: 'سینمایی واقع‌گرایانه (Live Action)' },
  { value: '3d_stylized', labelFa: 'انیمیشن سه‌بعدی مدرن (Stylized 3D)' },
  { value: '2d_handdrawn', labelFa: 'انیمیشن دوبعدی دست‌ساز هنری' },
  { value: 'anime_cinematic', labelFa: 'انیمه سینمایی پرجزئیات' },
  { value: 'noir_chiaroscuro', labelFa: 'نوآر و سایه‌روشن پرکنتراست' },
  { value: 'painterly_persian', labelFa: 'نقاشی دیجیتال و الهام از نگارگری مدرن' },
  { value: 'stop_motion', labelFa: 'استاپ‌موشن و بافت ملموس' },
];

export const ENDING_TYPE_OPTIONS: ArchitectOptionItem<StoryEndingType>[] = [
  { value: 'smart_suggest', labelFa: 'پیشنهاد هوشمند Gemini' },
  { value: 'closed_satisfying', labelFa: 'بسته و رضایت‌بخش' },
  { value: 'open_ambiguous', labelFa: 'باز و تأمل‌برانگیز' },
  { value: 'bittersweet', labelFa: 'تلخ‌وشیرین (دراماتیک)' },
  { value: 'plot_twist', labelFa: 'غافلگیرکننده (Plot Twist)' },
  { value: 'cliffhanger_sequel', labelFa: 'تعلیقی (آماده فصل بعدی)' },
];

export const STORY_LANGUAGE_OPTIONS: ArchitectOptionItem<'fa' | 'en' | 'bilingual'>[] = [
  { value: 'fa', labelFa: 'فارسی' },
  { value: 'en', labelFa: 'انگلیسی' },
  { value: 'bilingual', labelFa: 'دوزبانه (فارسی + انگلیسی)' },
];

// ---------- Data Entities ----------

export interface StoryProjectConfig {
  format: StoryFormatType;
  customFormatLabel?: string;
  episodeCount: number;
  episodeDurationMinutes: number;
  totalDurationMinutes: number;
  customDurationNote?: string;
  genres: StoryGenreType[];
  targetAudience: string;
  storyAtmosphere: string;
  timePeriod: string;
  locationSetting: string;
  narrativeTone: string;
  visualStyle: string;
  language: 'fa' | 'en' | 'bilingual';
  endingType: StoryEndingType;
  extraNotes?: string;
}

export interface StoryIdeaVersion {
  id: string;
  version: number;
  title: string;
  shortSummary: string;
  corePremise: string;
  genre: string;
  uniqueHook: string;
  audienceAppeal: string;
  status: ArchitectWorkflowStatus;
  createdAtIso: string;
  userEdited?: boolean;
}

export interface EpisodePlanSnapshot {
  version: number;
  createdAtIso: string;
  status: ArchitectWorkflowStatus;
  episodes: Array<{
    episodeNumber: number;
    title: string;
    summary: string;
    mainEvent: string;
    climax: string;
    endingStyle: 'cliffhanger' | 'standard';
  }>;
}

export interface ArchitectScene {
  sceneId: string;
  sceneNumber: number;
  title: string;
  location: string;
  timeOfDay: string;
  visualAction: string;
  characterMovements: string;
  dialogue: string;
  emotions: string;
  directingNotes: string;
  soundAtmosphere: string;
  durationSeconds: number;
}

export interface EpisodeScriptRevision {
  version: number;
  savedAtIso: string;
  note: string;
  sceneCount: number;
  scriptSummary: string;
}

export interface ArchitectEpisode {
  id: string;
  ownerId: string;
  architectId: string;
  episodeNumber: number;
  title: string;
  summary: string;
  mainEvent: string;
  dramaticGoal: string;
  storyProgression: string;
  characterProgression: string;
  prevConnection: string;
  nextConnection: string;
  climax: string;
  endingStyle: 'cliffhanger' | 'standard';
  durationMinutes: number;
  scriptStatus: ArchitectWorkflowStatus;
  scriptVersion: number;
  scriptSummary?: string;
  charactersPresent?: string[];
  scenes?: ArchitectScene[];
  episodeEnding?: string;
  scriptVersions?: EpisodeScriptRevision[];
  promptStatus: ArchitectWorkflowStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BibleCharacter {
  id: string;
  name: string;
  role: string;
  appearance: string;
  clothing: string;
  behaviorTraits: string;
  relationships: string;
  backstory: string;
  arcAcrossEpisodes: string;
}

export interface BibleLocation {
  id: string;
  name: string;
  description: string;
  visualSignature: string;
  narrativeRole: string;
}

export interface BibleTimelineEvent {
  id: string;
  orderLabel: string;
  episodeRef: string;
  eventTitle: string;
  impact: string;
}

export interface BibleContradictionWarning {
  id: string;
  severity: 'high' | 'medium' | 'low';
  category: string;
  description: string;
  recommendation: string;
}

export interface StoryWorldBible {
  characters: BibleCharacter[];
  locations: BibleLocation[];
  worldRules: string[];
  timelineEvents: BibleTimelineEvent[];
  majorEvents: string[];
  consistencyWarnings: BibleContradictionWarning[];
  lastAuditSummary?: string;
  updatedAtIso?: string;
}

export type PromptPackageCategory =
  | 'master'
  | 'character'
  | 'scene'
  | 'image'
  | 'video'
  | 'audio'
  | 'code_based';

export interface ArchitectPromptItem {
  id: string;
  category: PromptPackageCategory;
  title: string;
  sceneId?: string;
  promptText: string;
  targetDestination: string;
  recommendedTool: string;
  referenceFiles: string[];
  executionStep: number;
  expectedOutput: string;
  projectIntegrationMethod: string;
  troubleshootingGuide: string;
  codeTools?: string[];
}

export interface PromptPackageVersionEntry {
  version: number;
  savedAtIso: string;
  includeCodeBased: boolean;
  note: string;
  totalPrompts: number;
}

export interface ArchitectPromptPackage {
  id: string;
  ownerId: string;
  architectId: string;
  episodeId: string;
  episodeNumber: number;
  episodeTitle: string;
  version: number;
  status: ArchitectWorkflowStatus;
  includeCodeBased: boolean;
  masterPrompt: ArchitectPromptItem;
  characterPrompts: ArchitectPromptItem[];
  scenePrompts: ArchitectPromptItem[];
  imagePrompts: ArchitectPromptItem[];
  videoPrompts: ArchitectPromptItem[];
  audioPrompts: ArchitectPromptItem[];
  codeBasedPrompts: ArchitectPromptItem[];
  executionOrder: string[];
  versionHistory?: PromptPackageVersionEntry[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoryArchitectPhaseStatuses {
  config: ArchitectWorkflowStatus;
  idea: ArchitectWorkflowStatus;
  episodes: ArchitectWorkflowStatus;
  screenplay: ArchitectWorkflowStatus;
  bible: ArchitectWorkflowStatus;
  prompts: ArchitectWorkflowStatus;
  guide: ArchitectWorkflowStatus;
}

export interface StoryArchitectProject {
  id: string;
  ownerId: string;
  title: string;
  linkedProjectId?: string;
  currentPhase: ArchitectPhaseId;
  phaseStatuses: StoryArchitectPhaseStatuses;
  config: StoryProjectConfig;
  currentIdea?: StoryIdeaVersion;
  ideaVersions: StoryIdeaVersion[];
  episodePlanVersion: number;
  episodePlanStatus: ArchitectWorkflowStatus;
  episodePlanHistory: EpisodePlanSnapshot[];
  worldBible: StoryWorldBible;
  createdAt?: unknown;
  updatedAt?: unknown;
}

/**
 * Phase 8 Handoff payload sent directly from AI Story Architect to Advanced Prompt Engineer
 * so zero data needs to be manually re-entered.
 */
export interface PromptEngineerHandoff {
  sourceLabel: string;
  architectId: string;
  architectTitle: string;
  episodeNumber?: number;
  episodeTitle?: string;
  contentType: PromptContentType;
  targetAi: TargetAiModel;
  generationMethod: GenerationMethod;
  language: 'fa' | 'en' | 'bilingual';
  initialPromptText?: string;
  userNotes: string;
  configPatch: Record<string, string | number | boolean>;
  createdAtMs: number;
}

export function createDefaultConfig(): StoryProjectConfig {
  return {
    format: 'tv_series',
    episodeCount: 6,
    episodeDurationMinutes: 25,
    totalDurationMinutes: 150,
    customDurationNote: '',
    genres: ['drama', 'mystery'],
    targetAudience: 'smart_suggest',
    storyAtmosphere: 'smart_suggest',
    timePeriod: 'smart_suggest',
    locationSetting: 'smart_suggest',
    narrativeTone: 'smart_suggest',
    visualStyle: 'smart_suggest',
    language: 'fa',
    endingType: 'smart_suggest',
    extraNotes: '',
  };
}

export function createEmptyWorldBible(): StoryWorldBible {
  return {
    characters: [],
    locations: [],
    worldRules: [],
    timelineEvents: [],
    majorEvents: [],
    consistencyWarnings: [],
  };
}

export function createDefaultPhaseStatuses(): StoryArchitectPhaseStatuses {
  return {
    config: 'DRAFT',
    idea: 'DRAFT',
    episodes: 'DRAFT',
    screenplay: 'DRAFT',
    bible: 'DRAFT',
    prompts: 'DRAFT',
    guide: 'DRAFT',
  };
}

export function isSingleUnitFormat(format: StoryFormatType): boolean {
  return format === 'feature_film' || format === 'animated_feature';
}

export function getFormatLabel(format: StoryFormatType): string {
  return STORY_FORMAT_OPTIONS.find((f) => f.value === format)?.labelFa || format;
}

export function getGenreLabelFa(genre: StoryGenreType): string {
  return STORY_GENRE_OPTIONS.find((g) => g.value === genre)?.labelFa || genre;
}

export function mapPromptItemToEngineerHandoff(params: {
  project: StoryArchitectProject;
  episode: ArchitectEpisode;
  item?: ArchitectPromptItem;
}): PromptEngineerHandoff {
  const { project, episode, item } = params;
  const charContext = project.worldBible.characters
    .slice(0, 6)
    .map((c) => `${c.name} (${c.role}): ظاهر: ${c.appearance} | پوشش: ${c.clothing}`)
    .join('\n');

  const sceneSummary = (episode.scenes || [])
    .slice(0, 6)
    .map((s) => `سکانس ${s.sceneNumber} (${s.sceneId} - ${s.location} / ${s.timeOfDay}): ${s.visualAction.slice(0, 180)}`)
    .join('\n');

  const category = item?.category || 'video';
  let contentType: PromptContentType = 'video';
  let generationMethod: GenerationMethod = 'ai_model';
  let targetAi: TargetAiModel = 'gemini';
  let language: 'fa' | 'en' | 'bilingual' = 'en';

  if (category === 'image' || category === 'scene') {
    contentType = 'image';
    targetAi = 'nano_banana';
    language = 'en';
  } else if (category === 'character') {
    contentType = 'character_design';
    targetAi = 'nano_banana';
    language = 'en';
  } else if (category === 'video') {
    contentType = 'video';
    targetAi = 'google_flow';
    language = 'en';
  } else if (category === 'audio') {
    contentType = 'audio';
    targetAi = 'gemini';
    language = project.config.language === 'en' ? 'en' : 'fa';
  } else if (category === 'code_based') {
    contentType = item?.title.includes('صدا') || item?.title.toLowerCase().includes('audio')
      ? 'audio'
      : item?.title.includes('تصویر') || item?.title.toLowerCase().includes('image')
        ? 'image'
        : 'video';
    generationMethod = 'code_based';
    targetAi = 'claude';
    language = 'en';
  } else if (category === 'master') {
    contentType = 'screenplay';
    targetAi = 'claude';
    language = project.config.language;
  }

  const destLower = (item?.targetDestination || '').toLowerCase();
  if (destLower.includes('claude')) targetAi = 'claude';
  else if (destLower.includes('chatgpt') || destLower.includes('gpt')) targetAi = 'chatgpt';
  else if (destLower.includes('flow')) targetAi = 'google_flow';
  else if (destLower.includes('nano')) targetAi = 'nano_banana';
  else if (destLower.includes('gemini')) targetAi = 'gemini';

  const userNotes = [
    `پروژه AI Story Architect: ${project.currentIdea?.title || project.title}`,
    `قسمت ${episode.episodeNumber}: ${episode.title} (${episode.durationMinutes} دقیقه)`,
    `خلاصه قسمت: ${episode.summary}`,
    `سبک بصری: ${project.config.visualStyle} | لحن: ${project.config.narrativeTone}`,
    charContext ? `شخصیت‌های انجیل داستان:\n${charContext}` : '',
    sceneSummary ? `سکانس‌های کلیدی قسمت:\n${sceneSummary}` : '',
    item ? `پرامپت انتخاب‌شده: ${item.title} (${item.targetDestination})` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const configPatch: Record<string, string | number | boolean> = {
    visualStyle: project.config.visualStyle !== 'smart_suggest' ? project.config.visualStyle : 'cinematic_realistic',
    characterConsistency: true,
  };
  if (item?.codeTools && item.codeTools.length > 0) {
    configPatch.preferredCodeTools = item.codeTools.join(', ');
  }
  if (contentType === 'image') {
    configPatch.aspectRatio = '16:9';
    configPatch.resolution = '4K';
    configPatch.subject = item?.title || episode.title;
  } else if (contentType === 'video') {
    configPatch.aspectRatio = '16:9';
    configPatch.fps = '24fps';
    configPatch.videoOutputFormat = 'mp4_h264';
    configPatch.shotCount = Math.max(1, Math.min(12, episode.scenes?.length || 4));
  }

  return {
    sourceLabel: item
      ? `انتقال از AI Story Architect · قسمت ${episode.episodeNumber} · ${item.title}`
      : `انتقال از AI Story Architect · قسمت ${episode.episodeNumber}: ${episode.title}`,
    architectId: project.id,
    architectTitle: project.currentIdea?.title || project.title,
    episodeNumber: episode.episodeNumber,
    episodeTitle: episode.title,
    contentType,
    targetAi,
    generationMethod,
    language,
    initialPromptText: item?.promptText,
    userNotes,
    configPatch,
    createdAtMs: Date.now(),
  };
}
