import { z } from 'zod';

const storyConfigSchema = z.object({
  format: z.enum([
    'feature_film',
    'tv_series',
    'mini_series',
    'animated_feature',
    'animated_series',
    'web_short_series',
    'documentary',
    'other',
  ]),
  customFormatLabel: z.string().max(120).optional(),
  episodeCount: z.number().int().min(1).max(60),
  episodeDurationMinutes: z.number().int().min(1).max(300),
  totalDurationMinutes: z.number().int().min(1).max(10000),
  customDurationNote: z.string().max(300).optional(),
  genres: z.array(z.string().max(40)).min(1).max(6),
  targetAudience: z.string().max(120),
  storyAtmosphere: z.string().max(240),
  timePeriod: z.string().max(160),
  locationSetting: z.string().max(240),
  narrativeTone: z.string().max(160),
  visualStyle: z.string().max(160),
  language: z.enum(['fa', 'en', 'bilingual']).default('fa'),
  endingType: z.string().max(80),
  extraNotes: z.string().max(2000).optional(),
});

const ideaSummarySchema = z.object({
  title: z.string().max(200),
  shortSummary: z.string().max(2500),
  corePremise: z.string().max(2500),
  genre: z.string().max(160),
  uniqueHook: z.string().max(1500),
  audienceAppeal: z.string().max(1500),
});

const bibleCharacterSchema = z.object({
  id: z.string().max(128).optional(),
  name: z.string().max(120),
  role: z.string().max(120),
  appearance: z.string().max(1500),
  clothing: z.string().max(1000),
  behaviorTraits: z.string().max(1200),
  relationships: z.string().max(1200),
  backstory: z.string().max(1500),
  arcAcrossEpisodes: z.string().max(1500),
});

const worldBibleSchema = z.object({
  characters: z.array(bibleCharacterSchema).max(30).default([]),
  locations: z
    .array(
      z.object({
        id: z.string().max(128).optional(),
        name: z.string().max(160),
        description: z.string().max(1500),
        visualSignature: z.string().max(1000),
        narrativeRole: z.string().max(1000),
      })
    )
    .max(30)
    .default([]),
  worldRules: z.array(z.string().max(600)).max(30).default([]),
  timelineEvents: z
    .array(
      z.object({
        id: z.string().max(128).optional(),
        orderLabel: z.string().max(80),
        episodeRef: z.string().max(80),
        eventTitle: z.string().max(200),
        impact: z.string().max(800),
      })
    )
    .max(40)
    .default([]),
  majorEvents: z.array(z.string().max(600)).max(30).default([]),
});

const sceneSchema = z.object({
  sceneId: z.string().max(128),
  sceneNumber: z.number().int().min(1).max(100),
  title: z.string().max(200),
  location: z.string().max(240),
  timeOfDay: z.string().max(80),
  visualAction: z.string().max(4000),
  characterMovements: z.string().max(2500),
  dialogue: z.string().max(6000),
  emotions: z.string().max(1200),
  directingNotes: z.string().max(2000),
  soundAtmosphere: z.string().max(1500),
  durationSeconds: z.number().int().min(5).max(3600),
});

const episodeSummarySchema = z.object({
  id: z.string().max(128).optional(),
  episodeNumber: z.number().int().min(1).max(200),
  title: z.string().max(200),
  summary: z.string().max(4000),
  mainEvent: z.string().max(2000),
  dramaticGoal: z.string().max(2000),
  storyProgression: z.string().max(2000),
  characterProgression: z.string().max(2000),
  prevConnection: z.string().max(2000),
  nextConnection: z.string().max(2000),
  climax: z.string().max(2000),
  endingStyle: z.enum(['cliffhanger', 'standard']),
  durationMinutes: z.number().int().min(1).max(600),
  scriptSummary: z.string().max(4000).optional(),
  charactersPresent: z.array(z.string().max(120)).max(40).optional(),
  scenes: z.array(sceneSchema).max(40).optional(),
  episodeEnding: z.string().max(3000).optional(),
});

export const storyArchitectRequestSchema = z.object({
  action: z.enum([
    'generate_idea',
    'generate_episodes',
    'generate_screenplay',
    'rewrite_scene',
    'polish_dialogues',
    'build_bible',
    'audit_bible',
    'generate_prompt_package',
  ]),
  config: storyConfigSchema,
  approvedIdea: ideaSummarySchema.optional(),
  previousIdeas: z.array(ideaSummarySchema).max(20).optional(),
  previousEpisodePlans: z
    .array(
      z.object({
        version: z.number().int(),
        titlesSummary: z.string().max(3000),
      })
    )
    .max(12)
    .optional(),
  episodes: z.array(episodeSummarySchema).max(60).optional(),
  targetEpisode: episodeSummarySchema.optional(),
  targetSceneId: z.string().max(128).optional(),
  worldBible: worldBibleSchema.optional(),
  includeCodeBased: z.boolean().optional().default(false),
  userInstruction: z.string().max(2500).optional(),
  model: z.string().max(80).optional(),
});

export type StoryArchitectRequestInput = z.infer<typeof storyArchitectRequestSchema>;
