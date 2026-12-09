import { Character, Episode, MediaAsset, Project, Scene, ScriptDoc, TimelineClip } from '../types/studio';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportProjectJsonPackage(payload: {
  project: Project;
  episodes: Episode[];
  characters: Character[];
  scenes: Scene[];
  script: ScriptDoc | null;
  assets: MediaAsset[];
  timeline: TimelineClip[];
}): { filename: string; bytes: number } {
  const json = JSON.stringify(
    {
      studio: 'STORY PIXEL AI',
      exportedAt: new Date().toISOString(),
      ...payload,
    },
    null,
    2
  );
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const filename = `${payload.project.id}_production_package.json`;
  triggerDownload(blob, filename);
  return { filename, bytes: blob.size };
}

export function exportScreenplayMarkdown(
  project: Project,
  script: ScriptDoc | null,
  scenes: Scene[],
  characters: Character[]
): { filename: string; bytes: number } {
  const lines: string[] = [
    `# ${project.title}`,
    ``,
    `> استودیو: STORY PIXEL AI | سبک: ${project.visualStyle} | ژانر: ${project.genre}`,
    ``,
  ];

  if (script?.synopsis) {
    lines.push('## خلاصه داستان', '', script.synopsis, '');
  }
  if (script?.fullStory) {
    lines.push('## داستان کامل', '', script.fullStory, '');
  }
  if (script?.screenplay) {
    lines.push('## فیلم‌نامه', '', script.screenplay, '');
  }

  if (characters.length > 0) {
    lines.push('## شخصیت‌ها', '');
    characters.forEach((c) => {
      lines.push(`### ${c.name} (${c.role})`, `- ظاهر: ${c.appearanceDescription}`, `- پوشش: ${c.clothing}`, '');
    });
  }

  if (scenes.length > 0) {
    lines.push('## فهرست صحنه‌ها', '');
    [...scenes]
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .forEach((s) => {
        lines.push(`### صحنه ${s.sceneNumber}: ${s.title}`);
        lines.push(`**مکان:** ${s.location} | **زمان:** ${s.timeOfDay} | **مدت:** ${s.durationSeconds} ثانیه`);
        lines.push('', s.description, '');
        if (s.dialogue) lines.push('**دیالوگ:**', s.dialogue, '');
        if (s.narration) lines.push('**نریشن:**', s.narration, '');
      });
  }

  const content = lines.join('\n');
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const filename = `${project.id}_screenplay.md`;
  triggerDownload(blob, filename);
  return { filename, bytes: blob.size };
}

export function escapeHtml(raw: string | number | undefined | null): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportStoryboardHtml(project: Project, scenes: Scene[]): { filename: string; bytes: number } {
  const sorted = [...scenes].sort((a, b) => a.orderIndex - b.orderIndex);
  const safeProjectTitle = escapeHtml(project.title);
  const cardsHtml = sorted
    .map(
      (s) => `
      <article style="border:1px solid #2d3348;border-radius:12px;padding:16px;background:#131722;break-inside:avoid;">
        <div style="font-size:12px;color:#a78bfa;margin-bottom:6px;">صحنه ${escapeHtml(s.sceneNumber)} · ${escapeHtml(s.location)} · ${escapeHtml(s.timeOfDay)} · ${escapeHtml(s.durationSeconds)}s</div>
        <h3 style="margin:0 0 8px 0;font-size:16px;color:#f8fafc;">${escapeHtml(s.title)}</h3>
        ${s.primaryImageUrl ? `<img src="${escapeHtml(s.primaryImageUrl)}" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px;margin-bottom:10px;" />` : ''}
        <p style="font-size:13px;line-height:1.7;color:#cbd5e1;margin:0 0 8px 0;">${escapeHtml(s.description)}</p>
        ${s.dialogue ? `<div style="font-size:12px;color:#e2e8f0;background:#0b0d13;padding:8px;border-radius:6px;"><strong>دیالوگ:</strong> ${escapeHtml(s.dialogue)}</div>` : ''}
      </article>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8" />
<title>${safeProjectTitle} — Storyboard</title>
</head>
<body style="background:#0b0d13;color:#f8fafc;font-family:Tahoma,sans-serif;padding:32px;max-width:1100px;margin:0 auto;">
  <header style="border-bottom:1px solid #2d3348;padding-bottom:16px;margin-bottom:24px;">
    <div style="font-size:12px;color:#94a3b8;">STORY PIXEL AI — استوری‌بورد تولید</div>
    <h1 style="margin:6px 0 0 0;font-size:24px;">${safeProjectTitle}</h1>
  </header>
  <section style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;">
    ${cardsHtml || '<p>هنوز صحنه‌ای ثبت نشده است.</p>'}
  </section>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const filename = `${project.id}_storyboard.html`;
  triggerDownload(blob, filename);
  return { filename, bytes: blob.size };
}

/**
 * Real HTML5 Canvas + MediaRecorder WebM animatic renderer.
 * Only succeeds when browser MediaRecorder produces a real non-empty video file.
 */
export async function renderRealAnimaticWebm(
  project: Project,
  scenes: Scene[],
  onProgress?: (pct: number) => void
): Promise<{ filename: string; bytes: number }> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('مرورگر شما از ضبط مستقیم MediaRecorder پشتیبانی نمی‌کند.');
  }
  const ordered = [...scenes].sort((a, b) => a.orderIndex - b.orderIndex);
  if (ordered.length === 0) {
    throw new Error('برای رندر ویدیوی انیماتیک حداقل یک صحنه لازم است.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ایجاد بوم گرافیکی Canvas ناموفق بود.');
  }

  const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  if (!mimeType) {
    throw new Error('کدک WebM در مرورگر پشتیبانی نمی‌شود.');
  }

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const loadedImages = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    ordered.map(
      (sc) =>
        new Promise<void>((resolve) => {
          if (!sc.primaryImageUrl) {
            loadedImages.set(sc.id, null);
            resolve();
            return;
          }
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            loadedImages.set(sc.id, img);
            resolve();
          };
          img.onerror = () => {
            loadedImages.set(sc.id, null);
            resolve();
          };
          img.src = sc.primaryImageUrl;
        })
    )
  );

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size === 0) {
        reject(new Error('فایل ویدیوی خروجی خالی تولید شد.'));
      } else {
        resolve(blob);
      }
    };
    recorder.onerror = () => reject(new Error('خطا در ضبط جریان ویدیویی WebM.'));
  });

  recorder.start(250);

  for (let i = 0; i < ordered.length; i += 1) {
    const sc = ordered[i];
    // Cap each animatic card preview duration between 1.5s and 4s for practical real-time WebM rendering
    const frameDurationMs = Math.min(4000, Math.max(1500, (sc.durationSeconds || 3) * 500));
    const img = loadedImages.get(sc.id);

    ctx.fillStyle = '#0B0D13';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (img) {
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      const grad = ctx.createLinearGradient(0, canvas.height * 0.55, 0, canvas.height);
      grad.addColorStop(0, 'rgba(11,13,19,0)');
      grad.addColorStop(1, 'rgba(11,13,19,0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#131624');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a78bfa';
    ctx.font = '600 22px Vazirmatn, sans-serif';
    ctx.fillText(`صحنه ${sc.sceneNumber} — ${sc.location} (${sc.timeOfDay})`, canvas.width - 56, canvas.height - 132);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 34px Vazirmatn, sans-serif';
    ctx.fillText(sc.title.slice(0, 64), canvas.width - 56, canvas.height - 82);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 20px Vazirmatn, sans-serif';
    ctx.fillText((sc.dialogue || sc.narration || sc.description).slice(0, 90), canvas.width - 56, canvas.height - 40);

    onProgress?.(Math.round(((i + 1) / ordered.length) * 100));
    await new Promise((r) => setTimeout(r, frameDurationMs));
  }

  recorder.stop();
  const blob = await stopped;
  const filename = `${project.id}_animatic.webm`;
  triggerDownload(blob, filename);
  return { filename, bytes: blob.size };
}
