import express from 'express';
import path from 'path';
import { z } from 'zod';
import dotenv from 'dotenv';
import { requireFirebaseAuth, AuthenticatedRequest } from './server/middleware/auth';
import { createRateLimiter } from './server/middleware/rateLimit';
import {
  analyzeProjectContinuity,
  engineerAdvancedPrompt,
  generateSpeechAudio,
  generateStoryContent,
  getProvidersMatrix,
  runContextAssistant,
} from './server/services/geminiService';
import { promptEngineerRequestSchema } from './server/schemas/promptEngineerSchema';
import { storyArchitectRequestSchema } from './server/schemas/storyArchitectSchema';
import { runStoryArchitectAction } from './server/services/storyArchitectService';
import { getStorageProvidersStatus, saveBase64ToLocalWorkspace } from './server/services/storageAdapter';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const aiRateLimiter = createRateLimiter(25, 60_000);

const storyRequestSchema = z.object({
  mode: z.enum([
    'concepts',
    'synopsis',
    'full_story',
    'screenplay',
    'scene_breakdown',
    'character_suggestions',
    'episode_structure',
  ]),
  idea: z.string().min(3).max(3000),
  projectTitle: z.string().min(1).max(160),
  genre: z.string().min(1).max(60),
  visualStyle: z.string().min(1).max(60),
  language: z.enum(['fa', 'en']).default('fa'),
  tone: z.string().max(80).default('دراماتیک و سینمایی'),
  targetAudience: z.string().max(100).default('عمومی / نوجوان و بزرگسال'),
  durationMinutes: z.number().int().min(1).max(240).default(5),
  sceneCount: z.number().int().min(1).max(30).default(6),
  existingSynopsis: z.string().max(12000).optional(),
  existingStory: z.string().max(40000).optional(),
  model: z.string().max(80).optional(),
});

const assistantRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  projectContext: z.object({
    title: z.string().max(160),
    genre: z.string().max(60),
    visualStyle: z.string().max(60),
    status: z.string().max(60),
    charactersSummary: z.string().max(4000),
    scenesSummary: z.string().max(4000),
    activeSceneText: z.string().max(4000).optional(),
  }),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(3000),
      })
    )
    .max(16)
    .default([]),
  model: z.string().max(80).optional(),
});

const continuityRequestSchema = z.object({
  projectTitle: z.string().min(1).max(160),
  visualStyle: z.string().min(1).max(60),
  characters: z
    .array(
      z.object({
        name: z.string().max(120),
        appearance: z.string().max(2500),
        clothing: z.string().max(1500),
      })
    )
    .max(30),
  scenes: z
    .array(
      z.object({
        sceneNumber: z.number().int(),
        title: z.string().max(180),
        location: z.string().max(200),
        timeOfDay: z.string().max(80),
        description: z.string().max(4000),
        dialogue: z.string().max(6000),
      })
    )
    .max(50),
  model: z.string().max(80).optional(),
});

const ttsRequestSchema = z.object({
  text: z.string().min(1).max(2000),
  voiceName: z.enum(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']).default('Kore'),
  style: z.string().max(200).optional(),
  model: z.string().max(80).optional(),
});

const localUploadSchema = z.object({
  base64Data: z.string().min(10).max(8_000_000),
  mimeType: z.string().min(3).max(100),
  filename: z.string().min(1).max(80).default('asset'),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Serve locally uploaded/generated workspace files safely
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(path.resolve(process.cwd(), 'uploads'))
  );

  // Health & Readiness Endpoint (never exposes secrets)
  app.get('/api/health', (_req, res) => {
    const providers = getProvidersMatrix();
    const storageProviders = getStorageProvidersStatus();
    res.json({
      status: 'ok',
      appName: 'STORY PIXEL AI',
      timestamp: new Date().toISOString(),
      providers,
      storageProviders,
    });
  });

  app.get('/api/providers/status', (_req, res) => {
    res.json({
      providers: getProvidersMatrix(),
      storageProviders: getStorageProvidersStatus(),
    });
  });

  // Phase 2 & 3: Gemini Text / Story / Script / Breakdown / Character Suggestions
  app.post('/api/ai/story', requireFirebaseAuth, aiRateLimiter, async (req: AuthenticatedRequest, res) => {
    const parsed = storyRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        details: parsed.error.flatten(),
        messageFa: 'اطلاعات ورودی تولید داستان معتبر نیست.',
      });
      return;
    }

    const result = await generateStoryContent(parsed.data);
    if (!result.ok) {
      res.status(result.statusCode).json(result);
      return;
    }
    res.json(result);
  });

  // Context-Aware Studio Assistant
  app.post('/api/ai/assistant', requireFirebaseAuth, aiRateLimiter, async (req: AuthenticatedRequest, res) => {
    const parsed = assistantRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        details: parsed.error.flatten(),
        messageFa: 'ساختار پیام دستیار نامعتبر است.',
      });
      return;
    }

    const result = await runContextAssistant(parsed.data);
    if (!result.ok) {
      res.status(result.statusCode).json(result);
      return;
    }
    res.json(result);
  });

  // Phase 4: Story & Visual Continuity Supervisor
  app.post('/api/ai/continuity', requireFirebaseAuth, aiRateLimiter, async (req: AuthenticatedRequest, res) => {
    const parsed = continuityRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        details: parsed.error.flatten(),
        messageFa: 'اطلاعات صحنه یا شخصیت‌ها برای بررسی پیوستگی معتبر نیست.',
      });
      return;
    }

    const result = await analyzeProjectContinuity(parsed.data);
    if (!result.ok) {
      res.status(result.statusCode).json(result);
      return;
    }
    res.json(result);
  });

  // Advanced Prompt Engineering Studio
  app.post('/api/ai/prompt-engineer', requireFirebaseAuth, aiRateLimiter, async (req: AuthenticatedRequest, res) => {
    const parsed = promptEngineerRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        details: parsed.error.flatten(),
        messageFa: 'تنظیمات یا پارامترهای ارسالی برای مهندسی پرامپت معتبر نیست.',
      });
      return;
    }

    const result = await engineerAdvancedPrompt(parsed.data);
    if (!result.ok) {
      res.status(result.statusCode).json(result);
      return;
    }
    res.json(result);
  });

  // AI Story Architect — Complete Cinematic Story Development System
  app.post('/api/ai/story-architect', requireFirebaseAuth, aiRateLimiter, async (req: AuthenticatedRequest, res) => {
    const parsed = storyArchitectRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        details: parsed.error.flatten(),
        messageFa: 'اطلاعات ارسالی برای معمار هوشمند داستان معتبر نیست.',
      });
      return;
    }

    const result = await runStoryArchitectAction(parsed.data);
    if (!result.ok) {
      res.status(result.statusCode).json(result);
      return;
    }
    res.json(result);
  });

  // Phase 3: Modular Voice & Audio TTS Adapter
  app.post('/api/ai/tts', requireFirebaseAuth, aiRateLimiter, async (req: AuthenticatedRequest, res) => {
    const parsed = ttsRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        details: parsed.error.flatten(),
        messageFa: 'متن یا تنظیمات صدای ورودی معتبر نیست.',
      });
      return;
    }

    const result = await generateSpeechAudio(parsed.data);
    if (!result.ok) {
      res.status(result.statusCode).json(result);
      return;
    }

    // Store generated WAV inside local workspace adapter so Firestore stays blob-free
    try {
      const stored = saveBase64ToLocalWorkspace(result.base64Audio, result.mimeType, `tts_${result.voiceName}`);
      res.json({
        ok: true,
        model: result.model,
        voiceName: result.voiceName,
        mimeType: result.mimeType,
        sizeBytes: stored.sizeBytes,
        url: stored.url,
        storageAdapter: stored.storageAdapter,
      });
    } catch {
      res.json({
        ok: true,
        model: result.model,
        voiceName: result.voiceName,
        mimeType: result.mimeType,
        sizeBytes: result.byteLength,
        audioDataUrl: `data:${result.mimeType};base64,${result.base64Audio}`,
        storageAdapter: 'external_url',
      });
    }
  });

  // Phase 3: Honest Image / Video / Music Adapter Gateways (no fake success; paid tier strictly gated)
  app.post('/api/ai/image', requireFirebaseAuth, aiRateLimiter, (_req, res) => {
    const imageProvider = getProvidersMatrix().find((p) => p.modality === 'image');
    res.status(503).json({
      ok: false,
      status: imageProvider?.status ?? 'paid_key_required',
      provider: imageProvider?.providerId,
      model: imageProvider?.defaultModel,
      requiresPaidKey: true,
      messageFa:
        imageProvider?.messageFa ??
        'تولید تصویر نیازمند فعال‌سازی کلید API پولی است. تصویر واقعی تولید نشد.',
    });
  });

  app.post('/api/ai/video', requireFirebaseAuth, aiRateLimiter, (_req, res) => {
    const videoProvider = getProvidersMatrix().find((p) => p.modality === 'video');
    res.status(503).json({
      ok: false,
      status: videoProvider?.status ?? 'paid_key_required',
      provider: videoProvider?.providerId,
      model: videoProvider?.defaultModel,
      requiresPaidKey: true,
      messageFa:
        videoProvider?.messageFa ??
        'تولید ویدیو نیازمند فعال‌سازی کلید API پولی است. ویدیوی جعلی تولید نمی‌شود.',
    });
  });

  app.post('/api/ai/music', requireFirebaseAuth, aiRateLimiter, (_req, res) => {
    const musicProvider = getProvidersMatrix().find((p) => p.modality === 'music');
    res.status(503).json({
      ok: false,
      status: musicProvider?.status ?? 'paid_key_required',
      provider: musicProvider?.providerId,
      model: musicProvider?.defaultModel,
      requiresPaidKey: true,
      messageFa:
        musicProvider?.messageFa ??
        'تولید موسیقی Lyria نیازمند کلید API پولی است.',
    });
  });

  // Modular Local Workspace Media Upload (keeps binary files out of Firestore)
  app.post('/api/storage/upload', requireFirebaseAuth, aiRateLimiter, (req, res) => {
    const parsed = localUploadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        messageFa: 'فایل ارسالی نامعتبر است یا حجم آن بیش از حد مجاز است.',
      });
      return;
    }

    try {
      const stored = saveBase64ToLocalWorkspace(
        parsed.data.base64Data,
        parsed.data.mimeType,
        parsed.data.filename
      );
      res.json({ ok: true, ...stored });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: 'UPLOAD_FAILED',
        messageFa: err instanceof Error ? err.message : 'ذخیره‌سازی فایل با خطا مواجه شد.',
      });
    }
  });

  // Return structured JSON 404 for unknown API endpoints instead of SPA HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({
      ok: false,
      error: 'API_NOT_FOUND',
      messageFa: 'مسیر درخواستی در سرور یافت نشد.',
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    // Backward compatibility for existing Firestore projects storing /src/assets/images/* URLs
    app.use('/src/assets/images', express.static(path.join(distDir, 'images')));
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`STORY PIXEL AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start STORY PIXEL AI server:', err);
  process.exit(1);
});
