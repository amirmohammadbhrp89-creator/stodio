export type PromptContentType =
  | 'image'
  | 'video'
  | 'audio'
  | 'music'
  | 'story_script'
  | 'screenplay'
  | 'animation'
  | 'character_design'
  | 'environment_design'
  | 'advertisement'
  | 'social_media'
  | 'coding'
  | 'research'
  | 'general';

export type TargetAiModel =
  | 'claude'
  | 'gemini'
  | 'chatgpt'
  | 'google_flow'
  | 'nano_banana'
  | 'other'
  | 'custom';

export type GenerationMethod = 'code_based' | 'ai_model' | 'hybrid' | 'automatic';

export type PromptOutputLanguage = 'fa' | 'en' | 'bilingual';
export type PromptRefineMode = 'improve' | 'simplify' | 'specialize' | 'translate';

export interface SelectOption {
  value: string;
  label: string;
}

export interface PromptSceneItem {
  sceneTitle: string;
  prompt: string;
}

export interface PromptVersionEntry {
  version: number;
  prompt: string;
  targetAi: TargetAiModel;
  generationMethod?: GenerationMethod;
  savedAtIso: string;
  note: string;
}

export interface PromptRecord {
  id: string;
  ownerId: string;
  projectId?: string;
  episodeId?: string;
  title: string;
  contentType: PromptContentType;
  targetAi: TargetAiModel;
  generationMethod?: GenerationMethod;
  customTargetAi?: string;
  inputConfiguration: Record<string, string | number | boolean>;
  generatedPrompt: string;
  scenePrompts?: PromptSceneItem[];
  language: PromptOutputLanguage;
  version: number;
  versionHistory?: PromptVersionEntry[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PromptPreset {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  contentType: PromptContentType;
  targetAi: TargetAiModel;
  generationMethod?: GenerationMethod;
  inputConfiguration: Record<string, string | number | boolean>;
  isBuiltIn?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PromptEngineerClarification {
  question: string;
  reason: string;
  suggestedAnswer?: string;
}

export interface PromptEngineerResponse {
  ok: boolean;
  model: string;
  data: {
    generatedPrompt: string;
    usedSections: string[];
    missingClarifications: PromptEngineerClarification[];
    qualityNotes: string;
    scenePrompts?: PromptSceneItem[];
  };
}

export const CONTENT_TYPE_OPTIONS: Array<{
  id: PromptContentType;
  label: string;
  description: string;
  group: 'visual' | 'audio' | 'narrative' | 'business_tech';
}> = [
  { id: 'image', label: 'تولید تصویر', description: 'عکاسی، سینمایی، سه‌بعدی، پوستر و تصویرسازی', group: 'visual' },
  { id: 'video', label: 'تولید ویدئو', description: 'فیلم کوتاه، تیزر، مستند، سریال و موزیک‌ویدئو', group: 'visual' },
  { id: 'audio', label: 'تولید صدا', description: 'تبدیل متن به گفتار، نریشن، دیالوگ، دوبله و افکت', group: 'audio' },
  { id: 'music', label: 'تولید موسیقی', description: 'سبک، ژانر، سازبندی، BPM و ساختار قطعه', group: 'audio' },
  { id: 'animation', label: 'تولید انیمیشن', description: 'سکانس‌های سه‌بعدی، دوبعدی، انیمه و استاپ‌موشن', group: 'visual' },
  { id: 'story_script', label: 'داستان‌نویسی', description: 'پیرنگ، قوس شخصیتی و ساختار روایت', group: 'narrative' },
  { id: 'screenplay', label: 'فیلم‌نامه‌نویسی', description: 'هدینگ صحنه، اکشن بصری، دیالوگ و ریتم دراماتیک', group: 'narrative' },
  { id: 'character_design', label: 'طراحی شخصیت', description: 'کاراکتر شیت، ظاهر، لباس و حفظ انسجام', group: 'visual' },
  { id: 'environment_design', label: 'طراحی محیط', description: 'معماری، لوکیشن، اتمسفر و نورپردازی فضا', group: 'visual' },
  { id: 'advertisement', label: 'ساخت محتوای تبلیغاتی', description: 'کمپین، تیزر، قلاب فروش و پیام برند', group: 'business_tech' },
  { id: 'social_media', label: 'محتوای شبکه‌های اجتماعی', description: 'ریلز، شورتس، یوتیوب و کپشن حرفه‌ای', group: 'business_tech' },
  { id: 'coding', label: 'برنامه‌نویسی', description: 'معماری، پیاده‌سازی، دیباگ، اسکریپت و تست دقیق', group: 'business_tech' },
  { id: 'research', label: 'تحقیق و تحلیل', description: 'پژوهش ساختارمند، مقایسه و جمع‌بندی علمی', group: 'business_tech' },
  { id: 'general', label: 'درخواست عمومی', description: 'پرامپت چندمنظوره با ساختار مهندسی‌شده', group: 'business_tech' },
];

export const GENERATION_METHOD_OPTIONS: Array<{
  id: GenerationMethod;
  titleEn: string;
  labelFa: string;
  description: string;
}> = [
  {
    id: 'automatic',
    titleEn: 'Automatic',
    labelFa: 'انتخاب هوشمند (Automatic)',
    description: 'هوش مصنوعی بهترین روش (مدل هوش مصنوعی، کدنویسی یا ترکیبی) را متناسب با نیاز انتخاب می‌کند.',
  },
  {
    id: 'ai_model',
    titleEn: 'AI Model Based',
    labelFa: 'مبتنی بر مدل هوش مصنوعی',
    description: 'پرامپت مستقیم برای تولید محتوا توسط مدل‌های هوش مصنوعی مولد (متن، تصویر، ویدئو، صدا).',
  },
  {
    id: 'code_based',
    titleEn: 'Code-Based Generation',
    labelFa: 'تولید با کدنویسی واقعی',
    description: 'الزام به تولید کد کامل، قابل اجرا و ساخت فایل خروجی واقعی با ابزارهایی مانند Python، FFmpeg، OpenCV و SciPy.',
  },
  {
    id: 'hybrid',
    titleEn: 'Hybrid',
    labelFa: 'ترکیبی (هوش مصنوعی + کدنویسی)',
    description: 'ترکیب خروجی مدل‌های هوش مصنوعی با پایپ‌لاین کدنویسی برای مونتاژ، پردازش، رندر و اعتبارسنجی خروجی.',
  },
];

export const CODE_BASED_TOOLKIT_BY_TYPE: Record<
  string,
  { tools: string[]; summaryFa: string; honestyNoteFa: string }
> = {
  image: {
    tools: ['Python', 'Pillow (PIL)', 'OpenCV', 'NumPy', 'CairoSVG / Matplotlib'],
    summaryFa: 'مناسب برای ساخت تصاویر برنامه‌نویسی‌شده، ترکیب‌بندی، کاور، نمودار، واترمارک، فیلتر و پردازش تصویر.',
    honestyNoteFa:
      'توجه: کدنویسی به‌تنهایی جایگزین مدل تولید تصویر عصبی برای صحنه‌های عکاسی/سینمایی پیچیده نیست؛ مدل مقصد موظف است ابزار واقعی مناسب را انتخاب کند و محدودیت‌ها را صادقانه گزارش دهد.',
  },
  character_design: {
    tools: ['Python', 'Pillow (PIL)', 'OpenCV', 'NumPy'],
    summaryFa: 'مناسب برای چیدمان کاراکتر شیت، پالت رنگ، گرید مقایسه و پردازش تصاویر مرجع.',
    honestyNoteFa:
      'برای طراحی هنری چهره و فیگور از صفر، حالت ترکیبی (مدل تصویر + اسکریپت چیدمان شیت) نتیجه دقیق‌تری می‌دهد.',
  },
  environment_design: {
    tools: ['Python', 'Pillow (PIL)', 'OpenCV', 'NumPy'],
    summaryFa: 'مناسب برای لایه‌بندی پس‌زمینه، پارالاکس، اصلاح نور/رنگ و تولید نقشه‌های رویه‌ای.',
    honestyNoteFa:
      'برای کانسپت‌آرت پیچیده، کدنویسی به‌تنهایی جایگزین مدل مولد تصویر نیست و محدودیت‌ها باید شفاف بیان شوند.',
  },
  audio: {
    tools: ['Python', 'NumPy', 'SciPy', 'SoundFile', 'FFmpeg', 'موتورهای TTS واقعی (edge-tts / Piper / Coqui / Gemini TTS)'],
    summaryFa: 'مناسب برای سنتز سیگنال، افکت صوتی، میکس، نرمال‌سازی صدا و فراخوانی موتورهای واقعی تبدیل متن به گفتار.',
    honestyNoteFa:
      'توجه: کدنویسی خام به‌تنهایی صدای گفتار طبیعی انسانی تولید نمی‌کند و برای گفتار طبیعی باید از موتورهای TTS واقعی و قابل دسترس استفاده شود.',
  },
  music: {
    tools: ['Python', 'NumPy', 'SciPy', 'SoundFile', 'FFmpeg', 'MIDI / FluidSynth'],
    summaryFa: 'مناسب برای سنتز صداهای الکترونیک/امبینت، تولید فایل MIDI و رندر صوتی واقعی با SoundFont و FFmpeg.',
    honestyNoteFa:
      'برای اجرای ارکسترال زنده یا خوانندگی طبیعی، مدل مقصد باید محدودیت‌های سنتز کدی را صادقانه گزارش دهد.',
  },
  video: {
    tools: ['Python', 'FFmpeg', 'MoviePy', 'OpenCV', 'Pillow (PIL)'],
    summaryFa: 'مناسب برای مونتاژ فریم‌ها، موشن‌گرافیک، زیرنویس، ترنزیشن، کنترل دقیق FPS/رزولوشن/بیت‌ریت و ساخت فایل MP4/MOV واقعی.',
    honestyNoteFa:
      'توجه: برای تولید فوتیج فیلم‌برداری‌شده واقع‌گرایانه، کدنویسی جایگزین مدل ویدئوساز نیست اما در رندر، تدوین خودکار و خروجی فنی کاملاً دقیق عمل می‌کند.',
  },
  animation: {
    tools: ['Python', 'FFmpeg', 'MoviePy', 'OpenCV', 'Pillow (PIL)', 'Manim / Blender Python'],
    summaryFa: 'مناسب برای انیمیشن رویه‌ای، حرکت اشکال و دوربین، رندر فریم‌به‌فریم و تبدیل به ویدئوی استاندارد.',
    honestyNoteFa:
      'برای انیمیشن شخصیتی پیچیده سه‌بعدی، مدل مقصد باید ابزار دقیق (مثلاً Blender Python یا روش ترکیبی) و محدودیت‌ها را شفاف ذکر کند.',
  },
  default: {
    tools: ['Python 3.11+', 'TypeScript / Node.js', 'ابزارهای استاندارد CLI'],
    summaryFa: 'الزام به تولید کد کامل، ساختار فایل، وابستگی‌ها، راهنمای اجرا و بررسی خودکار خروجی واقعی.',
    honestyNoteFa:
      'مدل مقصد موظف است از کتابخانه‌های واقعی و مستند استفاده کرده و از تولید خروجی شبیه‌سازی‌شده یا شبه‌کد خودداری کند.',
  },
};

export const TARGET_AI_OPTIONS: Array<{
  id: TargetAiModel;
  label: string;
  formatHint: string;
}> = [
  { id: 'claude', label: 'Claude', formatHint: 'ساختار XML و بخش‌بندی دقیق با دستورالعمل‌های روشن' },
  { id: 'gemini', label: 'Gemini', formatHint: 'ساختار چندبخشی شفاف با زمینه و معیارهای کیفیت' },
  { id: 'chatgpt', label: 'ChatGPT', formatHint: 'نقش، هدف، محدودیت‌ها و قالب خروجی مرحله‌ای' },
  { id: 'google_flow', label: 'Google Flow', formatHint: 'صحنه‌پردازی سینمایی، زمان‌بندی حرکت و پیوستگی شات' },
  { id: 'nano_banana', label: 'Nano Banana', formatHint: 'توصیف بصری فشرده، سبک، لنز، نور و کادربندی دقیق' },
  { id: 'other', label: 'سایر ابزارها', formatHint: 'فرمت استاندارد و سازگار با اکثر ابزارهای هوش مصنوعی' },
  { id: 'custom', label: 'Custom', formatHint: 'تطبیق فرمت بر اساس نام ابزار یا مدل دلخواه شما' },
];

export const OUTPUT_LANGUAGE_OPTIONS: SelectOption[] = [
  { value: 'en', label: 'انگلیسی تخصصی (توصیه‌شده برای ابزارهای تصویر، ویدئو و کدنویسی)' },
  { value: 'fa', label: 'فارسی حرفه‌ای' },
  { value: 'bilingual', label: 'دوزبانه (خلاصه فارسی + پرامپت اصلی انگلیسی)' },
];

// ---------- Section 3: Image Options ----------
export const IMAGE_TYPE_OPTIONS: SelectOption[] = [
  { value: 'photorealistic', label: 'واقع‌گرایانه' },
  { value: 'cinematic_still', label: 'سینمایی' },
  { value: '3d_animation', label: 'سه‌بعدی' },
  { value: '2d_animation', label: 'دوبعدی' },
  { value: 'anime_art', label: 'انیمه' },
  { value: 'digital_painting', label: 'نقاشی دیجیتال' },
  { value: 'fantasy_art', label: 'فانتزی' },
  { value: 'commercial_ad', label: 'تبلیغاتی' },
  { value: 'portrait', label: 'پرتره' },
  { value: 'landscape', label: 'منظره' },
  { value: 'architecture_interior', label: 'معماری' },
  { value: 'product_photography', label: 'محصول' },
  { value: 'poster_design', label: 'پوستر' },
  { value: 'custom', label: 'سفارشی' },
];

export const IMAGE_ART_STYLE_OPTIONS: SelectOption[] = [
  { value: 'realistic', label: 'واقع‌گرایانه' },
  { value: 'cinematic', label: 'سینمایی' },
  { value: 'modern_3d_family', label: 'سه‌بعدی فانتزی نرم و گرم (انیمیشن مدرن)' },
  { value: 'poetic_watercolor', label: 'نقاشی آبرنگ لطیف و شاعرانه' },
  { value: 'detailed_modern_anime', label: 'انیمه مدرن پرجزئیات' },
  { value: 'cyberpunk', label: 'سایبرپانک' },
  { value: 'noir', label: 'نوآر' },
  { value: 'renaissance', label: 'رنسانس' },
  { value: 'minimal', label: 'مینیمال' },
  { value: 'cartoon', label: 'کارتونی' },
  { value: 'oil_painting', label: 'نقاشی رنگ روغن' },
  { value: 'comic_book', label: 'کمیک بوک' },
  { value: 'custom', label: 'سفارشی' },
];

export const ASPECT_RATIO_OPTIONS: SelectOption[] = [
  { value: '1:1', label: '1:1 (مربعی)' },
  { value: '16:9', label: '16:9 (سینمایی عریض)' },
  { value: '9:16', label: '9:16 (عمودی)' },
  { value: '4:3', label: '4:3 (کلاسیک)' },
  { value: '3:4', label: '3:4 (پرتره)' },
  { value: '21:9', label: '21:9 (اولتراواید سینمایی)' },
  { value: '2:3', label: '2:3 (پوستر استاندارد)' },
  { value: 'custom', label: 'سفارشی' },
];

export const RESOLUTION_OPTIONS: SelectOption[] = [
  { value: '720p', label: '720p (HD)' },
  { value: '1080p', label: '1080p (Full HD)' },
  { value: '2K', label: '2K' },
  { value: '4K', label: '4K' },
  { value: 'auto', label: 'تنظیم هوشمند و خودکار' },
  { value: 'custom', label: 'سفارشی' },
];

export const CAMERA_ANGLE_OPTIONS: SelectOption[] = [
  { value: 'eye_level', label: 'هم‌سطح چشم (Eye Level)' },
  { value: 'close_up', label: 'نمای نزدیک (Close-up)' },
  { value: 'medium_shot', label: 'نمای متوسط (Medium Shot)' },
  { value: 'wide_shot', label: 'نمای باز (Wide Shot)' },
  { value: 'extreme_wide', label: 'نمای خیلی باز (Extreme Wide)' },
  { value: 'high_angle', label: 'زاویه بالا (High Angle)' },
  { value: 'low_angle', label: 'زاویه پایین (Low Angle)' },
  { value: 'birds_eye', label: 'دید پرنده (Bird’s Eye)' },
  { value: 'dutch_angle', label: 'زاویه کج دراماتیک (Dutch Angle)' },
  { value: 'pov', label: 'نمای اول‌شخص (POV)' },
  { value: 'isometric', label: 'ایزومتریک (Isometric)' },
  { value: 'custom', label: 'سفارشی' },
];

export const LENS_TYPE_OPTIONS: SelectOption[] = [
  { value: '24mm_wide', label: '24mm واید (معماری و منظره)' },
  { value: '35mm_cinema', label: '35mm سینمایی (روایی و استاندارد)' },
  { value: '50mm_prime', label: '50mm پرایم (دید طبیعی انسان)' },
  { value: '85mm_portrait', label: '85mm پرتره (تفکیک سوژه عالی)' },
  { value: '135mm_telephoto', label: '135mm تله‌فوتو (فشردگی پس‌زمینه)' },
  { value: 'anamorphic', label: 'لنز آنامورفیک سینمایی (Anamorphic)' },
  { value: 'macro', label: 'لنز ماکرو (جزئیات بسیار نزدیک)' },
  { value: 'fisheye', label: 'فیش‌آی (Fisheye)' },
  { value: 'custom', label: 'سفارشی' },
];

export const CAMERA_DISTANCE_OPTIONS: SelectOption[] = [
  { value: 'extreme_close_up', label: 'بسیار نزدیک (Extreme Close-up)' },
  { value: 'close_up', label: 'نزدیک (Close-up)' },
  { value: 'medium_close_up', label: 'نزدیک متوسط (Medium Close-up)' },
  { value: 'medium_shot', label: 'متوسط (Medium Shot)' },
  { value: 'full_body', label: 'تمام‌قد (Full Shot)' },
  { value: 'long_wide', label: 'دور / نمای باز (Long Shot)' },
  { value: 'aerial_distant', label: 'بسیار دور / هوایی (Extreme Long)' },
  { value: 'custom', label: 'سفارشی' },
];

export const DEPTH_OF_FIELD_OPTIONS: SelectOption[] = [
  { value: 'shallow_bokeh', label: 'عمق میدان کم و بوکه قوی (f/1.4 - f/2)' },
  { value: 'moderate_cinematic', label: 'عمق میدان متوسط سینمایی (f/2.8 - f/4)' },
  { value: 'deep_sharp', label: 'عمق میدان عمیق و سراسر واضح (f/8 - f/11)' },
  { value: 'tilt_shift', label: 'افکت مینیاتوری (Tilt-Shift)' },
  { value: 'custom', label: 'سفارشی' },
];

export const LIGHTING_OPTIONS: SelectOption[] = [
  { value: 'cinematic', label: 'نور سینمایی (Cinematic)' },
  { value: 'natural_daylight', label: 'نور طبیعی روز' },
  { value: 'golden_hour', label: 'ساعت طلایی (Golden Hour)' },
  { value: 'neon', label: 'نور نئون' },
  { value: 'soft_studio', label: 'نور نرم استودیویی' },
  { value: 'dramatic_chiaroscuro', label: 'نور دراماتیک پرکنتراست' },
  { value: 'moonlight', label: 'شب و مهتاب' },
  { value: 'volumetric_fog', label: 'نور مه و حجم‌دار' },
  { value: 'backlight', label: 'ضدنور (Backlight)' },
  { value: 'custom', label: 'سفارشی' },
];

export const COLOR_PALETTE_OPTIONS: SelectOption[] = [
  { value: 'warm_gold', label: 'گرم و طلایی' },
  { value: 'cool_blue', label: 'سرد و آبی' },
  { value: 'teal_orange', label: 'تضاد سینمایی آبی‌نارنجی (Teal & Orange)' },
  { value: 'cyber_neon', label: 'نئون سایبری' },
  { value: 'soft_pastel', label: 'پاستلی نرم' },
  { value: 'dark_dramatic', label: 'تیره و دراماتیک' },
  { value: 'vibrant_energetic', label: 'رنگی پرانرژی' },
  { value: 'cinematic_bw', label: 'سیاه‌وسفید سینمایی' },
  { value: 'custom', label: 'سفارشی' },
];

// ---------- Section 4: Video & Animation Options ----------
export const VIDEO_TYPE_OPTIONS: SelectOption[] = [
  { value: 'short_film', label: 'فیلم کوتاه' },
  { value: 'feature_film', label: 'فیلم سینمایی' },
  { value: 'series', label: 'سریال' },
  { value: 'teaser', label: 'تیزر' },
  { value: 'commercial_ad', label: 'تبلیغاتی' },
  { value: 'animation', label: 'انیمیشن' },
  { value: 'documentary', label: 'مستند' },
  { value: 'music_video', label: 'موزیک‌ویدئو' },
  { value: 'educational', label: 'آموزشی' },
  { value: 'social_media', label: 'شبکه اجتماعی' },
  { value: 'custom', label: 'سفارشی' },
];

export const VIDEO_STYLE_OPTIONS: SelectOption[] = [
  { value: 'cinematic_realistic', label: 'واقع‌گرایانه سینمایی' },
  { value: 'modern_3d_animation', label: 'انیمیشن سه‌بعدی مدرن' },
  { value: 'classic_2d_animation', label: 'انیمیشن دوبعدی کلاسیک' },
  { value: 'cinematic_anime', label: 'انیمه سینمایی' },
  { value: 'stop_motion', label: 'استاپ‌موشن' },
  { value: 'cyberpunk', label: 'سایبرپانک' },
  { value: 'natural_documentary', label: 'مستند طبیعی' },
  { value: 'minimal_modern', label: 'مینیمال مدرن' },
  { value: 'dark_fantasy', label: 'فانتزی تاریک' },
  { value: 'colorful_comedy', label: 'کمدی رنگی' },
  { value: 'custom', label: 'سفارشی' },
];

export const VIDEO_DURATION_OPTIONS: SelectOption[] = [
  { value: '5s', label: '۵ ثانیه' },
  { value: '10s', label: '۱۰ ثانیه' },
  { value: '15s', label: '۱۵ ثانیه' },
  { value: '30s', label: '۳۰ ثانیه' },
  { value: '60s', label: '۶۰ ثانیه' },
  { value: 'multi_minute', label: 'چند دقیقه‌ای (چند سکانسی)' },
  { value: 'custom', label: 'سفارشی' },
];

export const VIDEO_FPS_OPTIONS: SelectOption[] = [
  { value: '24fps', label: '24 FPS (استاندارد سینمایی)' },
  { value: '25fps', label: '25 FPS (پخش تلویزیونی PAL)' },
  { value: '30fps', label: '30 FPS (استاندارد وب و شبکه‌های اجتماعی)' },
  { value: '60fps', label: '60 FPS (بسیار روان / اکشن)' },
  { value: '120fps', label: '120 FPS (اسلوموشن)' },
  { value: 'custom', label: 'سفارشی' },
];

export const VIDEO_OUTPUT_FORMAT_OPTIONS: SelectOption[] = [
  { value: 'mp4_h264', label: 'MP4 (H.264 — سازگار با همه دستگاه‌ها)' },
  { value: 'mp4_h265', label: 'MP4 (H.265 / HEVC — کیفیت بالا با حجم کمتر)' },
  { value: 'mov_prores', label: 'MOV (Apple ProRes — تدوین حرفه‌ای)' },
  { value: 'webm_vp9', label: 'WebM (VP9 — بهینه برای وب)' },
  { value: 'gif', label: 'GIF متحرک' },
  { value: 'custom', label: 'سفارشی' },
];

export const VIDEO_QUALITY_OPTIONS: SelectOption[] = [
  { value: 'web_standard', label: 'استاندارد وب (متعادل)' },
  { value: 'high_broadcast', label: 'کیفیت بالا (High / Broadcast)' },
  { value: 'cinematic_master', label: 'مستر سینمایی (Ultra / Low Compression)' },
  { value: 'custom', label: 'سفارشی' },
];

export const VIDEO_BITRATE_OPTIONS: SelectOption[] = [
  { value: 'auto', label: 'خودکار متناسب با رزولوشن' },
  { value: '8mbps', label: '8 Mbps (مناسب 1080p وب)' },
  { value: '16mbps', label: '16 Mbps (مناسب 1080p باکیفیت / 60fps)' },
  { value: '35mbps', label: '35 Mbps (مناسب 4K استاندارد)' },
  { value: '60mbps', label: '60+ Mbps (مستر 4K سینمایی)' },
  { value: 'custom', label: 'سفارشی' },
];

export const CAMERA_MOVEMENT_OPTIONS: SelectOption[] = [
  { value: 'static', label: 'ثابت (Static)' },
  { value: 'slow_push_in', label: 'حرکت آرام جلو (Push-in)' },
  { value: 'pull_back', label: 'عقب‌گرد (Pull-back)' },
  { value: 'pan', label: 'چرخش افقی (Pan)' },
  { value: 'tilt', label: 'چرخش عمودی (Tilt)' },
  { value: 'tracking_follow', label: 'دنبال کردن سوژه (Tracking)' },
  { value: 'drone_aerial', label: 'حرکت هوایی پهپاد (Drone)' },
  { value: 'orbit', label: 'چرخش دور سوژه (Orbit)' },
  { value: 'handheld', label: 'لرزش دستی طبیعی (Handheld)' },
  { value: 'fpv', label: 'نمای اول‌شخص (FPV)' },
  { value: 'crane', label: 'کرین سینمایی (Crane)' },
  { value: 'dolly_zoom', label: 'زوم دراماتیک (Dolly Zoom)' },
  { value: 'custom', label: 'سفارشی' },
];

export const VIDEO_AUDIO_OPTIONS: SelectOption[] = [
  { value: 'ambient', label: 'صدای محیطی طبیعی' },
  { value: 'dialogue', label: 'دیالوگ شخصیت‌ها' },
  { value: 'bgm', label: 'موسیقی پس‌زمینه' },
  { value: 'sfx', label: 'افکت‌های صوتی سینمایی' },
  { value: 'silent', label: 'بی‌صدا (فقط تصویر)' },
  { value: 'custom', label: 'سفارشی' },
];

// ---------- Section 5: Audio Options ----------
export const AUDIO_TYPE_OPTIONS: SelectOption[] = [
  { value: 'tts', label: 'تبدیل متن به گفتار' },
  { value: 'narrator', label: 'نریشن' },
  { value: 'character_dialogue', label: 'دیالوگ' },
  { value: 'dubbing', label: 'دوبله' },
  { value: 'podcast', label: 'پادکست' },
  { value: 'sfx', label: 'افکت صوتی' },
  { value: 'ambient', label: 'صدای محیط' },
  { value: 'custom', label: 'سفارشی' },
];

export const AUDIO_LANGUAGE_OPTIONS: SelectOption[] = [
  { value: 'fa', label: 'فارسی' },
  { value: 'en', label: 'انگلیسی' },
  { value: 'ar', label: 'عربی' },
  { value: 'tr', label: 'ترکی' },
  { value: 'other', label: 'سایر زبان‌ها' },
];

export const AUDIO_DELIVERY_OPTIONS: SelectOption[] = [
  { value: 'formal_news', label: 'رسمی و خبری' },
  { value: 'warm_conversational', label: 'صمیمی و محاوره‌ای' },
  { value: 'epic_cinematic', label: 'حماسی و سینمایی' },
  { value: 'deep_emotional', label: 'احساسی و عمیق' },
  { value: 'playful_kids', label: 'کودکانه و شاد' },
  { value: 'horror_mysterious', label: 'ترسناک و رازآلود' },
  { value: 'clear_educational', label: 'آموزشی و شمرده' },
  { value: 'energetic_promo', label: 'پرانرژی تبلیغاتی' },
  { value: 'custom', label: 'سفارشی' },
];

export const AUDIO_OUTPUT_FORMAT_OPTIONS: SelectOption[] = [
  { value: 'wav_48k', label: 'WAV (48kHz / 24-bit بی‌افت کیفیت)' },
  { value: 'wav_44k', label: 'WAV (44.1kHz / 16-bit استاندارد)' },
  { value: 'mp3_320', label: 'MP3 (320 kbps)' },
  { value: 'flac', label: 'FLAC (فشرده‌سازی بدون افت)' },
  { value: 'ogg', label: 'OGG / Opus (مناسب وب)' },
  { value: 'aac_m4a', label: 'AAC / M4A' },
  { value: 'custom', label: 'سفارشی' },
];

// ---------- Section 6: Music Options ----------
export const MUSIC_STYLE_OPTIONS: SelectOption[] = [
  { value: 'orchestral_cinematic', label: 'ارکسترال سینمایی' },
  { value: 'electronic_synthwave', label: 'الکترونیک و سینث‌ویو' },
  { value: 'ambient_relaxing', label: 'امبینت آرامش‌بخش' },
  { value: 'epic_action', label: 'حماسی و اکشن' },
  { value: 'lofi', label: 'لوفای (Lo-Fi)' },
  { value: 'classical_piano_strings', label: 'کلاسیک پیانو و زهی' },
  { value: 'modern_pop_rock', label: 'پاپ و راک مدرن' },
  { value: 'eastern_traditional', label: 'سنتی و الهام‌گرفته از موسیقی شرقی' },
  { value: 'suspense_mysterious', label: 'تعلیق و مرموز' },
  { value: 'custom', label: 'سفارشی' },
];

export const MUSIC_GENRE_OPTIONS: SelectOption[] = [
  { value: 'film_score', label: 'موسیقی متن فیلم (Film Score)' },
  { value: 'electronic', label: 'الکترونیک' },
  { value: 'classical', label: 'کلاسیک' },
  { value: 'ambient', label: 'امبینت / فضاسازی' },
  { value: 'pop', label: 'پاپ' },
  { value: 'rock', label: 'راک' },
  { value: 'jazz', label: 'جاز' },
  { value: 'persian_eastern', label: 'سنتی / ایرانی و شرقی' },
  { value: 'hiphop_beats', label: 'هیپ‌هاپ / بیت مدرن' },
  { value: 'trailer_epic', label: 'تریلر حماسی' },
  { value: 'custom', label: 'سفارشی' },
];

// ---------- Story & Screenplay Options ----------
export const STORY_GENRE_OPTIONS: SelectOption[] = [
  { value: 'drama', label: 'درام' },
  { value: 'comedy', label: 'کمدی' },
  { value: 'fantasy', label: 'فانتزی' },
  { value: 'scifi', label: 'علمی‌تخیلی' },
  { value: 'adventure', label: 'ماجراجویی' },
  { value: 'mystery', label: 'معمایی' },
  { value: 'family_kids', label: 'خانوادگی و کودک' },
  { value: 'historical', label: 'تاریخی' },
  { value: 'action', label: 'اکشن' },
  { value: 'mild_horror_suspense', label: 'وحشت ملایم و تعلیق' },
  { value: 'hybrid', label: 'ترکیبی (Hybrid)' },
];

// ---------- Built-in Presets (12 Studio + 2 Code-Based) ----------
export const BUILT_IN_PRESETS: PromptPreset[] = [
  {
    id: 'preset_cinematic_image',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'تصویر سینمایی',
    description: 'کادر سینمایی با لنز ۳۵ میلی‌متری، عمق میدان کنترل‌شده و نورپردازی حرفه‌ای',
    contentType: 'image',
    targetAi: 'nano_banana',
    generationMethod: 'ai_model',
    inputConfiguration: {
      imageType: 'cinematic_still',
      subject: 'قهرمان داستان در لحظه‌ای سرنوشت‌ساز در دل صحنه',
      artStyle: 'cinematic',
      aspectRatio: '16:9',
      resolution: '4K',
      cameraAngle: 'medium_shot',
      lensType: '35mm_cinema',
      cameraDistance: 'medium_shot',
      depthOfField: 'shallow_bokeh',
      lighting: 'cinematic',
      colorPalette: 'teal_orange',
      textInImage: 'no',
      negativeElements: 'blurry, low quality, distorted anatomy, watermark, extra limbs',
    },
  },
  {
    id: 'preset_product_photo',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'عکاسی محصول حرفه‌ای',
    description: 'نورپردازی استودیویی دقیق و ترکیب‌بندی لوکس برای معرفی محصول',
    contentType: 'image',
    targetAi: 'gemini',
    generationMethod: 'ai_model',
    inputConfiguration: {
      imageType: 'product_photography',
      subject: 'بطری یا محصول لوکس روی سطح سنگی مینیمال با انعکاس ظریف',
      artStyle: 'realistic',
      aspectRatio: '4:3',
      resolution: '4K',
      cameraAngle: 'close_up',
      lensType: '85mm_portrait',
      cameraDistance: 'close_up',
      depthOfField: 'shallow_bokeh',
      lighting: 'soft_studio',
      colorPalette: 'warm_gold',
      composition: 'Centered hero product with clean negative space and macro surface texture',
      textInImage: 'no',
      negativeElements: 'cluttered background, harsh reflections, cheap plastic look, text artifacts',
    },
  },
  {
    id: 'preset_instagram_reel',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'ریلز اینستاگرام',
    description: 'ساختار عمودی ۹:۱۶ با قلاب ۳ ثانیه اول و ریتم سریع',
    contentType: 'social_media',
    targetAi: 'chatgpt',
    generationMethod: 'ai_model',
    inputConfiguration: {
      platform: 'Instagram Reels',
      format: 'ویدیوی عمودی ۱۵ تا ۳۰ ثانیه‌ای با قلاب بصری و متنی',
      topic: 'معرفی پشت‌صحنه تولید انیمیشن یا یک نکته خلاقانه سریع',
      hookStyle: 'قلاب کنجکاوکننده در ۲ ثانیه اول + برش سریع',
      targetAudience: 'خالقان محتوا و علاقه‌مندان هنر دیجیتال',
      cta: 'ذخیره و اشتراک‌گذاری پست',
      aspectRatio: '9:16',
    },
  },
  {
    id: 'preset_youtube_video',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'ویدئو یوتیوب',
    description: 'ویدئوی استاندارد ۱۶:۹ با 30fps، فرمت MP4 و ساختار روایی جذاب',
    contentType: 'video',
    targetAi: 'google_flow',
    generationMethod: 'ai_model',
    inputConfiguration: {
      videoType: 'social_media',
      visualStyle: 'cinematic_realistic',
      duration: '30s',
      aspectRatio: '16:9',
      resolution: '1080p',
      fps: '30fps',
      outputFormat: 'mp4_h264',
      qualityPreset: 'high_broadcast',
      bitrate: '16mbps',
      cameraMovement: 'slow_push_in',
      subjectMotion: 'حرکت روان سوژه اصلی همراه با تغییر ظریف فضا',
      audioPreference: 'bgm',
    },
  },
  {
    id: 'preset_short_film',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'فیلم کوتاه',
    description: 'پرامپت سکانس فیلم کوتاه 24fps با تمرکز بر اتمسفر، حرکت دوربین و تداوم حسی',
    contentType: 'video',
    targetAi: 'google_flow',
    generationMethod: 'ai_model',
    inputConfiguration: {
      videoType: 'short_film',
      visualStyle: 'cinematic_realistic',
      duration: '15s',
      aspectRatio: '21:9',
      resolution: '4K',
      fps: '24fps',
      outputFormat: 'mov_prores',
      qualityPreset: 'cinematic_master',
      bitrate: '60mbps',
      cameraMovement: 'tracking_follow',
      lighting: 'golden_hour',
      colorPalette: 'teal_orange',
      audioPreference: 'ambient',
      multiSceneMode: 'coherent_multi',
      shotCount: 3,
      multiSceneCount: 3,
    },
  },
  {
    id: 'preset_3d_animation',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'انیمیشن سه‌بعدی',
    description: 'انیمیشن سه‌بعدی مدرن با نورپردازی حجمی و پیوستگی کاراکتر',
    contentType: 'animation',
    targetAi: 'google_flow',
    generationMethod: 'ai_model',
    inputConfiguration: {
      videoType: 'animation',
      visualStyle: 'modern_3d_animation',
      duration: '10s',
      aspectRatio: '16:9',
      resolution: '2K',
      fps: '24fps',
      outputFormat: 'mp4_h264',
      cameraMovement: 'orbit',
      lighting: 'volumetric_fog',
      consistencyCharacters: 'حفظ چهره، تناسب بدن و حالت بیان کاراکتر در کل شات',
      consistencyPalette: 'پالت گرم با کنتراست ملایم سینمایی',
    },
  },
  {
    id: 'preset_character_design',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'طراحی شخصیت',
    description: 'طراحی جامع شخصیت با جزییات چهره، پوشش، حالت بدنی و انسجام مرجع',
    contentType: 'character_design',
    targetAi: 'nano_banana',
    generationMethod: 'ai_model',
    inputConfiguration: {
      characterName: 'کاراکتر اصلی',
      characterRole: 'قهرمان داستان',
      artStyle: 'modern_3d_family',
      sheetLayout: 'نماهای سه‌جهته (روبه‌رو، سه‌رخ، نیم‌رخ) با پس‌زمینه خنثی',
      appearanceTraits: 'چهره رسا، جزئیات دقیق چشم‌ها و فرم مو متمایز',
      outfitDetails: 'لباس لایه‌لایه با بافت پارچه و رنگ شاخص شخصیت',
      personalityMood: 'مصمم، کنجکاو و پرانرژی',
    },
  },
  {
    id: 'preset_environment_art',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'طراحی محیط',
    description: 'کانسپت آرت لوکیشن با عمق پرسپکتیو و اتمسفر صحنه',
    contentType: 'environment_design',
    targetAi: 'gemini',
    generationMethod: 'ai_model',
    inputConfiguration: {
      locationType: 'فضای شهری یا طبیعی خیال‌انگیز',
      timePeriod: 'معاصر / فانتزی نزدیک',
      artStyle: 'cinematic',
      aspectRatio: '16:9',
      lighting: 'volumetric_fog',
      atmosphere: 'پرزرق‌وبرق و مه‌آلود با عمق لایه‌لایه پیش‌زمینه و پس‌زمینه',
    },
  },
  {
    id: 'preset_movie_poster',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'پوستر فیلم',
    description: 'پوستر عمودی ۲:۳ با ترکیب‌بندی دراماتیک و جایگاه مناسب عنوان',
    contentType: 'image',
    targetAi: 'nano_banana',
    generationMethod: 'ai_model',
    inputConfiguration: {
      imageType: 'poster_design',
      subject: 'شخصیت اصلی در پیش‌زمینه با افق اسرارآمیز شهر در پس‌زمینه',
      artStyle: 'cinematic',
      aspectRatio: '2:3',
      resolution: '4K',
      cameraAngle: 'low_angle',
      lensType: '35mm_cinema',
      lighting: 'dramatic_chiaroscuro',
      colorPalette: 'dark_dramatic',
      composition: 'Theatrical key art composition with upper/lower negative space reserved for title typography',
      textInImage: 'no',
    },
  },
  {
    id: 'preset_pro_screenplay',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'فیلم‌نامه حرفه‌ای',
    description: 'ساختار فیلم‌نامه استاندارد با هدینگ صحنه، اکشن بصری و دیالوگ طبیعی',
    contentType: 'screenplay',
    targetAi: 'claude',
    generationMethod: 'ai_model',
    inputConfiguration: {
      genre: 'drama',
      storyStructure: 'three_act',
      actCount: 3,
      sceneCount: 6,
      dialogueDensity: 'balanced',
      narrativeTone: 'سینمایی، پرکشش و شخصیت‌محور',
      pov: 'third_limited',
      endingType: 'twist',
    },
  },
  {
    id: 'preset_documentary',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'مستند',
    description: 'مستند رئال با نور طبیعی، نریشن دقیق و حرکت دوربین آرام',
    contentType: 'video',
    targetAi: 'gemini',
    generationMethod: 'ai_model',
    inputConfiguration: {
      videoType: 'documentary',
      visualStyle: 'natural_documentary',
      duration: '30s',
      aspectRatio: '16:9',
      resolution: '4K',
      fps: '25fps',
      outputFormat: 'mp4_h264',
      cameraMovement: 'handheld',
      lighting: 'natural_daylight',
      audioPreference: 'ambient',
    },
  },
  {
    id: 'preset_commercial_ad',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'تبلیغ تجاری',
    description: 'تیزر تبلیغاتی با قلاب قوی، نمایش ارزش محصول و دعوت به اقدام شفاف',
    contentType: 'advertisement',
    targetAi: 'chatgpt',
    generationMethod: 'ai_model',
    inputConfiguration: {
      brandOrProduct: 'برند / محصول خلاقانه',
      adGoal: 'افزایش آگاهی از برند و ترغیب به خرید',
      targetAudience: 'مخاطبان جوان و حرفه‌ای',
      keyBenefit: 'کیفیت متمایز و صرفه‌جویی در زمان',
      tone: 'پرانرژی، مدرن و قابل اعتماد',
      duration: '15s',
      cta: 'همین حالا تجربه کنید',
    },
  },
  {
    id: 'preset_code_video_pipeline',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'ساخت ویدئو با کد (Python + FFmpeg)',
    description: 'پایپ‌لاین کدنویسی واقعی برای رندر ویدئوی MP4 با MoviePy، OpenCV و FFmpeg همراه با اعتبارسنجی فایل خروجی',
    contentType: 'video',
    targetAi: 'claude',
    generationMethod: 'code_based',
    inputConfiguration: {
      videoType: 'teaser',
      visualStyle: 'minimal_modern',
      duration: '10s',
      aspectRatio: '16:9',
      resolution: '1080p',
      fps: '30fps',
      outputFormat: 'mp4_h264',
      qualityPreset: 'high_broadcast',
      bitrate: '16mbps',
      preferredCodeTools: 'Python 3.11, FFmpeg, MoviePy, OpenCV, Pillow',
      subjectMotion: 'موشن‌گرافیک عنوان و انیمیشن ذرات نور روی پس‌زمینه تیره سینمایی',
    },
  },
  {
    id: 'preset_code_audio_synth',
    ownerId: 'system',
    isBuiltIn: true,
    title: 'تولید صدا و TTS با کد (Python + FFmpeg)',
    description: 'اسکریپت اجرایی پایتون با SciPy، SoundFile، FFmpeg و موتور TTS واقعی برای تولید و بررسی فایل WAV',
    contentType: 'audio',
    targetAi: 'chatgpt',
    generationMethod: 'code_based',
    inputConfiguration: {
      audioType: 'narrator',
      voiceLanguage: 'fa',
      deliveryStyle: 'epic_cinematic',
      audioOutputFormat: 'wav_48k',
      duration: '15s',
      persianDiacriticsGuidance: true,
      preferredCodeTools: 'Python, NumPy, SciPy, SoundFile, FFmpeg, edge-tts',
    },
  },
];

export function getContentTypeLabel(type: PromptContentType): string {
  return CONTENT_TYPE_OPTIONS.find((item) => item.id === type)?.label || type;
}

export function getTargetAiLabel(ai: TargetAiModel, customName?: string): string {
  if (ai === 'custom' && customName?.trim()) return customName.trim();
  return TARGET_AI_OPTIONS.find((item) => item.id === ai)?.label || ai;
}

export function getGenerationMethodLabel(method?: GenerationMethod): string {
  if (!method) return 'انتخاب هوشمند (Automatic)';
  return GENERATION_METHOD_OPTIONS.find((item) => item.id === method)?.labelFa || method;
}
