import React from 'react';
import { Clapperboard, Film, Layers, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { STUDIO_HERO_IMAGE } from '../../types/studio';

export function LoginView() {
  const { signInWithGoogle, signingIn, authError, dbOnline } = useAuth();

  return (
    <div className="min-h-screen bg-[#0B0D13] text-slate-100 grid lg:grid-cols-12" dir="rtl">
      <div className="lg:col-span-5 flex flex-col justify-between p-8 sm:p-12 border-l border-slate-800/70 bg-[#0F121B]">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 text-violet-400">
            <Clapperboard className="w-6 h-6" />
            <span className="font-mono-tabular text-sm font-semibold tracking-wider text-slate-100" dir="ltr">
              STORY PIXEL AI
            </span>
          </div>
          <p className="text-xs text-slate-400 font-mono-tabular" dir="ltr">
            From Imagination to Animation.
          </p>
        </div>

        <div className="my-12 space-y-6">
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug">
              استودیوی یکپارچه تولید فیلم و انیمیشن با هوش مصنوعی
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              ایده‌پردازی، نگارش فیلم‌نامه، طراحی شخصیت‌های همسان، مدیریت صحنه‌ها، استوری‌بورد و تدوین نهایی را در یک فضای کارگردانی واحد و امن مدیریت کنید.
            </p>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-800/70">
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <Film className="w-4 h-4 text-violet-400 shrink-0" />
              <span>پایپ‌لاین کامل از ایده و فیلم‌نامه تا استوری‌بورد و تایم‌لاین</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <Layers className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>پروفایل یکپارچه شخصیت برای حفظ انسجام بصری در تمام صحنه‌ها</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>ذخیره‌سازی اختصاصی و ایزوله‌شده با حساب کاربری گوگل و Cloud Firestore</span>
            </div>
          </div>

          {!dbOnline && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              اتصال به سرور پایگاه‌داده برقرار نشد. لطفاً وضعیت شبکه خود را بررسی کنید.
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={signingIn}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            <span>{signingIn ? 'در حال اتصال به گوگل...' : 'ورود با حساب گوگل'}</span>
          </button>
        </div>

        <footer className="text-xs text-slate-500 flex items-center justify-between border-t border-slate-800/60 pt-4">
          <span>نسخه استودیو مبتنی بر ابر رایگان</span>
          <span className="font-mono-tabular" dir="ltr">STORY PIXEL AI</span>
        </footer>
      </div>

      <div className="lg:col-span-7 relative hidden lg:block overflow-hidden bg-[#0B0D13]">
        <img
          src={STUDIO_HERO_IMAGE}
          alt="استودیوی کارگردانی STORY PIXEL AI"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D13] via-[#0B0D13]/35 to-transparent" />
        <div className="absolute bottom-10 right-10 left-10 max-w-xl space-y-2">
          <div className="text-xs text-violet-300 font-medium">
            کارگردانی · فیلم‌نامه · استوری‌بورد · تدوین
          </div>
          <p className="text-lg font-semibold text-white leading-relaxed">
            تمام ابزارهای پیش‌تولید، تولید و مونتاژ انیمیشن در یک میز کار حرفه‌ای.
          </p>
        </div>
      </div>
    </div>
  );
}
