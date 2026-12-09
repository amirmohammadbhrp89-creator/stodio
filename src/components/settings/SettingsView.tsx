import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Save,
  Server,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { formatPersianNumber } from '../../lib/persian';
import {
  executeLegacySqliteImport,
  MigrationExecutionResult,
  MigrationPreviewResult,
  validateLegacyExportJson,
} from '../../services/migrationService';
import {
  ProjectLanguage,
  StorageAdapterType,
  VISUAL_STYLE_LABELS,
  VisualStyle,
} from '../../types/studio';

const SAMPLE_SQLITE_TEMPLATE = {
  sourceSystem: 'story-pixel-legacy-fastapi-sqlite',
  exportedAt: new Date().toISOString(),
  projects: [
    {
      id: 101,
      title: 'مسافر شهر شیشه‌ای (نمونه الگو)',
      description: 'فایل نمونه برای بررسی ساختار انتقال داده از نسخه SQLite پیشین.',
      genre: 'fantasy',
      visual_style: '2d_animation',
      language: 'fa',
      project_type: 'short_film',
      status: 'planning',
      episodes: [
        { id: 1, season_number: 1, episode_number: 1, title: 'بخش اول', synopsis: 'آغاز سفر', duration_seconds: 120 },
      ],
      characters: [
        {
          id: 1,
          name: 'کیان',
          role: 'قهرمان داستان',
          appearance_description: 'پسر جوان با موهای تیره و چشم‌های روشن',
          clothing: 'شنل سرمه‌ای و کوله چرمی',
        },
      ],
      scenes: [
        {
          id: 1,
          episode_id: 1,
          scene_number: 1,
          title: 'ورود به دروازه',
          description: 'کیان مقابل دروازه بلند شهر می‌ایستد.',
          location: 'ورودی شهر',
          time_of_day: 'غروب',
          duration_seconds: 8,
        },
      ],
      assets: [],
    },
  ],
};

export function SettingsView() {
  const { user, settings, updateSettings } = useAuth();
  const { providers, storageProviders } = useStudio();

  const [defaultTextModel, setDefaultTextModel] = useState(settings?.defaultTextModel || 'gemini-4-hydrogen');
  const [defaultVisualStyle, setDefaultVisualStyle] = useState<VisualStyle>(
    settings?.defaultVisualStyle || 'cinematic'
  );
  const [defaultProjectLanguage, setDefaultProjectLanguage] = useState<ProjectLanguage>(
    settings?.defaultProjectLanguage || 'fa'
  );
  const [preferredStorageProvider, setPreferredStorageProvider] = useState<StorageAdapterType>(
    settings?.preferredStorageProvider || 'external_url'
  );

  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    setDefaultTextModel(settings.defaultTextModel || 'gemini-4-hydrogen');
    setDefaultVisualStyle(settings.defaultVisualStyle || 'cinematic');
    setDefaultProjectLanguage(settings.defaultProjectLanguage || 'fa');
    setPreferredStorageProvider(settings.preferredStorageProvider || 'external_url');
  }, [settings]);

  // Migration Importer States
  const [migrationJsonText, setMigrationJsonText] = useState('');
  const [preview, setPreview] = useState<MigrationPreviewResult | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<MigrationExecutionResult | null>(null);
  const [migrationError, setMigrationError] = useState<string | null>(null);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg(null);
    setSettingsError(null);
    try {
      await updateSettings({
        defaultTextModel,
        defaultVisualStyle,
        defaultProjectLanguage,
        preferredStorageProvider,
      });
      setSettingsMsg('تنظیمات استودیو در Cloud Firestore ذخیره شد.');
    } catch (err) {
      setSettingsError(err instanceof Error ? err.message : 'ذخیره تنظیمات با خطا مواجه شد.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleMigrationFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setMigrationJsonText(text);
      setPreview(validateLegacyExportJson(text));
      setImportResult(null);
      setMigrationError(null);
    } finally {
      e.target.value = '';
    }
  };

  const handleValidateText = () => {
    setPreview(validateLegacyExportJson(migrationJsonText));
    setImportResult(null);
    setMigrationError(null);
  };

  const handleRunImport = async () => {
    if (!user || !preview?.valid || !preview.bundle) return;
    setImporting(true);
    setMigrationError(null);
    try {
      const result = await executeLegacySqliteImport(user.uid, preview.bundle);
      setImportResult(result);
    } catch (err) {
      setMigrationError(err instanceof Error ? err.message : 'انتقال داده‌ها با خطا مواجه شد.');
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([JSON.stringify(SAMPLE_SQLITE_TEMPLATE, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'story_pixel_sqlite_export_template.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-white">تنظیمات استودیو، سرویس‌ها و انتقال داده</h1>
        <p className="text-xs text-slate-400 mt-1">
          پیکربندی مدل‌های پیش‌فرض، وضعیت واقعی آداپتورهای AI و ابزار انتقال از پایگاه‌داده SQLite پیشین
        </p>
      </div>

      {/* Studio Preferences */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-bold text-white">تنظیمات پیش‌فرض کاربر</h2>
        <form onSubmit={handleSaveSettings} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1.5">مدل متنی پیش‌فرض (رایگان)</label>
            <select
              value={defaultTextModel}
              onChange={(e) => setDefaultTextModel(e.target.value)}
              className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            >
              <option value="gemini-4-hydrogen">gemini-4-hydrogen (پیشنهادی)</option>
              <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (سبک و سریع)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">سبک بصری پیش‌فرض</label>
            <select
              value={defaultVisualStyle}
              onChange={(e) => setDefaultVisualStyle(e.target.value as VisualStyle)}
              className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            >
              {(Object.keys(VISUAL_STYLE_LABELS) as VisualStyle[]).map((k) => (
                <option key={k} value={k}>
                  {VISUAL_STYLE_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">زبان پیش‌فرض پروژه‌ها</label>
            <select
              value={defaultProjectLanguage}
              onChange={(e) => setDefaultProjectLanguage(e.target.value as ProjectLanguage)}
              className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            >
              <option value="fa">فارسی</option>
              <option value="en">انگلیسی</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">آداپتور ذخیره‌سازی رسانه</label>
            <select
              value={preferredStorageProvider}
              onChange={(e) => setPreferredStorageProvider(e.target.value as StorageAdapterType)}
              className="w-full bg-[#161B28] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            >
              <option value="external_url">لینک مستقیم (External URL)</option>
              <option value="local_workspace">فضای کاری سرور</option>
              <option value="google_drive">گوگل درایو (نیازمند OAuth)</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between pt-2">
            <div className={`text-xs ${settingsError ? 'text-red-300' : 'text-emerald-300'}`}>
              {settingsError || settingsMsg}
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSettings ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Honest Provider & Storage Readiness Matrix */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-violet-400" />
            <h2 className="text-sm font-bold text-white">وضعیت واقعی سرویس‌های هوش مصنوعی</h2>
          </div>
          <div className="space-y-3">
            {providers.map((p) => (
              <div key={p.providerId} className="p-3.5 rounded-lg bg-[#161B28] border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{p.providerNameFa}</span>
                  <span
                    className={`text-[11px] font-medium ${
                      p.status === 'ready'
                        ? 'text-emerald-400'
                        : p.status === 'paid_key_required'
                        ? 'text-amber-300'
                        : 'text-red-300'
                    }`}
                  >
                    {p.status === 'ready'
                      ? 'متصل و آماده'
                      : p.status === 'paid_key_required'
                      ? 'غیرفعال (نیازمند کلید پولی)'
                      : 'پیکربندی‌نشده'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{p.messageFa}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-white">وضعیت آداپتورهای ذخیره‌سازی رسانه</h2>
          </div>
          <div className="space-y-3">
            {storageProviders.map((sp) => (
              <div key={sp.id} className="p-3.5 rounded-lg bg-[#161B28] border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{sp.nameFa}</span>
                  <span className={`text-[11px] font-medium ${sp.configured ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {sp.configured ? 'آماده استفاده' : 'در انتظار اتصال OAuth'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{sp.notesFa}</p>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-lg bg-[#0B0D13] border border-slate-800 flex items-start gap-2.5 text-[11px] text-slate-300 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              پایگاه‌داده Cloud Firestore بر بستر طرح رایگان (Spark / Free Tier) فعال است و هیچ فایل باینری حجیم درون اسناد Firestore ذخیره نمی‌شود.
            </span>
          </div>
        </section>
      </div>

      {/* Legacy SQLite Migration Importer (Phase 6) */}
      <section className="bg-[#12151F] border border-slate-800/80 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-violet-400" />
            <div>
              <h2 className="text-sm font-bold text-white">ابزار انتقال از نسخه پیشین (Python / FastAPI / SQLite)</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                فایل JSON خروجی گرفته شده از پایگاه‌داده SQLite قبلی را بارگذاری و اعتبارسنجی کنید تا پروژه‌ها، اپیزودها، شخصیت‌ها و صحنه‌ها با شناسه مرجع منتقل شوند.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={downloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دانلود الگوی JSON</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#161B28] hover:bg-slate-800 border border-slate-700 text-xs text-white cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>انتخاب فایل خروجی JSON</span>
            <input type="file" accept=".json,application/json" className="hidden" onChange={handleMigrationFile} />
          </label>
          <button
            type="button"
            disabled={!migrationJsonText.trim()}
            onClick={handleValidateText}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white disabled:opacity-50"
          >
            اعتبارسنجی ساختار داده
          </button>
        </div>

        <textarea
          rows={5}
          dir="ltr"
          value={migrationJsonText}
          onChange={(e) => setMigrationJsonText(e.target.value)}
          placeholder='{"projects": [...]}'
          className="w-full bg-[#161B28] border border-slate-700 rounded-lg p-3 text-xs font-mono-tabular text-slate-200"
        />

        {preview && (
          <div
            className={`p-4 rounded-lg border text-xs space-y-2 ${
              preview.valid
                ? 'bg-violet-600/10 border-violet-500/30 text-slate-200'
                : 'bg-red-500/10 border-red-500/30 text-red-200'
            }`}
          >
            {preview.valid ? (
              <>
                <div className="font-semibold text-white">پیش‌نمایش معتبر است و آماده انتقال به Firestore:</div>
                <div className="tabular-nums text-slate-300">
                  {formatPersianNumber(preview.counts.projects)} پروژه ·{' '}
                  {formatPersianNumber(preview.counts.episodes)} اپیزود ·{' '}
                  {formatPersianNumber(preview.counts.characters)} شخصیت ·{' '}
                  {formatPersianNumber(preview.counts.scenes)} صحنه ·{' '}
                  {formatPersianNumber(preview.counts.assets)} دارایی
                </div>
                <button
                  type="button"
                  disabled={importing}
                  onClick={handleRunImport}
                  className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white disabled:opacity-50"
                >
                  <span>{importing ? 'در حال انتقال و راستی‌آزمایی...' : 'اجرای انتقال واقعی به پایگاه‌داده'}</span>
                </button>
              </>
            ) : (
              <div>{preview.errors.join(' ')}</div>
            )}
          </div>
        )}

        {migrationError && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200">
            {migrationError}
          </div>
        )}

        {importResult && (
          <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              انتقال با موفقیت در Firestore تأیید شد:{' '}
              {formatPersianNumber(importResult.importedProjects)} پروژه،{' '}
              {formatPersianNumber(importResult.importedEpisodes)} اپیزود،{' '}
              {formatPersianNumber(importResult.importedCharacters)} شخصیت،{' '}
              {formatPersianNumber(importResult.importedScenes)} صحنه و{' '}
              {formatPersianNumber(importResult.importedAssets)} دارایی.
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
