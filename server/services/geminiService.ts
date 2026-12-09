import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

export type Modality = 'text' | 'image' | 'video' | 'audio' | 'music';

export interface ProviderCapabilityStatus {
  modality: Modality;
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

const ALLOWED_FREE_TEXT_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
]);

const ALLOWED_TTS_MODELS = new Set([
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isPaidMediaEnabled(): boolean {
  return process.env.ENABLE_PAID_MEDIA_MODELS === 'true';
}

export function resolveSafeTextModel(requestedModel?: string): string {
  const envDefault = process.env.GEMINI_TEXT_MODEL?.trim();
  const candidate = requestedModel?.trim() || envDefault || 'gemini-4-hydrogen';
  if (ALLOWED_FREE_TEXT_MODELS.has(candidate)) {
    return candidate;
  }
  return 'gemini-4-hydrogen';
}

export function getProvidersMatrix(): ProviderCapabilityStatus[] {
  const hasKey = Boolean(getGeminiClient());
  const paidMedia = isPaidMediaEnabled();

  return [
    {
      modality: 'text',
      providerId: 'google-gemini-text',
      providerNameFa: 'هوش مصنوعی متن، داستان و فیلم‌نامه (Gemini)',
      defaultModel: resolveSafeTextModel(),
      availableModels: [
        { id: 'gemini-4-hydrogen', labelFa: 'Gemini 4 Hydrogen (پیش‌فرض رایگان)', requiresPaidKey: false, supported: true },
        { id: 'gemini-3.1-flash-lite', labelFa: 'Gemini 3.1 Flash Lite (سریع)', requiresPaidKey: false, supported: true },
        { id: 'gemini-4-argon', labelFa: 'Gemini 4 Argon (استدلال پیشرفته)', requiresPaidKey: true, supported: paidMedia },
      ],
      configured: hasKey,
      requiresPaidKey: false,
      status: hasKey ? 'ready' : 'unconfigured',
      messageFa: hasKey
        ? 'متصل به Gemini API سمت سرور و آماده تولید داستان، فیلم‌نامه، دیالوگ و دستیار استودیو.'
        : 'کلید GEMINI_API_KEY در تنظیمات محیطی سرور پیکربندی نشده است.',
    },
    {
      modality: 'audio',
      providerId: 'google-gemini-tts',
      providerNameFa: 'تولید گفتار و دوبله (Gemini TTS)',
      defaultModel: 'gemini-3.8-flash-lite-tts',
      availableModels: [
        { id: 'gemini-3.8-flash-lite-tts', labelFa: 'Gemini 3.8 Flash Lite TTS', requiresPaidKey: false, supported: true },
        { id: 'gemini-3.8-flash-tts', labelFa: 'Gemini 3.8 Flash TTS (دیالوگ دونفره)', requiresPaidKey: false, supported: true },
      ],
      configured: hasKey,
      requiresPaidKey: false,
      status: hasKey ? 'ready' : 'unconfigured',
      messageFa: hasKey
        ? 'آداپتور تبدیل متن به گفتار (WAV) آماده است. در صورت محدودیت کوتا یا زبان، وضعیت واقعی گزارش می‌شود.'
        : 'نیازمند تنظیم GEMINI_API_KEY در سرور است.',
    },
    {
      modality: 'image',
      providerId: 'google-gemini-image-adapter',
      providerNameFa: 'تولید تصویر استوری‌بورد و کاراکتر',
      defaultModel: 'gemini-3.1-flash-lite-image',
      availableModels: [
        { id: 'gemini-3.1-flash-lite-image', labelFa: 'Gemini 3.1 Flash Lite Image', requiresPaidKey: true, supported: paidMedia },
        { id: 'gemini-nano-banana-2.1', labelFa: 'Nano Banana 2.1 (کیفیت بالا)', requiresPaidKey: true, supported: paidMedia },
      ],
      configured: hasKey && paidMedia,
      requiresPaidKey: true,
      status: !hasKey ? 'unconfigured' : paidMedia ? 'ready' : 'paid_key_required',
      messageFa: paidMedia && hasKey
        ? 'آداپتور تولید تصویر فعال است.'
        : 'برای رعایت سیاست بدون هزینه، مدل‌های تولید تصویر (نیازمند کلید پولی) به صورت خودکار غیرفعال هستند. می‌توانید تصاویر مرجع خود را در استوری‌بورد و استودیو آپلود یا لینک کنید.',
    },
    {
      modality: 'video',
      providerId: 'google-omni-video-adapter',
      providerNameFa: 'تولید ویدیو و انیمیشن (Omni / Veo)',
      defaultModel: 'gemini-omni-1.2-flash',
      availableModels: [
        { id: 'gemini-omni-1.2-flash', labelFa: 'Gemini Omni 1.2 Flash (Interactions API)', requiresPaidKey: true, supported: paidMedia },
      ],
      configured: hasKey && paidMedia,
      requiresPaidKey: true,
      status: !hasKey ? 'unconfigured' : paidMedia ? 'ready' : 'paid_key_required',
      messageFa: paidMedia && hasKey
        ? 'آداپتور تولید ویدیو فعال است.'
        : 'مدل تولید ویدیو نیازمند کلید API پولی و فعال‌سازی صریح است. آداپتور آماده اتصال بوده و خروجی جعلی تولید نمی‌شود.',
    },
    {
      modality: 'music',
      providerId: 'google-lyria-music-adapter',
      providerNameFa: 'تولید موسیقی متن (Lyria)',
      defaultModel: 'lyria-3-clip-preview',
      availableModels: [
        { id: 'lyria-3-clip-preview', labelFa: 'Lyria 3 Clip (۳۰ ثانیه)', requiresPaidKey: true, supported: paidMedia },
        { id: 'lyria-3-pro-preview', labelFa: 'Lyria 3 Pro (قطعه کامل)', requiresPaidKey: true, supported: paidMedia },
      ],
      configured: hasKey && paidMedia,
      requiresPaidKey: true,
      status: !hasKey ? 'unconfigured' : paidMedia ? 'ready' : 'paid_key_required',
      messageFa: paidMedia && hasKey
        ? 'آداپتور موسیقی Lyria فعال است.'
        : 'تولید موسیقی Lyria نیازمند کلید پولی است. می‌توانید فایل صوتی یا لینک موسیقی را مستقیماً به کتابخانه رسانه و تایم‌لاین اضافه کنید.',
    },
  ];
}

export function parseGeminiJson<T = Record<string, unknown>>(rawText: string, fallback?: T): T {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    if (fallback !== undefined) return fallback;
    throw new Error('EMPTY_JSON_RESPONSE');
  }

  // Strip optional markdown ```json ... ``` code fences returned by models
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(unfenced) as T;
  } catch {
    const firstBrace = unfenced.indexOf('{');
    const lastBrace = unfenced.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(unfenced.slice(firstBrace, lastBrace + 1)) as T;
    }
    const firstBracket = unfenced.indexOf('[');
    const lastBracket = unfenced.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      return JSON.parse(unfenced.slice(firstBracket, lastBracket + 1)) as T;
    }
    throw new Error('INVALID_GEMINI_JSON');
  }
}

export function mapGeminiError(err: unknown): { statusCode: number; error: string; messageFa: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();

  if (
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid')
  ) {
    return {
      statusCode: 403,
      error: 'GEMINI_AUTH_ERROR',
      messageFa: 'کلید Gemini API نامعتبر است یا دسترسی لازم را ندارد. وضعیت کلید را در Settings > Secrets بررسی کنید.',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      statusCode: 429,
      error: 'GEMINI_QUOTA_EXCEEDED',
      messageFa: 'سهمیه یا نرخ مجاز درخواست‌های Gemini موقتاً تکمیل شده است. لطفاً کمی بعد دوباره تلاش کنید.',
    };
  }
  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      statusCode: 404,
      error: 'GEMINI_MODEL_NOT_FOUND',
      messageFa: 'شناسه مدل انتخاب‌شده در دسترس نیست. لطفاً مدل پیش‌فرض (gemini-4-hydrogen) را انتخاب کنید.',
    };
  }
  if (lower.includes('invalid_gemini_json') || lower.includes('empty_json_response')) {
    return {
      statusCode: 502,
      error: 'GEMINI_PARSE_ERROR',
      messageFa: 'پاسخ ساختاری مدل هوش مصنوعی ناقص یا غیرقابل تجزیه بود. لطفاً دوباره تلاش کنید.',
    };
  }
  if (lower.includes('400') || lower.includes('invalid_argument')) {
    return {
      statusCode: 400,
      error: 'GEMINI_BAD_REQUEST',
      messageFa: 'درخواست ارسالی توسط سرویس هوش مصنوعی پذیرفته نشد. لطفاً ورودی‌ها را بررسی کرده و مجدداً تلاش کنید.',
    };
  }
  return {
    statusCode: 502,
    error: 'GEMINI_UPSTREAM_ERROR',
    messageFa: `خطا در ارتباط با سرویس هوش مصنوعی: ${msg.slice(0, 180)}`,
  };
}

export async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient = msg.includes('503') || msg.includes('500') || msg.includes('timeout') || msg.includes('econnreset');
      if (!isTransient || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

export interface StoryGenerationInput {
  mode: 'concepts' | 'synopsis' | 'full_story' | 'screenplay' | 'scene_breakdown' | 'character_suggestions' | 'episode_structure';
  idea: string;
  projectTitle: string;
  genre: string;
  visualStyle: string;
  language: 'fa' | 'en';
  tone: string;
  targetAudience: string;
  durationMinutes: number;
  sceneCount: number;
  existingSynopsis?: string;
  existingStory?: string;
  model?: string;
}

export async function generateStoryContent(input: StoryGenerationInput) {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false as const,
      statusCode: 503,
      error: 'GEMINI_NOT_CONFIGURED',
      messageFa: 'کلید GEMINI_API_KEY روی سرور تنظیم نشده است. لطفاً در بخش Secrets محیط اجرا کلید معتبر اضافه کنید.',
    };
  }

  const model = resolveSafeTextModel(input.model);
  const langLabel = input.language === 'fa' ? 'Persian (Farsi)' : 'English';

  const systemInstruction = [
    'You are a senior screenwriter, story architect, and animation director for STORY PIXEL AI.',
    `Output creative narrative content in ${langLabel}, unless generating imagePrompt/videoPrompt fields which should be clear cinematic English prompts optimized for visual generators.`,
    'Respect genre, target audience, visual style, and tone faithfully.',
    'Do not use markdown code fences around JSON output when structured JSON is requested.',
  ].join(' ');

  try {
    if (input.mode === 'scene_breakdown') {
      const prompt = `Create a structured ${input.sceneCount}-scene breakdown for project "${input.projectTitle}".
Genre: ${input.genre} | Visual Style: ${input.visualStyle} | Tone: ${input.tone} | Audience: ${input.targetAudience} | Duration: ${input.durationMinutes} min.
Idea: ${input.idea}
${input.existingSynopsis ? `Synopsis: ${input.existingSynopsis}` : ''}
${input.existingStory ? `Story context: ${input.existingStory.slice(0, 4000)}` : ''}
Return exactly ${input.sceneCount} scenes with Persian titles/descriptions/dialogue/narration (if language is fa) and English visual imagePrompt/videoPrompt.`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                scenes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      sceneNumber: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      location: { type: Type.STRING },
                      timeOfDay: { type: Type.STRING },
                      cameraAngle: { type: Type.STRING },
                      cameraMovement: { type: Type.STRING },
                      lighting: { type: Type.STRING },
                      atmosphere: { type: Type.STRING },
                      dialogue: { type: Type.STRING },
                      narration: { type: Type.STRING },
                      durationSeconds: { type: Type.INTEGER },
                      imagePrompt: { type: Type.STRING },
                      videoPrompt: { type: Type.STRING },
                    },
                    required: ['sceneNumber', 'title', 'description', 'location', 'timeOfDay', 'durationSeconds', 'imagePrompt', 'videoPrompt'],
                  },
                },
              },
              required: ['scenes'],
            },
          },
        })
      );

      const parsed = parseGeminiJson(response.text ?? '', { scenes: [] });
      return { ok: true as const, model, data: parsed };
    }

    if (input.mode === 'character_suggestions') {
      const prompt = `Suggest 3 to 5 memorable animated characters for "${input.projectTitle}".
Genre: ${input.genre} | Visual Style: ${input.visualStyle} | Tone: ${input.tone} | Audience: ${input.targetAudience}.
Idea: ${input.idea}
${input.existingSynopsis ? `Synopsis: ${input.existingSynopsis}` : ''}
Include appearanceDescription, clothing, and an English consistencyAnchorPrompt suitable for character reference workflows.`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                characters: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      role: { type: Type.STRING },
                      ageRange: { type: Type.STRING },
                      description: { type: Type.STRING },
                      personality: { type: Type.STRING },
                      appearanceDescription: { type: Type.STRING },
                      clothing: { type: Type.STRING },
                      voiceDescription: { type: Type.STRING },
                      consistencyAnchorPrompt: { type: Type.STRING },
                    },
                    required: ['name', 'role', 'description', 'personality', 'appearanceDescription', 'clothing', 'voiceDescription', 'consistencyAnchorPrompt'],
                  },
                },
              },
              required: ['characters'],
            },
          },
        })
      );

      const parsed = parseGeminiJson(response.text ?? '', { characters: [] });
      return { ok: true as const, model, data: parsed };
    }

    const modePrompts: Record<string, string> = {
      concepts: `Develop 3 distinct, compelling story concepts based on this idea: "${input.idea}". Include logline, central conflict, and visual hook for each concept.`,
      synopsis: `Write a cohesive, dramatic synopsis (خلاصه داستان) for "${input.projectTitle}" based on: "${input.idea}". Genre: ${input.genre}, Tone: ${input.tone}, Target Audience: ${input.targetAudience}, Duration: ${input.durationMinutes} minutes.`,
      full_story: `Write a rich, cinematic full narrative story (داستان کامل) for "${input.projectTitle}".\nIdea: ${input.idea}\n${input.existingSynopsis ? `Synopsis: ${input.existingSynopsis}` : ''}`,
      screenplay: `Write a properly formatted animation screenplay (فیلم‌نامه کامل با هدینگ صحنه، اکشن، دیالوگ و نریشن) with approximately ${input.sceneCount} scenes.\nIdea: ${input.idea}\n${input.existingSynopsis ? `Synopsis: ${input.existingSynopsis}` : ''}\n${input.existingStory ? `Full Story: ${input.existingStory.slice(0, 5000)}` : ''}`,
      episode_structure: `Design an episode/season breakdown structure for "${input.projectTitle}" (${input.durationMinutes} min target per unit) with clear narrative arcs per episode.\nIdea: ${input.idea}\n${input.existingSynopsis ? `Synopsis: ${input.existingSynopsis}` : ''}`,
    };

    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: modePrompts[input.mode] || modePrompts.concepts,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );

    return {
      ok: true as const,
      model,
      data: { text: (response.text ?? '').trim() },
    };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false as const, ...mapped };
  }
}

export async function runContextAssistant(params: {
  message: string;
  projectContext: {
    title: string;
    genre: string;
    visualStyle: string;
    status: string;
    charactersSummary: string;
    scenesSummary: string;
    activeSceneText?: string;
  };
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  model?: string;
}) {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false as const,
      statusCode: 503,
      error: 'GEMINI_NOT_CONFIGURED',
      messageFa: 'کلید GEMINI_API_KEY روی سرور تنظیم نشده است.',
    };
  }

  const model = resolveSafeTextModel(params.model);
  const systemInstruction = `شما دستیار هوشمند کارگردانی و فیلم‌نامه‌نویسی در استودیوی STORY PIXEL AI هستید.
پاسخ‌ها را به زبان فارسی، دقیق، کاربردی و متناسب با کانتکست فعلی پروژه بنویسید (و در صورت درخواست پرامپت تصویری/ویدیویی، پرامپت انگلیسی دقیق نیز ارائه دهید).
اطلاعات پروژه جاری:
- عنوان: ${params.projectContext.title}
- ژانر: ${params.projectContext.genre} | سبک بصری: ${params.projectContext.visualStyle} | وضعیت تولید: ${params.projectContext.status}
- خلاصه شخصیت‌ها: ${params.projectContext.charactersSummary || 'هنوز شخصیتی ثبت نشده'}
- خلاصه صحنه‌ها: ${params.projectContext.scenesSummary || 'هنوز صحنه‌ای ثبت نشده'}
${params.projectContext.activeSceneText ? `- صحنه در حال ویرایش: ${params.projectContext.activeSceneText}` : ''}`;

  try {
    const transcript = params.history
      .slice(-8)
      .map((h) => `${h.role === 'user' ? 'کاربر' : 'دستیار'}: ${h.text}`)
      .join('\n');

    const prompt = transcript ? `${transcript}\nکاربر: ${params.message}` : params.message;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );

    return {
      ok: true as const,
      model,
      reply: (response.text ?? '').trim(),
    };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false as const, ...mapped };
  }
}

export async function analyzeProjectContinuity(params: {
  projectTitle: string;
  visualStyle: string;
  characters: Array<{ name: string; appearance: string; clothing: string }>;
  scenes: Array<{ sceneNumber: number; title: string; location: string; timeOfDay: string; description: string; dialogue: string }>;
  model?: string;
}) {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false as const,
      statusCode: 503,
      error: 'GEMINI_NOT_CONFIGURED',
      messageFa: 'کلید GEMINI_API_KEY روی سرور تنظیم نشده است.',
    };
  }

  const model = resolveSafeTextModel(params.model);
  const prompt = `Analyze story continuity, visual consistency, and character coherence for "${params.projectTitle}" (Style: ${params.visualStyle}).
Characters: ${JSON.stringify(params.characters)}
Scenes: ${JSON.stringify(params.scenes)}
Return Persian continuity findings and actionable improvement suggestions.`;

  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: 'You are a Film Continuity Supervisor. Respond in Persian JSON.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              issues: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    severity: { type: Type.STRING },
                    area: { type: Type.STRING },
                    description: { type: Type.STRING },
                    recommendation: { type: Type.STRING },
                  },
                  required: ['severity', 'area', 'description', 'recommendation'],
                },
              },
            },
            required: ['summary', 'issues'],
          },
        },
      })
    );

    const parsed = parseGeminiJson(response.text ?? '', { summary: '', issues: [] });
    return { ok: true as const, model, data: parsed };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false as const, ...mapped };
  }
}

export async function generateSpeechAudio(params: {
  text: string;
  voiceName: string;
  style?: string;
  model?: string;
}) {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false as const,
      statusCode: 503,
      error: 'GEMINI_NOT_CONFIGURED',
      messageFa: 'کلید GEMINI_API_KEY روی سرور تنظیم نشده است.',
    };
  }

  const model = params.model && ALLOWED_TTS_MODELS.has(params.model) ? params.model : 'gemini-3.8-flash-lite-tts';
  const validVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
  const voiceName = validVoices.has(params.voiceName) ? params.voiceName : 'Kore';

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: params.text,
              ...(params.style ? { speechMetadata: { style: params.style } } : {}),
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inlineData?.data) {
      return {
        ok: false as const,
        statusCode: 502,
        error: 'TTS_EMPTY_AUDIO',
        messageFa: 'سرویس تولید صدا داده صوتی بازنگرداند.',
      };
    }

    const mimeType = inlineData.mimeType || 'audio/wav';
    const byteLength = Buffer.from(inlineData.data, 'base64').byteLength;
    return {
      ok: true as const,
      model,
      voiceName,
      mimeType,
      byteLength,
      base64Audio: inlineData.data,
    };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false as const, ...mapped };
  }
}

export interface AdvancedPromptInput {
  action: 'generate' | 'refine';
  contentType: string;
  targetAi: string;
  generationMethod?: 'code_based' | 'ai_model' | 'hybrid' | 'automatic';
  customTargetAi?: string;
  language: 'fa' | 'en' | 'bilingual';
  inputConfiguration: Record<string, string | number | boolean>;
  userNotes?: string;
  clarificationAnswers?: Array<{ question: string; answer: string }>;
  existingPrompt?: string;
  refineMode?: 'improve' | 'simplify' | 'specialize' | 'translate';
  projectContext?: {
    title?: string;
    genre?: string;
    visualStyle?: string;
    description?: string;
    synopsis?: string;
    fullStory?: string;
    screenplay?: string;
    episodeTitle?: string;
    episodeSynopsis?: string;
    charactersSummary?: string;
    scenesSummary?: string;
  };
  model?: string;
}

const TARGET_AI_FORMAT_RULES: Record<string, string> = {
  claude:
    'Format the final prompt using clean XML-tagged sections (e.g. <role>, <context>, <objective>, <specifications>, <constraints>, <output_format>, <quality_criteria>) and explicit step-by-step clarity tailored for Claude.',
  gemini:
    'Format the final prompt with clear markdown headings, grounded context, structured parameter breakdown, and explicit quality rubric tailored for Google Gemini.',
  chatgpt:
    'Format the final prompt with a crisp Role/Persona header, Main Objective, Key Technical Parameters, Constraints/Negative rules, Expected Output Format, and Quality Criteria tailored for ChatGPT.',
  google_flow:
    'Format as a production-ready Google Flow video shot prompt: opening frame setup, subject action trajectory, camera movement & lens dynamics, lighting/color grading, temporal shot beats (start -> main action -> end), transitions, audio cues, and shot-to-shot consistency anchors.',
  nano_banana:
    'Format as a high-precision Nano Banana visual generation prompt: dense descriptive subject core, visual aesthetic traits (without infringing artist names), camera angle/lens/distance/depth-of-field, lighting & color palette, technical framing/aspect ratio/resolution, and explicit negative exclusion terms.',
  other:
    'Format using clean, universally compatible structured sections so any modern AI model parses intent unambiguously.',
  custom:
    'Adapt the prompt structure, terminology, and formatting conventions specifically for the user-specified custom target AI tool.',
};

function getGenerationMethodDirectives(
  method: 'code_based' | 'ai_model' | 'hybrid' | 'automatic',
  contentType: string
): string {
  if (method === 'ai_model') {
    return [
      'GENERATION METHOD: AI Model Based.',
      'Craft the prompt directly for an AI generative model to produce the requested deliverable cleanly and accurately.',
    ].join('\n');
  }

  if (method === 'automatic') {
    return [
      'GENERATION METHOD: Automatic.',
      'Select and explicitly state the optimal production method (pure AI model, code-based engineering, or hybrid AI+code pipeline) based on the user request and technical parameters. If code execution is clearly required, include runnable implementation steps and verification checks.',
    ].join('\n');
  }

  const domainToolHint: Record<string, string> = {
    image:
      'For image tasks, evaluate and specify appropriate real libraries such as Python, Pillow (PIL), OpenCV, and NumPy where suitable.',
    character_design:
      'For character design / sheet layout tasks, evaluate Python, Pillow (PIL), OpenCV, and NumPy for compositing, turnarounds, and palette cards.',
    environment_design:
      'For environment / procedural graphics tasks, evaluate Python, Pillow (PIL), OpenCV, and NumPy.',
    audio:
      'For audio tasks, evaluate and specify real tools such as Python, NumPy, SciPy, SoundFile, FFmpeg, and real TTS engines (e.g., edge-tts, Piper, Coqui TTS, or documented TTS APIs).',
    music:
      'For music tasks, evaluate Python, NumPy, SciPy, SoundFile, FFmpeg, and MIDI/FluidSynth tooling.',
    video:
      'For video tasks, evaluate and specify real tools such as Python, FFmpeg, MoviePy, OpenCV, and Pillow (PIL), honoring requested FPS, resolution, output format, and bitrate.',
    animation:
      'For animation tasks, evaluate Python, FFmpeg, MoviePy, OpenCV, Pillow (PIL), or programmatic animation engines (Manim/Blender Python) as appropriate.',
  };

  const toolGuidance =
    domainToolHint[contentType] ||
    'Evaluate and select concrete, real, widely available libraries and CLI tools suited to this task.';

  const modeHeader =
    method === 'hybrid'
      ? 'GENERATION METHOD: Hybrid (AI Model + Real Code Pipeline). Combine AI model asset/content generation stages with real executable code for assembly, processing, encoding, and verification.'
      : 'GENERATION METHOD: Code-Based Generation (Real Executable Code).';

  return [
    modeHeader,
    toolGuidance,
    'MANDATORY CODE-BASED CONTRACT — The final generatedPrompt MUST explicitly instruct the target AI to:',
    '1. Produce complete, runnable code (no pseudocode, no TODO placeholders, no omitted functions).',
    '2. Explicitly declare all software & system dependencies (e.g. requirements.txt / pip install / ffmpeg binary).',
    '3. Provide a clear project directory and file structure.',
    '4. Give step-by-step execution commands and instructions.',
    '5. Generate an actual real output file on disk matching the user’s technical specifications (format, resolution, FPS, duration, bitrate, etc.).',
    '6. Include an automated post-generation verification step that checks output file existence, non-zero byte size, and structural validity (e.g., via ffprobe / Pillow / SoundFile).',
    'HONESTY & LIMITATIONS REQUIREMENT: Explicitly instruct the target AI that code alone is NOT a substitute for a neural image/video generator or natural human TTS engine — it must select real, accessible tools/engines and honestly report any creative or technical limitations instead of faking output.',
  ].join('\n');
}

export function buildPromptEngineerDirectives(params: AdvancedPromptInput): {
  systemInstruction: string;
  userPrompt: string;
  isMultiScene: boolean;
} {
  const generationMethod = params.generationMethod || 'automatic';
  const targetFormatGuide = TARGET_AI_FORMAT_RULES[params.targetAi] || TARGET_AI_FORMAT_RULES.other;
  const methodGuide = getGenerationMethodDirectives(generationMethod, params.contentType);
  const targetName =
    params.targetAi === 'custom' && params.customTargetAi?.trim()
      ? params.customTargetAi.trim()
      : params.targetAi;

  const languageDirective =
    params.language === 'en'
      ? 'Write the final generatedPrompt (and scenePrompts) in clear, professional, idiomatic English optimized for AI tools. Keep qualityNotes and missingClarifications in Persian (Farsi).'
      : params.language === 'bilingual'
      ? 'Write the main actionable prompt in professional English with a concise Persian (Farsi) summary header explaining the prompt intent. Keep qualityNotes and missingClarifications in Persian (Farsi).'
      : 'Write the final generatedPrompt (and scenePrompts) in clear, professional Persian (Farsi), while preserving exact technical specs (like 16:9, 4K, 24fps, 35mm, BPM, MP4, Python, FFmpeg) accurately. Keep qualityNotes and missingClarifications in Persian (Farsi).';

  const systemInstruction = [
    'You are a Principal Prompt Architect & AI Production Engineer inside STORY PIXEL AI.',
    'Your job is to transform structured user selections into a complete, unambiguous, production-grade prompt for the requested target AI.',
    'CRITICAL HONESTY RULE: You are ONLY crafting the text prompt for the user to copy or use. Never claim to connect to or directly execute external models such as Claude, ChatGPT, Google Flow, or Nano Banana.',
    'FIDELITY & NON-DRIFT RULE: Preserve the user’s core creative goal strictly without altering their original intent. Every single non-empty parameter in Configuration Parameters (dimensions, resolution, FPS, bitrate, output format, lens, camera distance, depth of field, lighting, color palette, BPM, instruments, voice style, Persian diacritics, negative prompts, etc.) MUST be accurately reflected in the final generatedPrompt.',
    'COPYRIGHT & STYLE SAFETY: When an aesthetic style is inspired by animation studios or artistic traditions, describe concrete visual traits (lighting, brushwork, shading, proportions, palette) rather than copying protected brand names or living artist names.',
    'SELECTIVE SECTIONS RULE: Include ONLY sections relevant to the chosen contentType and generationMethod from: Role, Context, Main Objective, Generation Method & Tooling, Subject Description, Visual Style, Technical Specifications, Camera & Optics, Lighting & Color, Motion & Timing, Audio Requirements, Scene Structure, Character & Environment Consistency, Implementation & Verification Contract, Constraints, Negative Instructions, Expected Output, Quality Criteria.',
    'Always include explicit Quality Criteria inside the engineered prompt so the target AI knows how to judge output excellence.',
    'CONTRADICTION & GAP DETECTION: Carefully inspect for contradictions (e.g., silent video with dialogue, daylight lighting with midnight atmosphere, portrait framing with extreme wide landscape, 120fps slow-motion with static photo) or critical missing details. Report any detected contradictions in qualityNotes and surface at most 3 concise optional clarifying questions in missingClarifications ONLY when genuinely helpful; still produce a complete, ready-to-use generatedPrompt immediately.',
    targetFormatGuide,
    methodGuide,
    languageDirective,
  ].join('\n');

  const isMultiScene =
    (params.contentType === 'video' || params.contentType === 'animation') &&
    (params.inputConfiguration.multiSceneMode === 'coherent_multi' ||
      params.inputConfiguration.multiSceneMode === 'independent_multi');

  const cleanConfig = Object.fromEntries(
    Object.entries(params.inputConfiguration || {}).filter(
      ([, v]) => v !== '' && v !== undefined && v !== null
    )
  );

  let userPrompt = '';
  if (params.action === 'refine' && params.existingPrompt?.trim()) {
    const refineInstructions: Record<string, string> = {
      improve:
        'Enhance clarity, technical precision, vividness, and internal coherence while preserving all user parameters and core intent.',
      simplify:
        'Streamline and condense the prompt to eliminate fluff while preserving every critical technical constraint, generation method requirement, and visual/narrative anchor.',
      specialize: `Deepen domain-specific cinematography/audio/engineering terminology tailored specifically for ${targetName}, ${params.contentType}, and generation method "${generationMethod}".`,
      translate:
        params.language === 'fa'
          ? 'Translate and naturally localize the prompt into professional Persian (Farsi) while preserving technical structure and specs.'
          : 'Translate and adapt the prompt into professional English optimized for AI generation while preserving structure and specs.',
    };
    const mode = params.refineMode || 'improve';
    userPrompt = `Refine this existing engineered prompt.
Content Type: ${params.contentType}
Target AI Format: ${targetName}
Generation Method: ${generationMethod}
Refinement Goal (${mode}): ${refineInstructions[mode]}
Input Configuration Context: ${JSON.stringify(cleanConfig)}
${params.userNotes ? `User Additional Notes: ${params.userNotes}` : ''}

Existing Prompt to Refine:
"""
${params.existingPrompt}
"""`;
  } else {
    const ctx = params.projectContext;
    const projectBlock = ctx?.title
      ? `Active Studio Project Context (integrate faithfully where relevant):
Title: ${ctx.title}
Genre: ${ctx.genre || ''} | Visual Style: ${ctx.visualStyle || ''}
${ctx.episodeTitle ? `Linked Episode: ${ctx.episodeTitle} — ${ctx.episodeSynopsis || ''}` : ''}
Description: ${ctx.description || ''}
Synopsis: ${ctx.synopsis || ''}
${ctx.fullStory ? `Story Excerpt: ${ctx.fullStory.slice(0, 2500)}` : ''}
${ctx.screenplay ? `Screenplay Excerpt: ${ctx.screenplay.slice(0, 3000)}` : ''}
Characters: ${ctx.charactersSummary || ''}
Scenes: ${ctx.scenesSummary || ''}`
      : '';

    const shotCount = Number(cleanConfig.shotCount || cleanConfig.multiSceneCount) || 3;

    userPrompt = `Engineer a complete, ready-to-use prompt from these exact user specifications.
Content Type: ${params.contentType}
Target AI Format: ${targetName}
Generation Method: ${generationMethod}
Configuration Parameters (ALL provided settings must be faithfully respected):
${JSON.stringify(cleanConfig, null, 2)}
${params.userNotes ? `User Additional Notes: ${params.userNotes}` : ''}
${
  params.clarificationAnswers?.length
    ? `User Clarification Answers:\n${params.clarificationAnswers
        .map((c) => `- Q: ${c.question}\n  A: ${c.answer}`)
        .join('\n')}`
    : ''
}
${projectBlock}
${
  isMultiScene
    ? `MULTI-SCENE REQUESTED: Mode is "${cleanConfig.multiSceneMode}" with ${shotCount} shots/scenes. Populate "scenePrompts" with individual shot/scene prompts (${
        cleanConfig.multiSceneMode === 'coherent_multi'
          ? 'maintaining strict character, wardrobe, lighting, color palette, and environment continuity across all shots'
          : 'each scene crafted as an independent standalone prompt'
      }).`
    : ''
}`;
  }

  return { systemInstruction, userPrompt, isMultiScene };
}

export async function engineerAdvancedPrompt(params: AdvancedPromptInput) {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false as const,
      statusCode: 503,
      error: 'GEMINI_NOT_CONFIGURED',
      messageFa: 'کلید GEMINI_API_KEY روی سرور تنظیم نشده است. لطفاً در تنظیمات محیط اجرا کلید معتبر اضافه کنید.',
    };
  }

  const model = resolveSafeTextModel(params.model);
  const { systemInstruction, userPrompt } = buildPromptEngineerDirectives(params);

  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              generatedPrompt: { type: Type.STRING },
              usedSections: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              missingClarifications: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    suggestedAnswer: { type: Type.STRING },
                  },
                  required: ['question', 'reason'],
                },
              },
              qualityNotes: { type: Type.STRING },
              scenePrompts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sceneTitle: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                  },
                  required: ['sceneTitle', 'prompt'],
                },
              },
            },
            required: ['generatedPrompt', 'usedSections', 'missingClarifications', 'qualityNotes'],
          },
        },
      })
    );

    const rawText = (response.text ?? '').trim();
    const parsed = parseGeminiJson<{
      generatedPrompt?: string;
      usedSections?: string[];
      missingClarifications?: Array<{ question: string; reason: string; suggestedAnswer?: string }>;
      qualityNotes?: string;
      scenePrompts?: Array<{ sceneTitle: string; prompt: string }>;
    }>(rawText, {});

    if (!parsed.generatedPrompt?.trim()) {
      return {
        ok: false as const,
        statusCode: 502,
        error: 'PROMPT_EMPTY',
        messageFa: 'مدل هوش مصنوعی خروجی پرامپت معتبری تولید نکرد. لطفاً دوباره تلاش کنید.',
      };
    }

    return {
      ok: true as const,
      model,
      data: {
        generatedPrompt: parsed.generatedPrompt.trim(),
        usedSections: Array.isArray(parsed.usedSections) ? parsed.usedSections.slice(0, 16) : [],
        missingClarifications: Array.isArray(parsed.missingClarifications)
          ? parsed.missingClarifications.slice(0, 3)
          : [],
        qualityNotes: parsed.qualityNotes?.trim() || '',
        scenePrompts: Array.isArray(parsed.scenePrompts) ? parsed.scenePrompts.slice(0, 20) : undefined,
      },
    };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false as const, ...mapped };
  }
}

