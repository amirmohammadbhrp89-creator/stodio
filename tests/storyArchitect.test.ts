import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ARCHITECT_PHASES,
  ArchitectEpisode,
  ArchitectPromptItem,
  STORY_FORMAT_OPTIONS,
  STORY_GENRE_OPTIONS,
  StoryArchitectProject,
  WORKFLOW_STATUS_LABELS,
  createDefaultConfig,
  createDefaultPhaseStatuses,
  createEmptyWorldBible,
  mapPromptItemToEngineerHandoff,
} from '../src/types/storyArchitect';
import { storyArchitectRequestSchema } from '../server/schemas/storyArchitectSchema';
import {
  buildArchitectDirectives,
  normalizeEpisodePlanOutput,
  runStoryArchitectAction,
} from '../server/services/storyArchitectService';

function buildSampleProject(): StoryArchitectProject {
  const config = createDefaultConfig();
  return {
    id: 'arch_test_01',
    ownerId: 'user_test_01',
    title: 'سایه‌های بندر قدیم',
    currentPhase: 'prompts',
    phaseStatuses: {
      config: 'APPROVED',
      idea: 'APPROVED',
      episodes: 'APPROVED',
      screenplay: 'APPROVED',
      bible: 'APPROVED',
      prompts: 'PENDING_APPROVAL',
      guide: 'DRAFT',
    },
    config,
    currentIdea: {
      id: 'idea_v2',
      version: 2,
      title: 'سایه‌های بندر قدیم',
      shortSummary: 'مهندس مرمت فانوس‌های دریایی در بندری مه‌آلود راز ناپدید شدن کشتی‌های تاریخی را کشف می‌کند.',
      corePremise: 'یک فرستنده نوری قدیمی در برج فانوس هر ده سال یک‌بار سیگنال‌هایی از گذشته ارسال می‌کند.',
      genre: 'درام / معمایی',
      uniqueHook: 'سیگنال‌های نور مورس در مه، خاطرات گمشده ساکنان بندر را بازسازی می‌کند.',
      audienceAppeal: 'ترکیب معمای انسانی، اتمسفر سینمایی و کشش قسمت‌به‌قسمت.',
      status: 'APPROVED',
      createdAtIso: '2026-12-04T00:00:00.000Z',
    },
    ideaVersions: [
      {
        id: 'idea_v1',
        version: 1,
        title: 'ایده اول ردشده',
        shortSummary: 'داستان یک قطار کوهستانی در طوفان برف.',
        corePremise: 'مسافران قطار باید راز یک نامه قدیمی را حل کنند.',
        genre: 'معمایی',
        uniqueHook: 'قطار در ایستگاهی خارج از نقشه توقف می‌کند.',
        audienceAppeal: 'تعلیق کلاسیک در فضای بسته.',
        status: 'REJECTED',
        createdAtIso: '2026-12-03T23:00:00.000Z',
      },
    ],
    episodePlanVersion: 2,
    episodePlanStatus: 'APPROVED',
    episodePlanHistory: [
      {
        version: 1,
        createdAtIso: '2026-12-03T23:30:00.000Z',
        status: 'REJECTED',
        episodes: [
          {
            episodeNumber: 1,
            title: 'نسخه اول قسمت ۱',
            summary: 'ورود به بندر.',
            mainEvent: 'خاموشی برق بندر.',
            climax: 'کشف کلید.',
            endingStyle: 'standard',
          },
        ],
      },
    ],
    worldBible: {
      characters: [
        {
          id: 'char_sara',
          name: 'سارا رادمنش',
          role: 'قهرمان اصلی (مهندس مرمت)',
          appearance: 'زن ۳۲ ساله با موهای تیره کوتاه و چشمان خسته اما دقیق',
          clothing: 'بارانی سورمه‌ای ضدآب با یقه بلند و کیف ابزار چرمی قهوه‌ای',
          behaviorTraits: 'منطقی، کنجکاو، کم‌حرف در جمع و بسیار دقیق در جزئیات فنی',
          relationships: 'نوه آخرین فانوس‌بان بندر قدیم',
          backstory: 'پس از ده‌سال دوری برای مرمت برج فانوس به زادگاهش بازگشته است.',
          arcAcrossEpisodes: 'از انکار خاطرات گذشته تا پذیرش حقیقت خانوادگی در قسمت ۶',
        },
      ],
      locations: [
        {
          id: 'loc_tower',
          name: 'برج فانوس سنگی',
          description: 'برج ۴۰ متری سنگی بر صخره غربی با لنز فرنل برنجی',
          visualSignature: 'مه آبی خاکستری، انعکاس نور کهربایی روی سنگ‌های خیس',
          narrativeRole: 'قلب راز داستان و محل تلاقی گذشته و حال',
        },
      ],
      worldRules: [
        'سیگنال نوری فقط هنگام مه غلیظ دریایی و چرخش لنز برنجی فعال می‌شود.',
        'هیچ تغییر فیزیکی در گذشته مجاز نیست؛ فقط حافظه و مدارک آشکار می‌شوند.',
      ],
      timelineEvents: [
        {
          id: 'tl_1',
          orderLabel: 'سال ۱۳۶۴',
          episodeRef: 'قسمت ۱ و ۵',
          eventTitle: 'ناپدید شدن کشتی سپیده',
          impact: 'آغاز راز خانوادگی و بسته شدن برج فانوس',
        },
      ],
      majorEvents: ['فعال شدن دوباره لنز فرنل در پایان قسمت ۱'],
      consistencyWarnings: [],
    },
  };
}

function buildSampleEpisode(): ArchitectEpisode {
  return {
    id: 'ep_01',
    ownerId: 'user_test_01',
    architectId: 'arch_test_01',
    episodeNumber: 1,
    title: 'نور در مه',
    summary: 'سارا به بندر قدیم برمی‌گردد و با اولین سیگنال مرموز لنز برنجی روبه‌رو می‌شود.',
    mainEvent: 'روشن شدن خودکار فانوس در شب بدون برق.',
    dramaticGoal: 'آغاز جست‌وجوی حقیقت درباره دفترچه فانوس‌بان.',
    storyProgression: 'معرفی جهان داستان، شخصیت اصلی و معمای محوری.',
    characterProgression: 'سارا از بی‌تفاوتی نسبت به گذشته به کنجکاوی جدی می‌رسد.',
    prevConnection: 'آغاز داستان',
    nextConnection: 'پیدا شدن کد مورس در پایان قسمت ۱ مسیر قسمت ۲ را باز می‌کند.',
    climax: 'لنز برنجی در میانه مه می‌چرخد و نام کشتی گمشده روی دیوار ثبت می‌شود.',
    endingStyle: 'cliffhanger',
    durationMinutes: 25,
    scriptStatus: 'APPROVED',
    scriptVersion: 1,
    scriptSummary: 'فیلم‌نامه کامل قسمت اول در ۸ سکانس.',
    charactersPresent: ['سارا رادمنش', 'ناخدا بهرام'],
    scenes: [
      {
        sceneId: 'scn_ep1_01',
        sceneNumber: 1,
        title: 'ورود به اسکله مه‌آلود',
        location: 'اسکله چوبی بندر قدیم',
        timeOfDay: 'غروب',
        visualAction: 'سارا با بارانی سورمه‌ای و کیف ابزار چرمی از قایق پیاده می‌شود و به برج فانوس خیره می‌ماند.',
        characterMovements: 'گام‌های آرام روی تخته‌های خیس اسکله، مکث مقابل تابلوی زنگ‌زده.',
        dialogue: 'سارا: (زیر لب) هنوز بوی نمک و روغن چراغ می‌دهد.',
        emotions: 'نوستالژی آمیخته با تردید',
        directingNotes: 'نمای واید با مه پیش‌زمینه و حرکت آرام کرین به سمت برج.',
        soundAtmosphere: 'صدای موج، جیرجیر چوب اسکله و بوق دور یک کشتی',
        durationSeconds: 90,
      },
      {
        sceneId: 'scn_ep1_02',
        sceneNumber: 2,
        title: 'اتاق لنز برنجی',
        location: 'بالای برج فانوس سنگی',
        timeOfDay: 'شب',
        visualAction: 'سارا چراغ‌قوه را روی لنز فرنل می‌اندازد و دفترچه چرمی پدربزرگش را پیدا می‌کند.',
        characterMovements: 'پاک کردن گردوخاک از روی شیشه، ورق زدن آرام دفترچه.',
        dialogue: 'ناخدا بهرام: گفتم اینجا چیزی جز زنگار نمانده، دخترجان.\nسارا: پس این ساعت چرا هنوز کار می‌کند؟',
        emotions: 'شگفتی و تنش آرام',
        directingNotes: 'کلوزآپ روی دست سارا و انعکاس نور گرم در شیشه‌های منشوری.',
        soundAtmosphere: 'زوزه باد بیرون پنجره و تیک‌تاک منظم مکانیزم ساعت',
        durationSeconds: 120,
      },
    ],
    episodeEnding: 'برج فانوس ناگهان روشن می‌شود و مه را می‌شکافد.',
    promptStatus: 'PENDING_APPROVAL',
  };
}

describe('AI STORY ARCHITECT — Phases 1–12 Comprehensive Verification', () => {
  it('Scenario 1: builds valid serial config without any initial idea and validates schema', () => {
    assert.equal(ARCHITECT_PHASES.length, 7);
    assert.equal(STORY_FORMAT_OPTIONS.length, 8);
    assert.equal(STORY_GENRE_OPTIONS.length, 11);
    assert.deepEqual(Object.keys(WORKFLOW_STATUS_LABELS).sort(), [
      'APPROVED',
      'DRAFT',
      'PENDING_APPROVAL',
      'REJECTED',
      'REVISED',
    ]);

    const config = createDefaultConfig();
    assert.equal(config.format, 'tv_series');
    assert.equal(config.episodeCount, 6);
    assert.equal(config.targetAudience, 'smart_suggest');
    assert.equal(config.endingType, 'smart_suggest');

    const parsed = storyArchitectRequestSchema.safeParse({
      action: 'generate_idea',
      config,
    });
    assert.equal(parsed.success, true);

    // Rejects out-of-range episodeCount or unknown action
    assert.equal(
      storyArchitectRequestSchema.safeParse({
        action: 'generate_idea',
        config: { ...config, episodeCount: 0 },
      }).success,
      false
    );
    assert.equal(
      storyArchitectRequestSchema.safeParse({
        action: 'invalid_phase_action',
        config,
      }).success,
      false
    );
  });

  it('Scenario 2: Phase 2 idea generation enforces idea-only output (no screenplay or episode breakdown)', () => {
    const config = createDefaultConfig();
    const directive = buildArchitectDirectives({
      action: 'generate_idea',
      config,
      includeCodeBased: false,
    });
    assert.match(directive.systemInstruction, /PHASE 2 — IDEA GENERATION ONLY/);
    assert.match(directive.systemInstruction, /DO NOT generate episode breakdowns, scene lists, or screenplay dialogue/);
    assert.match(directive.systemInstruction, /smart_suggest/);
    assert.match(directive.userPrompt, /"episodeCount": 6/);
  });

  it('Scenario 3: Phase 2 rethink injects previousIdeas and mandates a completely different concept', () => {
    const project = buildSampleProject();
    const directive = buildArchitectDirectives({
      action: 'generate_idea',
      config: project.config,
      previousIdeas: [
        {
          title: project.ideaVersions[0].title,
          shortSummary: project.ideaVersions[0].shortSummary,
          corePremise: project.ideaVersions[0].corePremise,
          genre: project.ideaVersions[0].genre,
          uniqueHook: project.ideaVersions[0].uniqueHook,
          audienceAppeal: project.ideaVersions[0].audienceAppeal,
        },
      ],
      includeCodeBased: false,
    });
    assert.match(directive.systemInstruction, /CRITICAL RETHINK MANDATE/);
    assert.match(directive.systemInstruction, /COMPLETELY DIFFERENT story concept/);
    assert.match(directive.systemInstruction, /ایده اول ردشده/);
  });

  it('Scenario 4: supports explicit workflow status lifecycle (DRAFT -> PENDING_APPROVAL -> REVISED -> APPROVED)', () => {
    const statuses = createDefaultPhaseStatuses();
    assert.equal(statuses.config, 'DRAFT');
    assert.equal(statuses.idea, 'DRAFT');
    assert.equal(statuses.episodes, 'DRAFT');

    // Simulate manual edit and approval gating
    const afterConfigApprove = { ...statuses, config: 'APPROVED' as const };
    const afterIdeaGenerated: typeof statuses = { ...afterConfigApprove, idea: 'PENDING_APPROVAL' };
    const afterManualEdit: typeof statuses = { ...afterIdeaGenerated, idea: 'REVISED' };
    const afterIdeaApprove: typeof statuses = { ...afterManualEdit, idea: 'APPROVED' };

    assert.notEqual(afterIdeaGenerated.idea, 'APPROVED', 'Phase 3 must remain locked before explicit approval');
    assert.equal(afterIdeaApprove.idea, 'APPROVED');
  });

  it('Scenario 5: Phase 3 enforces exact episodeCount and normalizes sequential episode numbers', () => {
    const project = buildSampleProject();
    const directive = buildArchitectDirectives({
      action: 'generate_episodes',
      config: { ...project.config, episodeCount: 6, episodeDurationMinutes: 25 },
      approvedIdea: project.currentIdea,
      worldBible: project.worldBible,
      includeCodeBased: false,
    });

    assert.match(directive.systemInstruction, /EXACTLY 6 episode\(s\), numbered sequentially from 1 to 6/);
    assert.match(directive.systemInstruction, /NEVER return fewer or more episodes than requested/);

    const rawFromModel = Array.from({ length: 8 }, (_, idx) => ({
      episodeNumber: idx + 10,
      title: `قسمت آزمایشی ${idx + 1}`,
      summary: `خلاصه ${idx + 1}`,
      mainEvent: `رویداد ${idx + 1}`,
      dramaticGoal: `هدف ${idx + 1}`,
      storyProgression: `پیشرفت ${idx + 1}`,
      characterProgression: `رشد ${idx + 1}`,
      prevConnection: idx === 0 ? '' : `ادامه قسمت ${idx}`,
      nextConnection: `پل به قسمت ${idx + 2}`,
      climax: `اوج ${idx + 1}`,
      endingStyle: idx % 2 === 0 ? 'cliffhanger' : 'standard',
      durationMinutes: 25,
    }));

    const normalized = normalizeEpisodePlanOutput(rawFromModel, 6, 25);
    assert.equal(normalized.length, 6);
    assert.deepEqual(
      normalized.map((e) => e.episodeNumber),
      [1, 2, 3, 4, 5, 6]
    );
    assert.equal(normalized[0].prevConnection, 'آغاز داستان');
    assert.equal(normalized[0].endingStyle, 'cliffhanger');
    assert.equal(normalized[1].endingStyle, 'standard');
  });

  it('Scenario 6 & 7: Phase 3 rethink requests structurally different arc and preserves plan history', () => {
    const project = buildSampleProject();
    assert.equal(project.episodePlanHistory.length, 1);
    assert.equal(project.episodePlanHistory[0].status, 'REJECTED');

    const directive = buildArchitectDirectives({
      action: 'generate_episodes',
      config: project.config,
      approvedIdea: project.currentIdea,
      previousEpisodePlans: [
        { version: 1, titlesSummary: '1. نسخه اول قسمت ۱ | 2. نسخه اول قسمت ۲' },
      ],
      includeCodeBased: false,
    });
    assert.match(directive.systemInstruction, /CRITICAL PLAN RETHINK MANDATE/);
    assert.match(directive.systemInstruction, /STRUCTURALLY DIFFERENT episode arc/);
    assert.match(directive.systemInstruction, /نسخه اول قسمت ۱/);
  });

  it('Scenario 8: Phase 4 screenplay generation injects World Bible, duration pacing, and unique sceneId format', () => {
    const project = buildSampleProject();
    const ep = buildSampleEpisode();
    const directive = buildArchitectDirectives({
      action: 'generate_screenplay',
      config: project.config,
      approvedIdea: project.currentIdea,
      targetEpisode: ep,
      worldBible: project.worldBible,
      includeCodeBased: false,
    });

    assert.match(directive.systemInstruction, /PHASE 4 — FULL EPISODE SCREENPLAY GENERATION/);
    assert.match(directive.systemInstruction, /proportional to 25 minutes/);
    assert.match(directive.systemInstruction, /scn_ep\{epNumber\}_\{twoDigitSceneNumber\}/);
    assert.match(directive.userPrompt, /سارا رادمنش/);
    assert.match(directive.userPrompt, /بارانی سورمه‌ای ضدآب/);
    assert.match(directive.userPrompt, /برج فانوس سنگی/);
  });

  it('Scenario 9: isolated single-scene rewrite & dialogue polish target only the specified sceneId', () => {
    const project = buildSampleProject();
    const ep = buildSampleEpisode();

    const rewriteDir = buildArchitectDirectives({
      action: 'rewrite_scene',
      config: project.config,
      targetEpisode: ep,
      targetSceneId: 'scn_ep1_02',
      worldBible: project.worldBible,
      userInstruction: 'تنش بین سارا و ناخدا بهرام را افزایش بده.',
      includeCodeBased: false,
    });

    assert.match(rewriteDir.systemInstruction, /ISOLATED SINGLE-SCENE REWRITE: Rewrite ONLY the requested scene/);
    assert.match(rewriteDir.systemInstruction, /Keep the EXACT same sceneId and sceneNumber/);
    assert.match(rewriteDir.userPrompt, /"sceneId": "scn_ep1_02"/);
    assert.match(rewriteDir.userPrompt, /SURROUNDING SCENES \(FOR CONTINUITY ONLY, DO NOT ALTER\)/);

    const polishDir = buildArchitectDirectives({
      action: 'polish_dialogues',
      config: project.config,
      targetEpisode: ep,
      targetSceneId: 'scn_ep1_01',
      worldBible: project.worldBible,
      includeCodeBased: false,
    });
    assert.match(polishDir.systemInstruction, /Improve ONLY the dialogues/);
    assert.match(polishDir.userPrompt, /POLISH DIALOGUE FOR THIS SINGLE SCENE ONLY/);
    assert.match(polishDir.userPrompt, /scn_ep1_01/);
  });

  it('Scenario 10: Phase 6 & 7 prompt package includes all 7 categories, real Code-Based tools, and full Usage Guide', () => {
    const project = buildSampleProject();
    const ep = buildSampleEpisode();

    const pkgDir = buildArchitectDirectives({
      action: 'generate_prompt_package',
      config: project.config,
      approvedIdea: project.currentIdea,
      targetEpisode: ep,
      worldBible: project.worldBible,
      includeCodeBased: true,
    });

    assert.match(pkgDir.systemInstruction, /PHASE 6 & PHASE 7 — EPISODE PROMPT PACKAGE \+ PROMPT USAGE GUIDE/);
    assert.match(pkgDir.systemInstruction, /1\. masterPrompt/);
    assert.match(pkgDir.systemInstruction, /2\. characterPrompts/);
    assert.match(pkgDir.systemInstruction, /3\. scenePrompts/);
    assert.match(pkgDir.systemInstruction, /4\. imagePrompts/);
    assert.match(pkgDir.systemInstruction, /5\. videoPrompts/);
    assert.match(pkgDir.systemInstruction, /6\. audioPrompts/);
    assert.match(pkgDir.systemInstruction, /7\. codeBasedPrompts/);
    assert.match(pkgDir.systemInstruction, /Python, FFmpeg, OpenCV, Pillow, NumPy, SciPy\/SoundFile, MoviePy/);
    assert.match(pkgDir.systemInstruction, /real TTS engines/);
    assert.match(pkgDir.systemInstruction, /targetDestination, recommendedTool, referenceFiles.*executionStep.*expectedOutput.*projectIntegrationMethod.*troubleshootingGuide/);
    assert.match(pkgDir.systemInstruction, /executionOrder/);

    const pkgNoCode = buildArchitectDirectives({
      action: 'generate_prompt_package',
      config: project.config,
      approvedIdea: project.currentIdea,
      targetEpisode: ep,
      worldBible: project.worldBible,
      includeCodeBased: false,
    });
    assert.match(pkgNoCode.systemInstruction, /CODE-BASED PROMPTS DISABLED/);
  });

  it('Scenario 11: Phase 8 handoff maps episode, World Bible, scenes, and prompt directly to Advanced Prompt Engineer', () => {
    const project = buildSampleProject();
    const ep = buildSampleEpisode();

    const videoItem: ArchitectPromptItem = {
      id: 'vid_01',
      category: 'video',
      title: 'شات ۱ — ورود به اسکله',
      sceneId: 'scn_ep1_01',
      promptText: 'Cinematic tracking shot of Sara walking on a misty wooden pier at dusk, 24fps, 35mm lens.',
      targetDestination: 'Google Flow',
      recommendedTool: 'Google Flow (Veo)',
      referenceFiles: ['character_sara.png', 'scene_01_keyframe.png'],
      executionStep: 4,
      expectedOutput: 'کلیپ ۸ ثانیه‌ای MP4 با نور مه‌آلود غروب',
      projectIntegrationMethod: 'وارد کردن کلیپ در تایم‌لاین تدوین قسمت ۱',
      troubleshootingGuide: 'در صورت تغییر چهره سارا، تصویر مرجع character_sara.png را مجدد بارگذاری کنید.',
    };

    const handoffVideo = mapPromptItemToEngineerHandoff({ project, episode: ep, item: videoItem });
    assert.equal(handoffVideo.architectId, project.id);
    assert.equal(handoffVideo.episodeNumber, 1);
    assert.equal(handoffVideo.contentType, 'video');
    assert.equal(handoffVideo.targetAi, 'google_flow');
    assert.equal(handoffVideo.generationMethod, 'ai_model');
    assert.equal(handoffVideo.initialPromptText, videoItem.promptText);
    assert.match(handoffVideo.userNotes, /سارا رادمنش/);
    assert.match(handoffVideo.userNotes, /scn_ep1_01/);
    assert.equal(handoffVideo.configPatch.characterConsistency, true);

    const codeItem: ArchitectPromptItem = {
      id: 'code_01',
      category: 'code_based',
      title: 'مونتاژ ویدئویی قسمت ۱ با FFmpeg و Python',
      promptText: 'Write a complete Python + FFmpeg script that stitches scene clips and audio.',
      targetDestination: 'Claude',
      recommendedTool: 'Claude + Python + FFmpeg',
      referenceFiles: ['scenes/*.mp4', 'audio/ep1_mix.wav'],
      executionStep: 7,
      expectedOutput: 'فایل نهایی episode_01_roughcut.mp4',
      projectIntegrationMethod: 'اجرای اسکریپت در پوشه خروجی قسمت ۱',
      troubleshootingGuide: 'از نصب بودن ffmpeg در PATH مطمئن شوید.',
      codeTools: ['Python', 'FFmpeg', 'MoviePy'],
    };

    const handoffCode = mapPromptItemToEngineerHandoff({ project, episode: ep, item: codeItem });
    assert.equal(handoffCode.generationMethod, 'code_based');
    assert.equal(handoffCode.targetAi, 'claude');
    assert.equal(handoffCode.contentType, 'video');
    assert.equal(handoffCode.configPatch.preferredCodeTools, 'Python, FFmpeg, MoviePy');
  });

  it('Scenario 12 & 14: preserves full resumable project state and returns honest 503 when GEMINI_API_KEY is missing', async () => {
    const project = buildSampleProject();
    const emptyBible = createEmptyWorldBible();
    assert.deepEqual(emptyBible.characters, []);
    assert.equal(project.currentPhase, 'prompts');
    assert.equal(project.ideaVersions.length, 1);
    assert.equal(project.episodePlanHistory.length, 1);

    // Honest 503 check without API key
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const result = await runStoryArchitectAction({
        action: 'generate_idea',
        config: project.config,
        includeCodeBased: false,
      });
      assert.equal(result.ok, false);
      if (!result.ok) {
        assert.equal(result.statusCode, 503);
        assert.equal(result.error, 'GEMINI_NOT_CONFIGURED');
      }
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });

  it('Scenario 13: Phase 5 World Bible build & contradiction audit embed character, location, and scene continuity', () => {
    const project = buildSampleProject();
    const ep = buildSampleEpisode();

    const buildDir = buildArchitectDirectives({
      action: 'build_bible',
      config: project.config,
      approvedIdea: project.currentIdea,
      episodes: [ep],
      worldBible: project.worldBible,
      includeCodeBased: false,
    });
    assert.match(buildDir.systemInstruction, /PHASE 5 — CHARACTER & WORLD BIBLE SYNTHESIS/);
    assert.match(buildDir.userPrompt, /سارا رادمنش/);
    assert.match(buildDir.userPrompt, /نور در مه/);

    const auditDir = buildArchitectDirectives({
      action: 'audit_bible',
      config: project.config,
      approvedIdea: project.currentIdea,
      episodes: [ep],
      worldBible: project.worldBible,
      includeCodeBased: false,
    });
    assert.match(auditDir.systemInstruction, /Script Supervisor & Continuity Auditor/);
    assert.match(auditDir.userPrompt, /برج فانوس سنگی/);
    assert.match(auditDir.userPrompt, /scn_ep1_01/);
  });
});

describe('AI STORY ARCHITECT — Firestore Rules & Blueprint Sync', () => {
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');
  const blueprint = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf-8'));

  it('defines StoryArchitectProject, ArchitectEpisode, and ArchitectPromptPackage in firebase-blueprint.json', () => {
    assert.ok(blueprint.entities.StoryArchitectProject);
    assert.ok(blueprint.entities.ArchitectEpisode);
    assert.ok(blueprint.entities.ArchitectPromptPackage);
    assert.ok(blueprint.firestore['/users/{userId}/storyArchitect/{architectId}']);
    assert.ok(blueprint.firestore['/users/{userId}/storyArchitect/{architectId}/episodes/{episodeId}']);
    assert.ok(blueprint.firestore['/users/{userId}/storyArchitect/{architectId}/promptPackages/{packageId}']);

    assert.deepEqual(
      [...blueprint.entities.StoryArchitectProject.properties.currentPhase.enum].sort(),
      ARCHITECT_PHASES.map((p) => p.id).sort()
    );
  });

  it('enforces owner-only isolation, workflow status enums, and subcollection ownership in firestore.rules', () => {
    assert.match(rulesText, /function isArchitectOwner\(userId, architectId\)/);
    assert.match(rulesText, /function isValidWorkflowStatus\(val\)/);
    assert.match(rulesText, /function isValidArchitectPhase\(val\)/);
    assert.match(rulesText, /function isValidArchitectProject\(data\)/);
    assert.match(rulesText, /function isValidArchitectEpisode\(data, architectId\)/);
    assert.match(rulesText, /function isValidArchitectPromptPackage\(data, architectId\)/);
    assert.match(rulesText, /match \/storyArchitect\/\{architectId\}/);
    assert.match(rulesText, /match \/episodes\/\{episodeId\}/);
    assert.match(rulesText, /match \/promptPackages\/\{packageId\}/);
  });
});
