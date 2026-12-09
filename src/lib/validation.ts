/**
 * Defensive payload sanitization and volumetric boundary checks
 * strictly synchronized with firebase-blueprint.json and firestore.rules.
 */

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const LIMITS = {
  ID_MAX: 128,
  TITLE_MAX: 160,
  SCENE_TITLE_MAX: 180,
  DESC_MAX: 3000,
  SYNOPSIS_MAX: 4000,
  SCENE_DESC_MAX: 4000,
  STORY_MAX: 40000,
  SCREENPLAY_MAX: 60000,
  PROMPT_MAX: 3000,
  URL_MAX: 1000,
  ASSET_URL_MAX: 2000,
  CHAR_NAME_MAX: 120,
  CHAR_ROLE_MAX: 100,
  REF_IMAGES_MAX: 10,
  SCENE_CHARS_MAX: 30,
};

export function clampString(value: string | undefined | null, maxLength: number): string {
  if (!value) return '';
  return value.trim().slice(0, maxLength);
}

export function isValidBlueprintId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= LIMITS.ID_MAX && ID_PATTERN.test(id);
}

export function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value;
    }
  }
  return clean as T;
}

export function validateSafeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('/src/assets/')
  ) {
    return trimmed.slice(0, LIMITS.ASSET_URL_MAX);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed.slice(0, LIMITS.ASSET_URL_MAX);
    }
    return '';
  } catch {
    return '';
  }
}
