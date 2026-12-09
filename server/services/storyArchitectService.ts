import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { StoryArchitectRequestInput } from '../schemas/storyArchitectSchema';
import { mapGeminiError, parseGeminiJson, resolveSafeTextModel, withRetry } from './geminiService';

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

function resolveOutputLangInstruction(lang: 'fa' | 'en' | 'bilingual'): string {
  if (lang === 'en') {
    return 'Write all creative story, script, and bible fields in natural cinematic English.';
  }
  if (lang === 'bilingual') {
    return 'Write primary narrative in natural Persian (Farsi) with concise English cinematic terms where helpful.';
  }
  return 'تمام متن‌های داستانی، فیلم‌نامه، دیالوگ‌ها و توضیحات راهنما را به زبان فارسی طبیعی، سینمایی و روان بنویس.';
}

function summarizeWorldBible(bible?: StoryArchitectRequestInput['worldBible']): string {
  if (!bible) return 'No World Bible recorded yet.';
  const chars = bible.characters
    .slice(0, 15)
    .map(
      (c) =>
        `- ${c.name} (${c.role}): Appearance=[${c.appearance}] | Clothing=[${c.clothing}] | Traits=[${c.behaviorTraits}] | Arc=[${c.arcAcrossEpisodes}]`
    )
    .join('\n');
  const locs = bible.locations
    .slice(0, 12)
    .map((l) => `- ${l.name}: ${l.description} (Visual: ${l.visualSignature})`)
    .join('\n');
  const rules = bible.worldRules.slice(0, 15).map((r) => `- ${r}`).join('\n');
  const timeline = bible.timelineEvents
    .slice(0, 15)
    .map((t) => `- [${t.orderLabel} / ${t.episodeRef}] ${t.eventTitle}: ${t.impact}`)
    .join('\n');

  return [
    chars ? `CHARACTERS:\n${chars}` : '',
    locs ? `LOCATIONS:\n${locs}` : '',
    rules ? `WORLD RULES:\n${rules}` : '',
    timeline ? `TIMELINE:\n${timeline}` : '',
  ]
    .filter(Boolean)
    .join('\n\n') || 'World Bible is currently empty.';
}

function computeTargetSceneCount(durationMinutes: number): number {
  if (durationMinutes <= 5) return 4;
  if (durationMinutes <= 15) return 6;
  if (durationMinutes <= 35) return 8;
  if (durationMinutes <= 60) return 10;
  return 12;
}

export function buildArchitectDirectives(input: StoryArchitectRequestInput): {
  systemInstruction: string;
  userPrompt: string;
} {
  const { action, config } = input;
  const langRule = resolveOutputLangInstruction(config.language);
  const configSummary = JSON.stringify(config, null, 2);
  const bibleSummary = summarizeWorldBible(input.worldBible);

  if (action === 'generate_idea') {
    const prevIdeas = input.previousIdeas || [];
    const rethinkBlock =
      prevIdeas.length > 0
        ? `\nCRITICAL RETHINK MANDATE (${prevIdeas.length} previous rejected/archived ideas exist):\nYou MUST invent a COMPLETELY DIFFERENT story concept — different protagonist archetype, different world/setting, different core conflict, different central hook, and different title. Do NOT rename, rephrase, or superficially remix any of these previous ideas:\n${prevIdeas
            .map((p, i) => `${i + 1}. "${p.title}" — ${p.corePremise}`)
            .join('\n')}\n`
        : '';

    return {
      systemInstruction: [
        'You are the Lead Story Architect & Showrunner of STORY PIXEL AI.',
        'PHASE 2 — IDEA GENERATION ONLY.',
        'Generate ONLY one compelling, original story concept tailored to the user configuration.',
        'DO NOT generate episode breakdowns, scene lists, or screenplay dialogue in this phase.',
        'For any configuration field set to "smart_suggest", make a cohesive, imaginative creative choice that fits the format and genre.',
        langRule,
        rethinkBlock,
      ].join('\n'),
      userPrompt: [
        `PROJECT CONFIGURATION:\n${configSummary}`,
        input.userInstruction ? `USER DIRECTION:\n${input.userInstruction}` : '',
        'Return a single fresh, high-concept story idea in the requested JSON schema.',
      ]
        .filter(Boolean)
        .join('\n\n'),
    };
  }

  if (action === 'generate_episodes') {
    const exactCount = config.episodeCount;
    const prevPlans = input.previousEpisodePlans || [];
    const rethinkBlock =
      prevPlans.length > 0
        ? `\nCRITICAL PLAN RETHINK MANDATE:\nCreate a STRUCTURALLY DIFFERENT episode arc, pacing, twists, and dramatic progression compared to all previous plan versions:\n${prevPlans
            .map((p) => `Version ${p.version}: ${p.titlesSummary}`)
            .join('\n')}\n`
        : '';

    return {
      systemInstruction: [
        'You are the Lead Showrunner & Narrative Architect of STORY PIXEL AI.',
        `PHASE 3 — EPISODE PLANNING. You MUST generate EXACTLY ${exactCount} episode(s), numbered sequentially from 1 to ${exactCount}.`,
        'NEVER return fewer or more episodes than requested.',
        'Each episode must have clear dramatic purpose, plot progression, character growth, explicit continuity links to the previous and next episodes, a sharp climax, and an endingStyle ("cliffhanger" or "standard").',
        'Respect character & world consistency from the World Bible if present.',
        langRule,
        rethinkBlock,
      ].join('\n'),
      userPrompt: [
        `PROJECT CONFIGURATION:\n${configSummary}`,
        `APPROVED IDEA:\n${JSON.stringify(input.approvedIdea || {}, null, 2)}`,
        `WORLD BIBLE:\n${bibleSummary}`,
        input.userInstruction ? `USER DIRECTION:\n${input.userInstruction}` : '',
        `Generate EXACTLY ${exactCount} episodes, each targeted at ${config.episodeDurationMinutes} minutes.`,
      ]
        .filter(Boolean)
        .join('\n\n'),
    };
  }

  if (action === 'generate_screenplay') {
    const ep = input.targetEpisode;
    const epDuration = ep?.durationMinutes || config.episodeDurationMinutes;
    const targetScenes = computeTargetSceneCount(epDuration);

    return {
      systemInstruction: [
        'You are a Senior Screenwriter & Director for STORY PIXEL AI.',
        'PHASE 4 — FULL EPISODE SCREENPLAY GENERATION.',
        `Generate a complete, shootable screenplay for Episode ${ep?.episodeNumber ?? 1} proportional to ${epDuration} minutes (~${targetScenes} well-paced scenes summing close to ${epDuration * 60} seconds).`,
        'Every scene MUST include: independent unique sceneId (format "scn_ep{epNumber}_{twoDigitSceneNumber}"), location, timeOfDay, rich visualAction, characterMovements, authentic dialogue, emotions, directingNotes, soundAtmosphere, and durationSeconds.',
        'Strictly honor the Character & World Bible (exact character names, appearance, clothing, rules) to guarantee cross-episode continuity.',
        langRule,
      ].join('\n'),
      userPrompt: [
        `PROJECT CONFIGURATION:\n${configSummary}`,
        `APPROVED IDEA:\n${JSON.stringify(input.approvedIdea || {}, null, 2)}`,
        `TARGET EPISODE PLAN:\n${JSON.stringify(ep || {}, null, 2)}`,
        `CHARACTER & WORLD BIBLE (MUST STAY CONSISTENT):\n${bibleSummary}`,
        input.userInstruction ? `USER REWRITE / DIRECTION NOTES:\n${input.userInstruction}` : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
    };
  }

  if (action === 'rewrite_scene') {
    const ep = input.targetEpisode;
    const targetScene = ep?.scenes?.find((s) => s.sceneId === input.targetSceneId);
    return {
      systemInstruction: [
        'You are a Senior Screenplay Doctor for STORY PIXEL AI.',
        'ISOLATED SINGLE-SCENE REWRITE: Rewrite ONLY the requested scene.',
        'Keep the EXACT same sceneId and sceneNumber. Do NOT contradict neighboring scenes, the episode climax, or the Character & World Bible.',
        langRule,
      ].join('\n'),
      userPrompt: [
        `EPISODE CONTEXT: Episode ${ep?.episodeNumber} - ${ep?.title}\nSummary: ${ep?.summary}`,
        `CHARACTER & WORLD BIBLE:\n${bibleSummary}`,
        `TARGET SCENE TO REWRITE:\n${JSON.stringify(targetScene || {}, null, 2)}`,
        `SURROUNDING SCENES (FOR CONTINUITY ONLY, DO NOT ALTER):\n${JSON.stringify(
          (ep?.scenes || []).map((s) => ({
            sceneId: s.sceneId,
            sceneNumber: s.sceneNumber,
            title: s.title,
            location: s.location,
          })),
          null,
          2
        )}`,
        `USER INSTRUCTION FOR THIS SCENE:\n${input.userInstruction || 'Enhance visual storytelling, emotional subtext, and pacing.'}`,
      ].join('\n\n'),
    };
  }

  if (action === 'polish_dialogues') {
    const ep = input.targetEpisode;
    const targetScene = input.targetSceneId
      ? ep?.scenes?.find((s) => s.sceneId === input.targetSceneId)
      : undefined;
    return {
      systemInstruction: [
        'You are a Dialogue Specialist for STORY PIXEL AI.',
        'Improve ONLY the dialogues and emotional delivery to sound natural, character-distinct, subtext-rich, and rhythmically sharp.',
        'Keep every sceneId, sceneNumber, plot beat, location, and continuity rule intact.',
        langRule,
      ].join('\n'),
      userPrompt: [
        `EPISODE: Episode ${ep?.episodeNumber} - ${ep?.title}`,
        `WORLD BIBLE CHARACTERS:\n${bibleSummary}`,
        targetScene
          ? `POLISH DIALOGUE FOR THIS SINGLE SCENE ONLY:\n${JSON.stringify([targetScene], null, 2)}`
          : `POLISH DIALOGUES ACROSS THESE SCENES:\n${JSON.stringify(ep?.scenes || [], null, 2)}`,
        input.userInstruction ? `USER DIALOGUE NOTES:\n${input.userInstruction}` : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
    };
  }

  if (action === 'build_bible') {
    return {
      systemInstruction: [
        'You are the Continuity & Story Bible Architect for STORY PIXEL AI.',
        'PHASE 5 — CHARACTER & WORLD BIBLE SYNTHESIS.',
        'Build a comprehensive, consistent, production-ready Character & World Bible covering: characters (appearance, clothing, behaviorTraits, relationships, backstory, arcAcrossEpisodes), locations, worldRules, timelineEvents, and majorEvents.',
        'Preserve any existing approved character details from the current World Bible and enrich them without creating contradictions.',
        langRule,
      ].join('\n'),
      userPrompt: [
        `PROJECT CONFIGURATION:\n${configSummary}`,
        `APPROVED IDEA:\n${JSON.stringify(input.approvedIdea || {}, null, 2)}`,
        `EPISODES:\n${JSON.stringify(
          (input.episodes || []).map((e) => ({
            episodeNumber: e.episodeNumber,
            title: e.title,
            summary: e.summary,
            mainEvent: e.mainEvent,
            characterProgression: e.characterProgression,
            charactersPresent: e.charactersPresent,
          })),
          null,
          2
        )}`,
        `EXISTING WORLD BIBLE:\n${bibleSummary}`,
      ].join('\n\n'),
    };
  }

  if (action === 'audit_bible') {
    return {
      systemInstruction: [
        'You are a strict Script Supervisor & Continuity Auditor for STORY PIXEL AI.',
        'Analyze the Character & World Bible alongside all Episode Plans and Screenplays.',
        'Detect genuine narrative, visual, timeline, character-appearance, clothing, location, or world-rule contradictions.',
        'Be honest and thorough. If everything is consistent, return an empty warnings array and state so in auditSummary.',
        langRule,
      ].join('\n'),
      userPrompt: [
        `APPROVED IDEA:\n${JSON.stringify(input.approvedIdea || {}, null, 2)}`,
        `WORLD BIBLE:\n${bibleSummary}`,
        `EPISODES & SCENES:\n${JSON.stringify(
          (input.episodes || []).map((e) => ({
            episodeNumber: e.episodeNumber,
            title: e.title,
            summary: e.summary,
            climax: e.climax,
            charactersPresent: e.charactersPresent,
            scenes: (e.scenes || []).map((s) => ({
              sceneId: s.sceneId,
              location: s.location,
              timeOfDay: s.timeOfDay,
              visualAction: s.visualAction.slice(0, 350),
              dialogue: s.dialogue.slice(0, 350),
            })),
          })),
          null,
          2
        )}`,
      ].join('\n\n'),
    };
  }

  // PHASE 6 & 7 — EPISODE PROMPT PACKAGE + USAGE GUIDE
  const ep = input.targetEpisode;
  const includeCode = Boolean(input.includeCodeBased);
  const codeBlockRule = includeCode
    ? [
        'CODE-BASED PROMPTS ENABLED (MANDATORY):',
        '- Generate 3 dedicated codeBasedPrompts (one for Image/Storyboard compositing, one for Audio/Narration/SFX synthesis, one for Video/Shot assembly).',
        '- Recommend ONLY real, standard engineering tools based on the task: Python, FFmpeg, OpenCV, Pillow, NumPy, SciPy/SoundFile, MoviePy, and real TTS engines (e.g., edge-tts, Piper TTS, Coqui/Gemini TTS).',
        '- Each Code-Based prompt MUST require: complete runnable code, dependency list, file structure, exact run commands, real output file creation, automated output integrity verification, and honest disclosure of code-only limitations (e.g., procedural code does not replace neural image/voice synthesis).',
        '- NEVER invent fictional libraries or incomplete pseudocode.',
      ].join('\n')
    : 'CODE-BASED PROMPTS DISABLED: Return an empty array [] for codeBasedPrompts.';

  return {
    systemInstruction: [
      'You are the Production Prompt Architect & Pipeline Director of STORY PIXEL AI.',
      'PHASE 6 & PHASE 7 — EPISODE PROMPT PACKAGE + PROMPT USAGE GUIDE.',
      'Produce an executable, self-contained prompt package specifically for the target APPROVED episode.',
      'Include ALL required categories:',
      '1. masterPrompt: Project overview, story bible rules, visual style, color/lighting grammar, continuity locks.',
      '2. characterPrompts: One prompt per key character appearing in the episode preserving exact appearance & clothing from the World Bible.',
      '3. scenePrompts: Structured directing/visual prompt for each key scene with its sceneId.',
      '4. imagePrompts: Ready-to-run keyframe/storyboard image generation prompts (in crisp cinematic English for visual generators unless user specifically wants Persian) referencing character locks.',
      '5. videoPrompts: Camera movement, subject action, shot timing, lens, lighting, and transition prompts.',
      '6. audioPrompts: Dialogue voice direction, narration, music mood/BPM, and ambient SFX prompts.',
      '7. codeBasedPrompts: Follow the Code-Based rule below.',
      codeBlockRule,
      'PHASE 7 USAGE GUIDE (MANDATORY ON EVERY SINGLE PROMPT ITEM):',
      'For EVERY prompt item, populate in clear Persian (Farsi): targetDestination, recommendedTool, referenceFiles (array), executionStep (integer order), expectedOutput, projectIntegrationMethod, and troubleshootingGuide (how to fix bad output).',
      'Also return executionOrder: an ordered step-by-step Persian checklist for running the whole episode package.',
      'Be strictly honest: target destinations (Gemini, Claude, ChatGPT, Google Flow, Nano Banana, FFmpeg/Python) are formatting targets, not fake direct API claims.',
    ].join('\n'),
    userPrompt: [
      `PROJECT CONFIGURATION:\n${configSummary}`,
      `APPROVED IDEA:\n${JSON.stringify(input.approvedIdea || {}, null, 2)}`,
      `CHARACTER & WORLD BIBLE:\n${bibleSummary}`,
      `APPROVED EPISODE SCREENPLAY:\n${JSON.stringify(ep || {}, null, 2)}`,
      input.userInstruction ? `USER PACKAGE NOTES:\n${input.userInstruction}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
}

const promptItemSchema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    category: { type: Type.STRING },
    title: { type: Type.STRING },
    sceneId: { type: Type.STRING },
    promptText: { type: Type.STRING },
    targetDestination: { type: Type.STRING },
    recommendedTool: { type: Type.STRING },
    referenceFiles: { type: Type.ARRAY, items: { type: Type.STRING } },
    executionStep: { type: Type.INTEGER },
    expectedOutput: { type: Type.STRING },
    projectIntegrationMethod: { type: Type.STRING },
    troubleshootingGuide: { type: Type.STRING },
    codeTools: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    'id',
    'category',
    'title',
    'promptText',
    'targetDestination',
    'recommendedTool',
    'referenceFiles',
    'executionStep',
    'expectedOutput',
    'projectIntegrationMethod',
    'troubleshootingGuide',
  ],
};

function getResponseSchemaForAction(action: StoryArchitectRequestInput['action']) {
  switch (action) {
    case 'generate_idea':
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          shortSummary: { type: Type.STRING },
          corePremise: { type: Type.STRING },
          genre: { type: Type.STRING },
          uniqueHook: { type: Type.STRING },
          audienceAppeal: { type: Type.STRING },
        },
        required: ['title', 'shortSummary', 'corePremise', 'genre', 'uniqueHook', 'audienceAppeal'],
      };

    case 'generate_episodes':
      return {
        type: Type.OBJECT,
        properties: {
          episodes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                episodeNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                mainEvent: { type: Type.STRING },
                dramaticGoal: { type: Type.STRING },
                storyProgression: { type: Type.STRING },
                characterProgression: { type: Type.STRING },
                prevConnection: { type: Type.STRING },
                nextConnection: { type: Type.STRING },
                climax: { type: Type.STRING },
                endingStyle: { type: Type.STRING },
                durationMinutes: { type: Type.INTEGER },
              },
              required: [
                'episodeNumber',
                'title',
                'summary',
                'mainEvent',
                'dramaticGoal',
                'storyProgression',
                'characterProgression',
                'prevConnection',
                'nextConnection',
                'climax',
                'endingStyle',
                'durationMinutes',
              ],
            },
          },
        },
        required: ['episodes'],
      };

    case 'generate_screenplay':
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          scriptSummary: { type: Type.STRING },
          charactersPresent: { type: Type.ARRAY, items: { type: Type.STRING } },
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sceneId: { type: Type.STRING },
                sceneNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                location: { type: Type.STRING },
                timeOfDay: { type: Type.STRING },
                visualAction: { type: Type.STRING },
                characterMovements: { type: Type.STRING },
                dialogue: { type: Type.STRING },
                emotions: { type: Type.STRING },
                directingNotes: { type: Type.STRING },
                soundAtmosphere: { type: Type.STRING },
                durationSeconds: { type: Type.INTEGER },
              },
              required: [
                'sceneId',
                'sceneNumber',
                'title',
                'location',
                'timeOfDay',
                'visualAction',
                'characterMovements',
                'dialogue',
                'emotions',
                'directingNotes',
                'soundAtmosphere',
                'durationSeconds',
              ],
            },
          },
          episodeEnding: { type: Type.STRING },
        },
        required: ['title', 'scriptSummary', 'charactersPresent', 'scenes', 'episodeEnding'],
      };

    case 'rewrite_scene':
      return {
        type: Type.OBJECT,
        properties: {
          sceneId: { type: Type.STRING },
          sceneNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          location: { type: Type.STRING },
          timeOfDay: { type: Type.STRING },
          visualAction: { type: Type.STRING },
          characterMovements: { type: Type.STRING },
          dialogue: { type: Type.STRING },
          emotions: { type: Type.STRING },
          directingNotes: { type: Type.STRING },
          soundAtmosphere: { type: Type.STRING },
          durationSeconds: { type: Type.INTEGER },
        },
        required: [
          'sceneId',
          'sceneNumber',
          'title',
          'location',
          'timeOfDay',
          'visualAction',
          'characterMovements',
          'dialogue',
          'emotions',
          'directingNotes',
          'soundAtmosphere',
          'durationSeconds',
        ],
      };

    case 'polish_dialogues':
      return {
        type: Type.OBJECT,
        properties: {
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sceneId: { type: Type.STRING },
                dialogue: { type: Type.STRING },
                emotions: { type: Type.STRING },
              },
              required: ['sceneId', 'dialogue', 'emotions'],
            },
          },
        },
        required: ['scenes'],
      };

    case 'build_bible':
      return {
        type: Type.OBJECT,
        properties: {
          characters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                role: { type: Type.STRING },
                appearance: { type: Type.STRING },
                clothing: { type: Type.STRING },
                behaviorTraits: { type: Type.STRING },
                relationships: { type: Type.STRING },
                backstory: { type: Type.STRING },
                arcAcrossEpisodes: { type: Type.STRING },
              },
              required: [
                'id',
                'name',
                'role',
                'appearance',
                'clothing',
                'behaviorTraits',
                'relationships',
                'backstory',
                'arcAcrossEpisodes',
              ],
            },
          },
          locations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                visualSignature: { type: Type.STRING },
                narrativeRole: { type: Type.STRING },
              },
              required: ['id', 'name', 'description', 'visualSignature', 'narrativeRole'],
            },
          },
          worldRules: { type: Type.ARRAY, items: { type: Type.STRING } },
          timelineEvents: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                orderLabel: { type: Type.STRING },
                episodeRef: { type: Type.STRING },
                eventTitle: { type: Type.STRING },
                impact: { type: Type.STRING },
              },
              required: ['id', 'orderLabel', 'episodeRef', 'eventTitle', 'impact'],
            },
          },
          majorEvents: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['characters', 'locations', 'worldRules', 'timelineEvents', 'majorEvents'],
      };

    case 'audit_bible':
      return {
        type: Type.OBJECT,
        properties: {
          auditSummary: { type: Type.STRING },
          warnings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                severity: { type: Type.STRING },
                category: { type: Type.STRING },
                description: { type: Type.STRING },
                recommendation: { type: Type.STRING },
              },
              required: ['id', 'severity', 'category', 'description', 'recommendation'],
            },
          },
        },
        required: ['auditSummary', 'warnings'],
      };

    case 'generate_prompt_package':
      return {
        type: Type.OBJECT,
        properties: {
          masterPrompt: promptItemSchema,
          characterPrompts: { type: Type.ARRAY, items: promptItemSchema },
          scenePrompts: { type: Type.ARRAY, items: promptItemSchema },
          imagePrompts: { type: Type.ARRAY, items: promptItemSchema },
          videoPrompts: { type: Type.ARRAY, items: promptItemSchema },
          audioPrompts: { type: Type.ARRAY, items: promptItemSchema },
          codeBasedPrompts: { type: Type.ARRAY, items: promptItemSchema },
          executionOrder: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'masterPrompt',
          'characterPrompts',
          'scenePrompts',
          'imagePrompts',
          'videoPrompts',
          'audioPrompts',
          'codeBasedPrompts',
          'executionOrder',
        ],
      };
  }
}

export function normalizeEpisodePlanOutput(
  rawEpisodes: Array<Record<string, unknown>>,
  expectedCount: number,
  defaultDurationMinutes: number
) {
  const sliced = rawEpisodes.slice(0, expectedCount);
  const normalized = sliced.map((ep, idx) => ({
    episodeNumber: idx + 1,
    title: String(ep.title || `قسمت ${idx + 1}`),
    summary: String(ep.summary || ''),
    mainEvent: String(ep.mainEvent || ''),
    dramaticGoal: String(ep.dramaticGoal || ''),
    storyProgression: String(ep.storyProgression || ''),
    characterProgression: String(ep.characterProgression || ''),
    prevConnection: idx === 0 ? String(ep.prevConnection || 'آغاز داستان') : String(ep.prevConnection || ''),
    nextConnection:
      idx === expectedCount - 1 ? String(ep.nextConnection || 'جمع‌بندی فصل/اثر') : String(ep.nextConnection || ''),
    climax: String(ep.climax || ''),
    endingStyle: ep.endingStyle === 'cliffhanger' ? ('cliffhanger' as const) : ('standard' as const),
    durationMinutes:
      typeof ep.durationMinutes === 'number' && ep.durationMinutes >= 1
        ? Math.round(ep.durationMinutes)
        : defaultDurationMinutes,
  }));
  return normalized;
}

export async function runStoryArchitectAction(input: StoryArchitectRequestInput): Promise<
  | { ok: true; model: string; action: StoryArchitectRequestInput['action']; data: unknown }
  | { ok: false; statusCode: number; error: string; messageFa: string }
> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false,
      statusCode: 503,
      error: 'GEMINI_NOT_CONFIGURED',
      messageFa: 'کلید GEMINI_API_KEY در تنظیمات سرور پیکربندی نشده است. لطفاً آن را در بخش Secrets تنظیم کنید.',
    };
  }

  const model = resolveSafeTextModel(input.model);
  const { systemInstruction, userPrompt } = buildArchitectDirectives(input);
  const responseSchema = getResponseSchemaForAction(input.action);

  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema,
        },
      })
    );

    const rawText = (response.text || '').trim();
    if (!rawText) {
      return {
        ok: false,
        statusCode: 502,
        error: 'EMPTY_GEMINI_RESPONSE',
        messageFa: 'پاسخی از مدل Gemini دریافت نشد. لطفاً دوباره تلاش کنید.',
      };
    }

    const parsed = parseGeminiJson<Record<string, unknown>>(rawText);

    // Enforce exact episode count for generate_episodes (retry once if model fell short)
    if (input.action === 'generate_episodes') {
      let eps = Array.isArray(parsed.episodes) ? (parsed.episodes as Array<Record<string, unknown>>) : [];
      if (eps.length < input.config.episodeCount) {
        const retryPrompt = `${userPrompt}\n\nIMPORTANT CORRECTION: Your previous draft returned ${eps.length} episodes. You MUST return EXACTLY ${input.config.episodeCount} episodes numbered 1 to ${input.config.episodeCount}.`;
        const retryRes = await withRetry(() =>
          ai.models.generateContent({
            model,
            contents: retryPrompt,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema,
            },
          })
        );
        const retryParsed = parseGeminiJson<Record<string, unknown>>(retryRes.text || '', {});
        if (Array.isArray(retryParsed.episodes) && retryParsed.episodes.length >= eps.length) {
          eps = retryParsed.episodes as Array<Record<string, unknown>>;
        }
      }

      if (eps.length !== input.config.episodeCount) {
        if (eps.length > input.config.episodeCount) {
          eps = eps.slice(0, input.config.episodeCount);
        } else {
          return {
            ok: false,
            statusCode: 502,
            error: 'EPISODE_COUNT_MISMATCH',
            messageFa: `مدل به جای ${input.config.episodeCount} قسمت، ${eps.length} قسمت تولید کرد. لطفاً دکمه تولید را دوباره بزنید.`,
          };
        }
      }

      const normalized = normalizeEpisodePlanOutput(
        eps,
        input.config.episodeCount,
        input.config.episodeDurationMinutes
      );
      return { ok: true, model, action: input.action, data: { episodes: normalized } };
    }

    // Ensure unique sceneIds on screenplay output
    if (input.action === 'generate_screenplay' && Array.isArray(parsed.scenes)) {
      const epNum = input.targetEpisode?.episodeNumber ?? 1;
      parsed.scenes = (parsed.scenes as Array<Record<string, unknown>>).map((sc, idx) => ({
        ...sc,
        sceneNumber: idx + 1,
        sceneId: `scn_ep${epNum}_${String(idx + 1).padStart(2, '0')}`,
        durationSeconds:
          typeof sc.durationSeconds === 'number' && sc.durationSeconds >= 5
            ? Math.round(sc.durationSeconds)
            : 45,
      }));
    }

    // Ensure rewrite_scene keeps exact sceneId & sceneNumber
    if (input.action === 'rewrite_scene' && input.targetSceneId) {
      const orig = input.targetEpisode?.scenes?.find((s) => s.sceneId === input.targetSceneId);
      parsed.sceneId = input.targetSceneId;
      if (orig) {
        parsed.sceneNumber = orig.sceneNumber;
      }
    }

    return { ok: true, model, action: input.action, data: parsed };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { ok: false, ...mapped };
  }
}
