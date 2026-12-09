import { auth } from '../lib/firebase';
import {
  GenerationMethod,
  PromptContentType,
  PromptEngineerResponse,
  PromptOutputLanguage,
  PromptRefineMode,
  TargetAiModel,
} from '../types/promptEngineer';
import { ProviderStatusItem, StorageProviderItem } from '../types/studio';

async function getAuthHeaders(): Promise<HeadersInit> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('برای ارسال درخواست باید وارد حساب کاربری خود شوید.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (data as { messageFa?: string; error?: string }).messageFa ||
      (data as { error?: string }).error ||
      `خطای سرور (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchProviderStatus(): Promise<{
  providers: ProviderStatusItem[];
  storageProviders: StorageProviderItem[];
}> {
  const res = await fetch('/api/providers/status');
  return parseJsonOrThrow(res);
}

export async function requestStoryGeneration<T = unknown>(payload: Record<string, unknown>): Promise<{
  ok: boolean;
  model: string;
  data: T;
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/story', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function requestAssistantReply(payload: {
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
}): Promise<{ ok: boolean; model: string; reply: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/assistant', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function requestContinuityAnalysis(payload: {
  projectTitle: string;
  visualStyle: string;
  characters: Array<{ name: string; appearance: string; clothing: string }>;
  scenes: Array<{
    sceneNumber: number;
    title: string;
    location: string;
    timeOfDay: string;
    description: string;
    dialogue: string;
  }>;
  model?: string;
}): Promise<{
  ok: boolean;
  model: string;
  data: {
    summary: string;
    issues: Array<{
      severity: string;
      area: string;
      description: string;
      recommendation: string;
    }>;
  };
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/continuity', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function requestTtsGeneration(payload: {
  text: string;
  voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  style?: string;
  model?: string;
}): Promise<{
  ok: boolean;
  model: string;
  voiceName: string;
  mimeType: string;
  sizeBytes: number;
  url?: string;
  audioDataUrl?: string;
  storageAdapter: 'local_workspace' | 'external_url';
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/tts', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function requestImageGenerationAdapter(payload: Record<string, unknown>): Promise<never> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/image', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function requestVideoGenerationAdapter(payload: Record<string, unknown>): Promise<never> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/video', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function requestMusicGenerationAdapter(payload: Record<string, unknown>): Promise<never> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/music', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function uploadLocalWorkspaceMedia(file: File): Promise<{
  ok: boolean;
  url: string;
  mimeType: string;
  sizeBytes: number;
  storageAdapter: 'local_workspace';
}> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('حجم فایل نباید بیشتر از ۵ مگابایت باشد.');
  }
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('خواندن فایل ناموفق بود.'));
    reader.readAsDataURL(file);
  });

  const headers = await getAuthHeaders();
  const res = await fetch('/api/storage/upload', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      base64Data,
      mimeType: file.type || 'application/octet-stream',
      filename: file.name.replace(/\.[^.]+$/, ''),
    }),
  });
  return parseJsonOrThrow(res);
}

export interface AdvancedPromptRequestPayload {
  action: 'generate' | 'refine';
  contentType: PromptContentType;
  targetAi: TargetAiModel;
  generationMethod: GenerationMethod;
  customTargetAi?: string;
  language: PromptOutputLanguage;
  inputConfiguration: Record<string, string | number | boolean>;
  userNotes?: string;
  clarificationAnswers?: Array<{ question: string; answer: string }>;
  existingPrompt?: string;
  refineMode?: PromptRefineMode;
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

export async function requestAdvancedPrompt(
  payload: AdvancedPromptRequestPayload
): Promise<PromptEngineerResponse> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/prompt-engineer', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function requestStoryArchitectAction<T = unknown>(
  payload: Record<string, unknown>
): Promise<{
  ok: boolean;
  model: string;
  action: string;
  data: T;
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/story-architect', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}
