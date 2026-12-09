# STORY PIXEL AI — راهنمای استقرار، امنیت و انتقال از نسخه پیشین (SQLite)

**نام محصول:** STORY PIXEL AI  
**شعار:** From Imagination to Animation.

---

## ۱. نقشه انتقال از معماری پیشین (Python / FastAPI / SQLite)

از آنجا که فایل‌های کد و دیتابیس SQLite نسخه قبلی در مخزن فعلی موجود نبوده‌اند، هیچ داده‌ای به صورت فرضی یا ساختگی منتقل نشده است. در عوض، ساختار رابطه‌ای کامل در Cloud Firestore حفظ شده و ابزار واقعی انتقال در بخش **تنظیمات و انتقال داده** قرار گرفته است.

| جدول SQLite پیشین | مسیر کالکشن در Cloud Firestore | کلیدهای رابطه‌ای حفظ‌شده |
| :--- | :--- | :--- |
| `users` | `/users/{userId}` | `uid` |
| `projects` | `/projects/{projectId}` | `id`, `ownerId`, `legacySqliteId` |
| `episodes` | `/projects/{projectId}/episodes/{episodeId}` | `id`, `ownerId`, `projectId`, `legacySqliteId` |
| `characters` | `/projects/{projectId}/characters/{characterId}` | `id`, `ownerId`, `projectId`, `legacySqliteId` |
| `scenes` | `/projects/{projectId}/scenes/{sceneId}` | `id`, `ownerId`, `projectId`, `episodeId`, `characterIds[]`, `legacySqliteId` |
| `scripts` | `/projects/{projectId}/scripts/{scriptId}` | `id`, `ownerId`, `projectId`, `episodeId` |
| `media_assets` | `/projects/{projectId}/assets/{assetId}` | `id`, `ownerId`, `projectId`, `sceneId`, `characterId` |
| `generation_jobs` | `/projects/{projectId}/jobs/{jobId}` | `id`, `ownerId`, `projectId` |
| `production_history` | `/projects/{projectId}/history/{historyId}` | `id`, `ownerId`, `projectId` |

### مراحل انتقال واقعی داده‌های SQLite قدیمی:
1. از دیتابیس SQLite قبلی یک خروجی JSON مطابق الگوی قابل دانلود در صفحه **تنظیمات استودیو** تهیه کنید (`projects` شامل آرایه‌های `episodes`, `characters`, `scenes`, `assets`).
2. فایل JSON را در بخش «ابزار انتقال از نسخه پیشین» بارگذاری کنید تا پیش‌نمایش و تعداد رکوردها اعتبارسنجی شود.
3. دکمه **اجرای انتقال واقعی به پایگاه‌داده** را بزنید؛ سیستم پس از ثبت دسته‌ای (`writeBatch`)، وجود سند پروژه در سرور Firestore را راستی‌آزمایی می‌کند.

---

## ۲. پیکربندی سرویس‌ها و محدودیت‌های نسخه رایگان

| سرویس / قابلیت | وضعیت فعلی | نیازمندی اعتبارنامه یا طرح |
| :--- | :--- | :--- |
| **Firebase Auth (Google Sign-In) & Firestore** | متصل و مستقر با قوانین امنیتی | طرح رایگان Spark / AI Studio Free Tier (بدون نیاز به کارت بانکی) |
| **Gemini Text / Story / Assistant / Continuity** | پیاده‌سازی سمت سرور با `@google/genai` (`gemini-4-hydrogen`) | تنظیم `GEMINI_API_KEY` در Secrets سرور |
| **Gemini TTS (صداگذاری WAV)** | آداپتور فعال با `gemini-3.8-flash-lite-tts` | تنظیم `GEMINI_API_KEY` در Secrets سرور |
| **تولید تصویر (Nano Banana) / ویدیو (Omni) / موسیقی (Lyria)** | آداپتور ماژولار آماده (غیرفعال به صورت پیش‌فرض) | نیازمند کلید API پولی و تنظیم `ENABLE_PAID_MEDIA_MODELS="true"` |
| **ذخیره‌سازی گوگل درایو (Google Drive)** | آداپتور و معماری آماده (OAuth سمت کلاینت) | نیازمند فعال‌سازی OAuth گوگل (`GOOGLE_DRIVE_CLIENT_ID`) در فاز ۶ نهایی |

---

## ۳. اجرا و استقرار (Build & Deployment)

### اجرای محیط توسعه
```bash
npm install
npm run dev
```

### بررسی کیفیت، تست‌ها و قوانین امنیتی
```bash
npm run lint
npm run lint:rules
npm run test
```

### ساخت و اجرای نسخه تولید (Production)
```bash
npm run build
npm run start
```
سرور Express روی پورت `3000` (`0.0.0.0`) اجرا می‌شود و در حالت تولید فایل‌های ساخته‌شده در `dist/` را سرو می‌کند.
