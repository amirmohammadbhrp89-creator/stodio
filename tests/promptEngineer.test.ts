import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BUILT_IN_PRESETS,
  CODE_BASED_TOOLKIT_BY_TYPE,
  CONTENT_TYPE_OPTIONS,
  GENERATION_METHOD_OPTIONS,
  TARGET_AI_OPTIONS,
} from '../src/types/promptEngineer';
import { promptEngineerRequestSchema } from '../server/schemas/promptEngineerSchema';
import {
  buildPromptEngineerDirectives,
  engineerAdvancedPrompt,
} from '../server/services/geminiService';

describe('ADVANCED PROMPT ENGINEER — Domain Catalog, Generation Methods & Presets', () => {
  it('defines all 14 content output types, 7 target AIs, and 4 generation methods', () => {
    assert.equal(CONTENT_TYPE_OPTIONS.length, 14);
    assert.equal(TARGET_AI_OPTIONS.length, 7);
    assert.equal(GENERATION_METHOD_OPTIONS.length, 4);

    const ids = new Set(CONTENT_TYPE_OPTIONS.map((c) => c.id));
    for (const expected of [
      'image',
      'video',
      'audio',
      'music',
      'story_script',
      'screenplay',
      'animation',
      'character_design',
      'environment_design',
      'advertisement',
      'social_media',
      'coding',
      'research',
      'general',
    ]) {
      assert.equal(ids.has(expected as never), true, `Missing contentType: ${expected}`);
    }

    const methodIds = new Set(GENERATION_METHOD_OPTIONS.map((m) => m.id));
    for (const expectedMethod of ['code_based', 'ai_model', 'hybrid', 'automatic']) {
      assert.equal(methodIds.has(expectedMethod as never), true, `Missing generationMethod: ${expectedMethod}`);
    }

    assert.ok(CODE_BASED_TOOLKIT_BY_TYPE.image.tools.some((t) => t.includes('Pillow')));
    assert.ok(CODE_BASED_TOOLKIT_BY_TYPE.audio.tools.some((t) => t.includes('SciPy')));
    assert.ok(CODE_BASED_TOOLKIT_BY_TYPE.video.tools.some((t) => t.includes('FFmpeg')));
  });

  it('includes all 14 built-in presets (including Code-Based presets) with valid enums', () => {
    assert.equal(BUILT_IN_PRESETS.length, 14);
    const validTypes = new Set(CONTENT_TYPE_OPTIONS.map((c) => c.id));
    const validAis = new Set(TARGET_AI_OPTIONS.map((a) => a.id));
    const validMethods = new Set(GENERATION_METHOD_OPTIONS.map((m) => m.id));

    for (const preset of BUILT_IN_PRESETS) {
      assert.equal(validTypes.has(preset.contentType), true);
      assert.equal(validAis.has(preset.targetAi), true);
      if (preset.generationMethod) {
        assert.equal(validMethods.has(preset.generationMethod), true);
      }
      assert.ok(preset.title.length > 0);
      assert.equal(typeof preset.inputConfiguration, 'object');
    }

    const codePresets = BUILT_IN_PRESETS.filter((p) => p.generationMethod === 'code_based');
    assert.ok(codePresets.length >= 2, 'Expected at least 2 built-in Code-Based presets');
  });
});

describe('ADVANCED PROMPT ENGINEER — Request Schema & Directive Fidelity', () => {
  it('accepts valid image, video, audio, music, screenplay, and Code-Based payloads', () => {
    const validPayloads = [
      {
        action: 'generate',
        contentType: 'image',
        targetAi: 'nano_banana',
        generationMethod: 'ai_model',
        language: 'en',
        inputConfiguration: {
          imageType: 'cinematic_still',
          aspectRatio: '16:9',
          resolution: '4K',
          lensType: '35mm',
          cameraDistance: 'medium_close',
          depthOfField: 'shallow_bokeh',
          negativePrompt: 'blurry, watermark',
        },
      },
      {
        action: 'generate',
        contentType: 'video',
        targetAi: 'google_flow',
        generationMethod: 'ai_model',
        language: 'en',
        inputConfiguration: {
          videoType: 'short_film',
          fps: '24fps',
          videoOutputFormat: 'mp4_h264',
          videoQuality: 'high_master',
          videoBitrate: '35mbps',
          shotCount: 4,
          multiSceneMode: 'coherent_multi',
          multiSceneCount: 4,
          characterConsistency: true,
        },
      },
      {
        action: 'generate',
        contentType: 'audio',
        targetAi: 'gemini',
        generationMethod: 'ai_model',
        language: 'fa',
        inputConfiguration: {
          audioType: 'narrator',
          voiceLanguage: 'fa',
          audioOutputFormat: 'wav_48k',
          audioDuration: '30s',
          persianDiacriticsGuidance: true,
        },
      },
      {
        action: 'generate',
        contentType: 'music',
        targetAi: 'gemini',
        generationMethod: 'ai_model',
        language: 'en',
        inputConfiguration: {
          musicStyle: 'cinematic_orchestral',
          musicGenre: 'film_score',
          bpm: 95,
          instruments: 'cello, piano, warm strings',
          musicDuration: '2m',
        },
      },
      {
        action: 'refine',
        contentType: 'screenplay',
        targetAi: 'claude',
        generationMethod: 'ai_model',
        language: 'fa',
        existingPrompt: '<role>Screenwriter</role>',
        refineMode: 'specialize',
        inputConfiguration: { genre: 'drama', actCount: 3 },
        projectContext: {
          title: 'سایه فانوس',
          episodeTitle: 'قسمت اول: طوفان',
          screenplay: 'داخلی. اتاق فانوس - شب',
        },
      },
      {
        action: 'generate',
        contentType: 'video',
        targetAi: 'claude',
        generationMethod: 'code_based',
        language: 'en',
        inputConfiguration: {
          videoType: 'motion_promo',
          fps: '30fps',
          videoOutputFormat: 'mp4_h264',
          preferredCodeTools: 'Python, FFmpeg, MoviePy, OpenCV',
          outputFilePath: 'output/promo_video.mp4',
        },
      },
    ];

    for (const payload of validPayloads) {
      const res = promptEngineerRequestSchema.safeParse(payload);
      assert.equal(res.success, true, `Expected valid payload for ${payload.contentType} (${payload.generationMethod})`);
    }
  });

  it('rejects invalid contentType, targetAi, generationMethod, or oversized notes', () => {
    assert.equal(
      promptEngineerRequestSchema.safeParse({
        contentType: 'unknown_type',
        targetAi: 'gemini',
      }).success,
      false
    );
    assert.equal(
      promptEngineerRequestSchema.safeParse({
        contentType: 'image',
        targetAi: 'hacked_ai',
      }).success,
      false
    );
    assert.equal(
      promptEngineerRequestSchema.safeParse({
        contentType: 'video',
        targetAi: 'claude',
        generationMethod: 'magic_fake_mode',
      }).success,
      false
    );
    assert.equal(
      promptEngineerRequestSchema.safeParse({
        contentType: 'general',
        targetAi: 'chatgpt',
        userNotes: 'x'.repeat(4001),
      }).success,
      false
    );
  });

  it('faithfully embeds user settings for image, video, audio, music, screenplay, and Code-Based directives', () => {
    // 1. Image directive check
    const imgDir = buildPromptEngineerDirectives({
      action: 'generate',
      contentType: 'image',
      targetAi: 'nano_banana',
      generationMethod: 'ai_model',
      language: 'en',
      inputConfiguration: {
        imageType: 'cinematic_still',
        aspectRatio: '16:9',
        resolution: '4K',
        lensType: '35mm',
        cameraDistance: 'medium_close',
        depthOfField: 'shallow_bokeh',
        negativePrompt: 'watermark, deformed hands',
      },
    });
    assert.match(imgDir.systemInstruction, /Nano Banana/i);
    assert.match(imgDir.userPrompt, /"aspectRatio": "16:9"/);
    assert.match(imgDir.userPrompt, /"resolution": "4K"/);
    assert.match(imgDir.userPrompt, /"lensType": "35mm"/);
    assert.match(imgDir.userPrompt, /"depthOfField": "shallow_bokeh"/);
    assert.match(imgDir.userPrompt, /watermark, deformed hands/);

    // 2. Video directive check
    const vidDir = buildPromptEngineerDirectives({
      action: 'generate',
      contentType: 'video',
      targetAi: 'google_flow',
      generationMethod: 'ai_model',
      language: 'en',
      inputConfiguration: {
        videoType: 'short_film',
        fps: '24fps',
        videoOutputFormat: 'mp4_h264',
        videoBitrate: '35mbps',
        shotCount: 4,
        multiSceneMode: 'coherent_multi',
        characterConsistency: true,
      },
    });
    assert.equal(vidDir.isMultiScene, true);
    assert.match(vidDir.systemInstruction, /Google Flow/i);
    assert.match(vidDir.userPrompt, /"fps": "24fps"/);
    assert.match(vidDir.userPrompt, /"videoBitrate": "35mbps"/);
    assert.match(vidDir.userPrompt, /MULTI-SCENE REQUESTED.*4 shots\/scenes/);

    // 3. Audio directive check
    const audDir = buildPromptEngineerDirectives({
      action: 'generate',
      contentType: 'audio',
      targetAi: 'gemini',
      generationMethod: 'ai_model',
      language: 'fa',
      inputConfiguration: {
        audioType: 'narrator',
        audioOutputFormat: 'wav_48k',
        audioDuration: '30s',
        persianDiacriticsGuidance: true,
      },
    });
    assert.match(audDir.userPrompt, /"audioOutputFormat": "wav_48k"/);
    assert.match(audDir.userPrompt, /"persianDiacriticsGuidance": true/);

    // 4. Music directive check
    const musDir = buildPromptEngineerDirectives({
      action: 'generate',
      contentType: 'music',
      targetAi: 'gemini',
      generationMethod: 'ai_model',
      language: 'en',
      inputConfiguration: {
        musicGenre: 'film_score',
        bpm: 95,
        instruments: 'cello, piano',
      },
    });
    assert.match(musDir.userPrompt, /"musicGenre": "film_score"/);
    assert.match(musDir.userPrompt, /"bpm": 95/);

    // 5. Screenplay + Studio Project & Episode Context check
    const scrDir = buildPromptEngineerDirectives({
      action: 'generate',
      contentType: 'screenplay',
      targetAi: 'claude',
      generationMethod: 'ai_model',
      language: 'fa',
      inputConfiguration: { genre: 'drama', actCount: 3 },
      projectContext: {
        title: 'فانوس دریایی',
        episodeTitle: 'اپیزود ۲: مه سنگین',
        screenplay: 'خارجی. اسکله متروک - سپیده‌دم',
      },
    });
    assert.match(scrDir.systemInstruction, /XML/i);
    assert.match(scrDir.userPrompt, /فانوس دریایی/);
    assert.match(scrDir.userPrompt, /اپیزود ۲: مه سنگین/);
    assert.match(scrDir.userPrompt, /خارجی\. اسکله متروک - سپیده‌دم/);

    // 6. Code-Based contract checks across Image, Audio, and Video
    const codeImg = buildPromptEngineerDirectives({
      action: 'generate',
      contentType: 'image',
      targetAi: 'claude',
      generationMethod: 'code_based',
      language: 'en',
      inputConfiguration: { aspectRatio: '16:9', resolution: '4K', outputFilePath: 'out/banner.png' },
    });
    assert.match(codeImg.systemInstruction, /Pillow \(PIL\), OpenCV, and NumPy/);
    assert.match(codeImg.systemInstruction, /MANDATORY CODE-BASED CONTRACT/);
    assert.match(codeImg.systemInstruction, /Produce complete, runnable code/);
    assert.match(codeImg.systemInstruction, /automated post-generation verification/);
    assert.match(codeImg.systemInstruction, /HONESTY & LIMITATIONS REQUIREMENT/);

    const codeAud = buildPromptEngineerDirectives({
      action: 'generate',
      contentType: 'audio',
      targetAi: 'chatgpt',
      generationMethod: 'code_based',
      language: 'en',
      inputConfiguration: { audioType: 'sfx', audioOutputFormat: 'wav_48k', outputFilePath: 'out/rain.wav' },
    });
    assert.match(codeAud.systemInstruction, /NumPy, SciPy, SoundFile, FFmpeg/);
    assert.match(codeAud.systemInstruction, /real TTS engines/);

    const codeVid = buildPromptEngineerDirectives({
      action: 'generate',
      contentType: 'video',
      targetAi: 'claude',
      generationMethod: 'code_based',
      language: 'en',
      inputConfiguration: { fps: '30fps', videoOutputFormat: 'mp4_h264', outputFilePath: 'out/clip.mp4' },
    });
    assert.match(codeVid.systemInstruction, /Python, FFmpeg, MoviePy, OpenCV, and Pillow/);
    assert.match(codeVid.userPrompt, /"outputFilePath": "out\/clip\.mp4"/);
  });

  it('returns honest 503 GEMINI_NOT_CONFIGURED when GEMINI_API_KEY is missing', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const result = await engineerAdvancedPrompt({
        action: 'generate',
        contentType: 'image',
        targetAi: 'nano_banana',
        generationMethod: 'ai_model',
        language: 'en',
        inputConfiguration: { subject: 'A lone lighthouse in mist' },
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
});

describe('ADVANCED PROMPT ENGINEER — Firestore Rules & Blueprint Sync', () => {
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');
  const blueprint = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf-8'));

  it('synchronizes PromptRecord and PromptPreset enums (including generationMethod and episodeId)', () => {
    const promptEntity = blueprint.entities.PromptRecord;
    const presetEntity = blueprint.entities.PromptPreset;
    assert.ok(promptEntity);
    assert.ok(presetEntity);
    assert.deepEqual(
      [...promptEntity.properties.contentType.enum].sort(),
      CONTENT_TYPE_OPTIONS.map((c) => c.id).sort()
    );
    assert.deepEqual(
      [...promptEntity.properties.targetAi.enum].sort(),
      TARGET_AI_OPTIONS.map((a) => a.id).sort()
    );
    assert.deepEqual(
      [...promptEntity.properties.generationMethod.enum].sort(),
      GENERATION_METHOD_OPTIONS.map((m) => m.id).sort()
    );
    assert.ok(promptEntity.properties.episodeId, 'Expected optional episodeId on PromptRecord');
    assert.deepEqual(
      [...presetEntity.properties.generationMethod.enum].sort(),
      GENERATION_METHOD_OPTIONS.map((m) => m.id).sort()
    );
    assert.ok(blueprint.firestore['/users/{userId}/prompts/{promptId}']);
    assert.ok(blueprint.firestore['/users/{userId}/promptPresets/{presetId}']);
  });

  it('enforces owner-only isolation, generationMethod validation, and episodeId bounds in firestore.rules', () => {
    assert.match(rulesText, /match \/prompts\/\{promptId\}/);
    assert.match(rulesText, /match \/promptPresets\/\{presetId\}/);
    assert.match(rulesText, /function isValidGenerationMethod\(val\)/);
    assert.match(rulesText, /function isValidPromptRecord\(data\)/);
    assert.match(rulesText, /function isValidPromptPreset\(data\)/);
    assert.match(rulesText, /episodeId/);
    assert.match(rulesText, /data\.inputConfiguration is map && data\.inputConfiguration\.keys\(\)\.size\(\) <= 60/);
  });
});
