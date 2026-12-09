import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { clampString, isValidBlueprintId, LIMITS, stripUndefined, validateSafeUrl } from '../src/lib/validation';
import { getProvidersMatrix, mapGeminiError, parseGeminiJson, resolveSafeTextModel } from '../server/services/geminiService';
import { saveBase64ToLocalWorkspace } from '../server/services/storageAdapter';
import { escapeHtml } from '../src/services/exportService';
import { STUDIO_HERO_IMAGE, STYLE_THUMBNAILS } from '../src/types/studio';

describe('STORY PIXEL AI — Validation & Blueprint Sync', () => {
  it('enforces safe ID regex and length bounds', () => {
    assert.equal(isValidBlueprintId('proj_123-abc'), true);
    assert.equal(isValidBlueprintId('../etc/passwd'), false);
    assert.equal(isValidBlueprintId(''), false);
    assert.equal(isValidBlueprintId('a'.repeat(129)), false);
  });

  it('clamps strings and strips undefined fields', () => {
    assert.equal(clampString('  hello  ', 4), 'hell');
    assert.equal(clampString('x'.repeat(200), LIMITS.TITLE_MAX).length, LIMITS.TITLE_MAX);
    const cleaned = stripUndefined({ a: 1, b: undefined, c: 'ok' });
    assert.deepEqual(cleaned, { a: 1, c: 'ok' });
  });

  it('allows only safe HTTP(S) or local studio asset URLs', () => {
    assert.equal(validateSafeUrl('https://example.com/a.png'), 'https://example.com/a.png');
    assert.equal(validateSafeUrl('/uploads/clip_1.wav'), '/uploads/clip_1.wav');
    assert.equal(validateSafeUrl('/images/studio_hero_backdrop_1794988534213.jpg'), '/images/studio_hero_backdrop_1794988534213.jpg');
    assert.equal(validateSafeUrl('javascript:alert(1)'), '');
    assert.equal(validateSafeUrl('data:text/html,<script>'), '');
  });

  it('serves hero and style thumbnails from public/images so production builds include them', () => {
    const assetUrls = [STUDIO_HERO_IMAGE, ...Object.values(STYLE_THUMBNAILS).filter(Boolean) as string[]];
    for (const url of assetUrls) {
      assert.ok(url.startsWith('/images/'), `Expected ${url} to start with /images/`);
      const diskPath = path.resolve(process.cwd(), 'public', url.replace(/^\//, ''));
      assert.equal(fs.existsSync(diskPath), true, `Missing static image in public/: ${diskPath}`);
    }
  });
});

describe('STORY PIXEL AI — Gemini Model, JSON Parsing & Security Hardening', () => {
  it('falls back to free-tier default gemini-4-hydrogen for unapproved or retired model names', () => {
    assert.equal(resolveSafeTextModel('gemini-1.5-flash'), 'gemini-4-hydrogen');
    assert.equal(resolveSafeTextModel('gemini-4-carbon'), 'gemini-4-hydrogen');
    assert.equal(resolveSafeTextModel('gemini-3.1-flash-lite'), 'gemini-3.1-flash-lite');
    assert.equal(resolveSafeTextModel(undefined), 'gemini-4-hydrogen');
  });

  it('parses raw, markdown-fenced, and prose-wrapped Gemini JSON responses cleanly', () => {
    assert.deepEqual(parseGeminiJson('{"ok":true}'), { ok: true });
    assert.deepEqual(parseGeminiJson('```json\n{"title":"تست"}\n```'), { title: 'تست' });
    assert.deepEqual(parseGeminiJson('Here is the JSON:\n{"episodes":[1,2]}\nDone.'), { episodes: [1, 2] });
  });

  it('distinguishes 400 bad requests from 403/API_KEY_INVALID auth errors', () => {
    const badReq = mapGeminiError(new Error('400 INVALID_ARGUMENT: schema too large'));
    assert.equal(badReq.statusCode, 400);
    assert.equal(badReq.error, 'GEMINI_BAD_REQUEST');

    const authErr = mapGeminiError(new Error('403 API_KEY_INVALID'));
    assert.equal(authErr.statusCode, 403);
    assert.equal(authErr.error, 'GEMINI_AUTH_ERROR');
  });

  it('blocks SVG uploads to prevent stored XSS and escapes HTML in storyboard export', () => {
    const svgBase64 = Buffer.from('<svg onload="alert(1)"></svg>').toString('base64');
    assert.throws(() => saveBase64ToLocalWorkspace(svgBase64, 'image/svg+xml', 'xss'), /فرمت فایل مجاز نیست/);

    const escaped = escapeHtml('<script>alert("xss")</script>');
    assert.equal(escaped.includes('<script>'), false);
    assert.equal(escaped, '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  });

  it('gates paid image/video/music adapters when ENABLE_PAID_MEDIA_MODELS is not true', () => {
    delete process.env.ENABLE_PAID_MEDIA_MODELS;
    const matrix = getProvidersMatrix();
    const img = matrix.find((m) => m.modality === 'image');
    const vid = matrix.find((m) => m.modality === 'video');
    const mus = matrix.find((m) => m.modality === 'music');
    assert.equal(img?.configured, false);
    assert.equal(vid?.configured, false);
    assert.equal(mus?.configured, false);
    assert.equal(img?.requiresPaidKey, true);
  });
});

describe('STORY PIXEL AI — Firestore Security Rules Cross-User Isolation Audit', () => {
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');

  it('starts with global default-deny catch-all', () => {
    assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  });

  it('enforces email_verified == true and ownerId matching on writes', () => {
    assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
    assert.match(rulesText, /data\.ownerId == request\.auth\.uid/);
  });

  it('prevents blanket list reads on projects and PII users collection', () => {
    assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*allow list:\s*if false;/);
    assert.match(rulesText, /allow list:\s*if isSignedIn\(\) && resource\.data\.ownerId == request\.auth\.uid;/);
    assert.equal(/allow\s+(read|list)\s*:\s*if\s+isSignedIn\(\)\s*;/.test(rulesText), false);
  });

  it('enforces Master Gate parent ownership check on subcollections and terminal job locking', () => {
    assert.match(rulesText, /isProjectOwner\(projectId\)/);
    assert.match(rulesText, /!\(existing\(\)\.status in \['completed', 'failed', 'unconfigured'\]\)/);
  });
});
