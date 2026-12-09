# راهنمای انتشار عمومی STORY PIXEL AI روی Render (رایگان و بدون نیاز به Google Cloud)

این پروژه کاملاً برای استقرار مستقیم روی **Render** (و همچنین Koyeb، Railway و لیارا) آماده شده است.

## مرحله ۱: انتقال کد به GitHub
1. در نوار بالای AI Studio روی گزینه **Save to GitHub** (یا **Download** و سپس آپلود در یک مخزن جدید GitHub) کلیک کنید.

## مرحله ۲: ساخت سرویس رایگان روی Render
1. وارد [dashboard.render.com](https://dashboard.render.com) شوید.
2. روی **New +** و سپس **Blueprint** بزنید (چون فایل `render.yaml` از قبل آماده شده است).
3. مخزن GitHub پروژه را انتخاب کنید.
4. در بخش **Environment Variables** مقدار متغیر `GEMINI_API_KEY` (کلید رایگان Gemini از AI Studio) را وارد کنید.
5. روی **Apply** کلیک کنید. پس از حدود ۲ دقیقه، لینک عمومی شما با فرمت زیر ساخته می‌شود:
   `https://story-pixel-ai.onrender.com`

*(اگر به جای Blueprint از گزینه **Web Service** استفاده کردید، Build Command را `npm install --include=dev && npm run build` و Start Command را `npm start` قرار دهید.)*

## مرحله ۳: فعال‌سازی ورود با گوگل روی دامنه جدید
برای اینکه دکمه ورود با گوگل روی دامنه `.onrender.com` کار کند:
1. وارد کنسول Firebase پروژه شوید (**Authentication → Settings → Authorized domains**).
2. روی **Add domain** بزنید و دامنه سرویس Render خود (مثلاً `story-pixel-ai.onrender.com`) را اضافه کنید.
