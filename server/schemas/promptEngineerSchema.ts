import { z } from 'zod';

export const promptEngineerRequestSchema = z.object({
  action: z.enum(['generate', 'refine']).default('generate'),
  contentType: z.enum([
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
  ]),
  targetAi: z.enum(['claude', 'gemini', 'chatgpt', 'google_flow', 'nano_banana', 'other', 'custom']),
  generationMethod: z.enum(['code_based', 'ai_model', 'hybrid', 'automatic']).default('automatic'),
  customTargetAi: z.string().max(100).optional(),
  language: z.enum(['fa', 'en', 'bilingual']).default('en'),
  inputConfiguration: z
    .record(z.string().max(80), z.union([z.string().max(3000), z.number(), z.boolean()]))
    .default({}),
  userNotes: z.string().max(4000).optional(),
  clarificationAnswers: z
    .array(
      z.object({
        question: z.string().max(500),
        answer: z.string().max(1500),
      })
    )
    .max(5)
    .optional(),
  existingPrompt: z.string().max(20000).optional(),
  refineMode: z.enum(['improve', 'simplify', 'specialize', 'translate']).optional(),
  projectContext: z
    .object({
      title: z.string().max(160).optional(),
      genre: z.string().max(60).optional(),
      visualStyle: z.string().max(60).optional(),
      description: z.string().max(3000).optional(),
      synopsis: z.string().max(8000).optional(),
      fullStory: z.string().max(10000).optional(),
      screenplay: z.string().max(12000).optional(),
      episodeTitle: z.string().max(180).optional(),
      episodeSynopsis: z.string().max(4000).optional(),
      charactersSummary: z.string().max(4000).optional(),
      scenesSummary: z.string().max(4000).optional(),
    })
    .optional(),
  model: z.string().max(80).optional(),
});
