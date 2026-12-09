import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type StorageProviderId = 'external_url' | 'local_workspace' | 'google_drive';

export interface StoredMediaResult {
  storageAdapter: StorageProviderId;
  url: string;
  mimeType: string;
  sizeBytes: number;
  filename: string;
}

export interface StorageProviderStatus {
  id: StorageProviderId;
  nameFa: string;
  configured: boolean;
  persistentAcrossRestarts: boolean;
  requiresOAuth: boolean;
  notesFa: string;
}

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const SAFE_MIME_EXT_MAP: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/mpeg': '.mp3',
  'audio/ogg': '.ogg',
  'audio/webm': '.weba',
  'audio/mp4': '.m4a',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};
const MAX_LOCAL_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB safety limit

export function getStorageProvidersStatus(): StorageProviderStatus[] {
  const driveClientId = Boolean(process.env.GOOGLE_DRIVE_CLIENT_ID);
  return [
    {
      id: 'external_url',
      nameFa: 'لینک مستقیم و مرجع خارجی (URL)',
      configured: true,
      persistentAcrossRestarts: true,
      requiresOAuth: false,
      notesFa: 'مناسب برای لینک‌های مستقیم تصویر، صدا و ویدیو بدون اشغال فضای پایگاه‌داده.',
    },
    {
      id: 'local_workspace',
      nameFa: 'فضای کاری سرور (Local Workspace)',
      configured: true,
      persistentAcrossRestarts: false,
      requiresOAuth: false,
      notesFa: 'مناسب برای پیش‌نمایش و فایل‌های تولیدی جلسه جاری (حداکثر ۵ مگابایت برای هر فایل).',
    },
    {
      id: 'google_drive',
      nameFa: 'گوگل درایو (Google Drive OAuth)',
      configured: driveClientId,
      persistentAcrossRestarts: true,
      requiresOAuth: true,
      notesFa: driveClientId
        ? 'آماده اتصال با مجوز کاربر.'
        : 'نیازمند فعال‌سازی OAuth گوگل در تنظیمات محیطی استودیو (فاز ۶).',
    },
  ];
}

export function saveBase64ToLocalWorkspace(
  base64Data: string,
  mimeType: string,
  originalName = 'asset'
): StoredMediaResult {
  const normalizedMime = mimeType.split(';')[0].trim().toLowerCase();
  const ext = SAFE_MIME_EXT_MAP[normalizedMime];
  if (!ext) {
    throw new Error('فرمت فایل مجاز نیست. فقط فرمت‌های ایمن تصویر (PNG/JPG/WEBP/GIF)، صدا و ویدیو پشتیبانی می‌شود.');
  }

  const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const buffer = Buffer.from(cleanBase64, 'base64');

  if (buffer.byteLength === 0) {
    throw new Error('فایل ارسال‌شده خالی است.');
  }

  if (buffer.byteLength > MAX_LOCAL_UPLOAD_BYTES) {
    throw new Error('حجم فایل بیش از ۵ مگابایت است.');
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const safeStem = originalName.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'asset';
  const filename = `${safeStem}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);

  fs.writeFileSync(fullPath, buffer);

  return {
    storageAdapter: 'local_workspace',
    url: `/uploads/${filename}`,
    mimeType,
    sizeBytes: buffer.byteLength,
    filename,
  };
}
