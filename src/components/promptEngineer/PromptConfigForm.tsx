import React, { useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import {
  ASPECT_RATIO_OPTIONS,
  AUDIO_DELIVERY_OPTIONS,
  AUDIO_LANGUAGE_OPTIONS,
  AUDIO_OUTPUT_FORMAT_OPTIONS,
  AUDIO_TYPE_OPTIONS,
  CAMERA_ANGLE_OPTIONS,
  CAMERA_DISTANCE_OPTIONS,
  CAMERA_MOVEMENT_OPTIONS,
  COLOR_PALETTE_OPTIONS,
  DEPTH_OF_FIELD_OPTIONS,
  IMAGE_ART_STYLE_OPTIONS,
  IMAGE_TYPE_OPTIONS,
  LENS_TYPE_OPTIONS,
  LIGHTING_OPTIONS,
  MUSIC_GENRE_OPTIONS,
  MUSIC_STYLE_OPTIONS,
  PromptContentType,
  RESOLUTION_OPTIONS,
  SelectOption,
  STORY_GENRE_OPTIONS,
  VIDEO_AUDIO_OPTIONS,
  VIDEO_BITRATE_OPTIONS,
  VIDEO_DURATION_OPTIONS,
  VIDEO_FPS_OPTIONS,
  VIDEO_OUTPUT_FORMAT_OPTIONS,
  VIDEO_QUALITY_OPTIONS,
  VIDEO_STYLE_OPTIONS,
  VIDEO_TYPE_OPTIONS,
} from '../../types/promptEngineer';

export type ConfigValue = string | number | boolean;
export type ConfigMap = Record<string, ConfigValue>;

interface PromptConfigFormProps {
  contentType: PromptContentType;
  config: ConfigMap;
  onChange: (key: string, value: ConfigValue) => void;
}

const inputClass =
  'w-full bg-[#0E111A] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500 transition-colors';
const labelClass = 'block text-xs font-medium text-slate-300 mb-1.5';

function SelectWithCustom({
  label,
  fieldKey,
  customKey,
  options,
  config,
  onChange,
  customPlaceholder = 'مقدار دلخواه را بنویسید...',
}: {
  label: string;
  fieldKey: string;
  customKey?: string;
  options: SelectOption[];
  config: ConfigMap;
  onChange: (k: string, v: ConfigValue) => void;
  customPlaceholder?: string;
}) {
  const val = String(config[fieldKey] ?? '');
  const resolvedCustomKey = customKey || `${fieldKey}Custom`;
  return (
    <div className="space-y-2">
      <label className={labelClass}>{label}</label>
      <select
        value={val}
        onChange={(e) => onChange(fieldKey, e.target.value)}
        className={inputClass}
      >
        <option value="">انتخاب کنید...</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {val === 'custom' && (
        <input
          type="text"
          value={String(config[resolvedCustomKey] ?? '')}
          onChange={(e) => onChange(resolvedCustomKey, e.target.value)}
          placeholder={customPlaceholder}
          className={inputClass}
        />
      )}
    </div>
  );
}

function TextField({
  label,
  fieldKey,
  config,
  onChange,
  placeholder,
  multiline = false,
  dir,
}: {
  label: string;
  fieldKey: string;
  config: ConfigMap;
  onChange: (k: string, v: ConfigValue) => void;
  placeholder?: string;
  multiline?: boolean;
  dir?: 'rtl' | 'ltr' | 'auto';
}) {
  const val = String(config[fieldKey] ?? '');
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {multiline ? (
        <textarea
          rows={3}
          dir={dir || 'auto'}
          value={val}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          placeholder={placeholder}
          className={`${inputClass} resize-y`}
        />
      ) : (
        <input
          type="text"
          dir={dir || 'auto'}
          value={val}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          placeholder={placeholder}
          className={inputClass}
        />
      )}
    </div>
  );
}

export function PromptConfigForm({ contentType, config, onChange }: PromptConfigFormProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const renderImageFields = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <SelectWithCustom
          label="نوع تصویر"
          fieldKey="imageType"
          options={IMAGE_TYPE_OPTIONS}
          config={config}
          onChange={onChange}
        />
        <SelectWithCustom
          label="سبک هنری"
          fieldKey="artStyle"
          options={IMAGE_ART_STYLE_OPTIONS}
          config={config}
          onChange={onChange}
        />
        <SelectWithCustom
          label="ابعاد (نسبت تصویر)"
          fieldKey="aspectRatio"
          options={ASPECT_RATIO_OPTIONS}
          config={config}
          onChange={onChange}
          customPlaceholder="مثال: 5:4 یا 1920x1080"
        />
        <SelectWithCustom
          label="کیفیت و وضوح"
          fieldKey="resolution"
          options={RESOLUTION_OPTIONS}
          config={config}
          onChange={onChange}
          customPlaceholder="مثال: 8K یا 3000x2000"
        />
        <SelectWithCustom
          label="نورپردازی"
          fieldKey="lighting"
          options={LIGHTING_OPTIONS}
          config={config}
          onChange={onChange}
        />
        <SelectWithCustom
          label="رنگ‌بندی و پالت"
          fieldKey="colorPalette"
          options={COLOR_PALETTE_OPTIONS}
          config={config}
          onChange={onChange}
        />
      </div>

      <TextField
        label="موضوع اصلی تصویر"
        fieldKey="subject"
        config={config}
        onChange={onChange}
        multiline
        placeholder="مثال: یک دختر کاوشگر نوجوان با فانوس برنجی در کتابخانه معلق میان ابرها"
      />

      {/* Camera & Optical Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-800/60">
        <SelectWithCustom
          label="زاویه دوربین"
          fieldKey="cameraAngle"
          options={CAMERA_ANGLE_OPTIONS}
          config={config}
          onChange={onChange}
        />
        <SelectWithCustom
          label="نوع لنز"
          fieldKey="lensType"
          options={LENS_TYPE_OPTIONS}
          config={config}
          onChange={onChange}
          customPlaceholder="مثال: 40mm vintage cine lens"
        />
        <SelectWithCustom
          label="فاصله دوربین"
          fieldKey="cameraDistance"
          options={CAMERA_DISTANCE_OPTIONS}
          config={config}
          onChange={onChange}
        />
        <SelectWithCustom
          label="عمق میدان (Depth of Field)"
          fieldKey="depthOfField"
          options={DEPTH_OF_FIELD_OPTIONS}
          config={config}
          onChange={onChange}
        />
      </div>

      {/* Collapsible Advanced Visual Image Fields */}
      <div className="border-t border-slate-800/80 pt-3">
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          className="flex items-center gap-2 text-xs font-semibold text-violet-300 hover:text-violet-200 transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>تنظیمات بصری پیشرفته (ترکیب‌بندی، پس‌زمینه، تعداد سوژه‌ها، چهره، لباس، متن و موارد ناخواسته)</span>
          {advancedOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {advancedOpen && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <TextField
              label="ترکیب‌بندی (Composition)"
              fieldKey="composition"
              config={config}
              onChange={onChange}
              placeholder="مثال: قانون یک‌سوم، تقارن مرکزی، خطوط راهنما"
            />
            <TextField
              label="پس‌زمینه و محیط"
              fieldKey="environment"
              config={config}
              onChange={onChange}
              placeholder="توصیف مکان، بافت‌ها و عمق پس‌زمینه"
            />
            <TextField
              label="تعداد سوژه‌ها"
              fieldKey="subjectCount"
              config={config}
              onChange={onChange}
              placeholder="مثال: یک شخصیت اصلی در پیش‌زمینه"
            />
            <TextField
              label="حالت چهره و احساسات"
              fieldKey="moodExpression"
              config={config}
              onChange={onChange}
              placeholder="مثال: کنجکاو، شگفت‌زده، آرام و متفکر"
            />
            <TextField
              label="لباس و جزئیات ظاهری"
              fieldKey="clothingAppearance"
              config={config}
              onChange={onChange}
              placeholder="رنگ لباس، جنس پارچه، اکسسوری‌ها و جزئیات"
            />
            <div>
              <label className={labelClass}>وجود متن در تصویر</label>
              <select
                value={String(config.textInImage ?? 'no')}
                onChange={(e) => onChange('textInImage', e.target.value)}
                className={inputClass}
              >
                <option value="no">خیر (بدون متن داخل تصویر)</option>
                <option value="yes">بله (متن مشخص درج شود)</option>
              </select>
            </div>
            {String(config.textInImage ?? 'no') === 'yes' && (
              <TextField
                label="متن دقیق داخل تصویر"
                fieldKey="textInImageContent"
                config={config}
                onChange={onChange}
                placeholder="عبارت دقیق برای نمایش در پوستر یا تصویر"
              />
            )}
            <div className="md:col-span-2 lg:col-span-3">
              <TextField
                label="موارد ناخواسته (Negative Prompt)"
                fieldKey="negativeElements"
                config={config}
                onChange={onChange}
                dir="ltr"
                placeholder="blurry, low resolution, extra fingers, watermark, text distortion"
              />
            </div>
          </div>
        )}
      </div>
    </>
  );

  const renderVideoOrAnimationFields = () => {
    const multiScene = String(config.multiSceneMode ?? 'single');
    return (
      <>
        {/* Core Video Type & Technical Specs */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-slate-400">مشخصات فنی ویدئو</div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <SelectWithCustom
              label={contentType === 'animation' ? 'نوع انیمیشن / ویدئو' : 'نوع ویدئو'}
              fieldKey="videoType"
              options={VIDEO_TYPE_OPTIONS}
              config={config}
              onChange={onChange}
            />
            <SelectWithCustom
              label="مدت‌زمان"
              fieldKey="duration"
              options={VIDEO_DURATION_OPTIONS}
              config={config}
              onChange={onChange}
              customPlaceholder="مثال: 45 ثانیه"
            />
            <SelectWithCustom
              label="نسبت تصویر"
              fieldKey="aspectRatio"
              options={ASPECT_RATIO_OPTIONS}
              config={config}
              onChange={onChange}
            />
            <SelectWithCustom
              label="رزولوشن"
              fieldKey="resolution"
              options={RESOLUTION_OPTIONS}
              config={config}
              onChange={onChange}
            />
            <SelectWithCustom
              label="نرخ فریم (FPS)"
              fieldKey="fps"
              options={VIDEO_FPS_OPTIONS}
              config={config}
              onChange={onChange}
              customPlaceholder="مثال: 48fps"
            />
            <SelectWithCustom
              label="فرمت خروجی"
              fieldKey="outputFormat"
              options={VIDEO_OUTPUT_FORMAT_OPTIONS}
              config={config}
              onChange={onChange}
            />
            <SelectWithCustom
              label="کیفیت خروجی"
              fieldKey="qualityPreset"
              options={VIDEO_QUALITY_OPTIONS}
              config={config}
              onChange={onChange}
            />
            <SelectWithCustom
              label="نرخ بیت (Bitrate — در صورت نیاز)"
              fieldKey="bitrate"
              options={VIDEO_BITRATE_OPTIONS}
              config={config}
              onChange={onChange}
              customPlaceholder="مثال: 25 Mbps CBR"
            />
          </div>
        </div>

        {/* Directing & Visual Style */}
        <div className="space-y-3 pt-3 border-t border-slate-800/70">
          <div className="text-xs font-semibold text-slate-400">کارگردانی، سبک بصری و صحنه</div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <SelectWithCustom
              label="سبک بصری"
              fieldKey="visualStyle"
              options={VIDEO_STYLE_OPTIONS}
              config={config}
              onChange={onChange}
            />
            <SelectWithCustom
              label="حرکت دوربین"
              fieldKey="cameraMovement"
              options={CAMERA_MOVEMENT_OPTIONS}
              config={config}
              onChange={onChange}
            />
            <SelectWithCustom
              label="نورپردازی"
              fieldKey="lighting"
              options={LIGHTING_OPTIONS}
              config={config}
              onChange={onChange}
            />
            <SelectWithCustom
              label="رنگ‌بندی"
              fieldKey="colorPalette"
              options={COLOR_PALETTE_OPTIONS}
              config={config}
              onChange={onChange}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label="حرکت شخصیت‌ها و سوژه اصلی"
              fieldKey="subjectMotion"
              config={config}
              onChange={onChange}
              multiline
              placeholder="مثال: شخصیت اصلی به آرامی در خیابان بارانی قدم می‌زند و به سمت دوربین برمی‌گردد"
            />
            <TextField
              label="اتفاقات کلیدی صحنه"
              fieldKey="mainEvent"
              config={config}
              onChange={onChange}
              multiline
              placeholder="شرح دقیق رخدادهای صحنه از شروع تا نقطه اوج..."
            />
          </div>
        </div>

        {/* Multi-shot & Audio Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#0E111A] border border-slate-800/80 rounded-lg p-3.5">
          <div>
            <label className={labelClass}>حالت نماها و چندصحنه‌ای</label>
            <select
              value={multiScene}
              onChange={(e) => onChange('multiSceneMode', e.target.value)}
              className={inputClass}
            >
              <option value="single">تک‌پرامپت (یک صحنه واحد)</option>
              <option value="coherent_multi">چند نمای پیوسته و منسجم (حفظ ثبات)</option>
              <option value="independent_multi">چند نمای مجزا و مستقل</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>تعداد نماها (Shots)</label>
            <input
              type="number"
              min={1}
              max={12}
              value={Number(config.shotCount ?? config.multiSceneCount ?? (multiScene === 'single' ? 1 : 3))}
              onChange={(e) => {
                const count = Math.max(1, Math.min(12, Number(e.target.value) || 1));
                onChange('shotCount', count);
                onChange('multiSceneCount', count);
              }}
              className={inputClass}
            />
          </div>
          <SelectWithCustom
            label="صدا و موسیقی صحنه"
            fieldKey="audioPreference"
            options={VIDEO_AUDIO_OPTIONS}
            config={config}
            onChange={onChange}
          />
        </div>

        {/* Collapsible Advanced Timing & Consistency Settings */}
        <div className="border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={() => setAdvancedOpen((v) => !v)}
            className="flex items-center gap-2 text-xs font-semibold text-violet-300 hover:text-violet-200 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>تنظیمات پیشرفته زمان‌بندی نماها، انتقال بین صحنه‌ها و ثبات شخصیت‌ها و محیط</span>
            {advancedOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {advancedOpen && (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <TextField label="زمان‌بندی نماها" fieldKey="cameraTiming" config={config} onChange={onChange} placeholder="مثال: ثانیه ۰ تا ۳ نمای باز، ۳ تا ۸ کلوزآپ" />
                <TextField label="انتقال بین صحنه‌ها (Transition)" fieldKey="transition" config={config} onChange={onChange} placeholder="مثال: کات نرم، دیزالو، محو به سیاهی" />
                <TextField label="شروع صحنه" fieldKey="sceneStart" config={config} onChange={onChange} placeholder="وضعیت ابتدایی کادر و سوژه" />
                <TextField label="واکنش شخصیت" fieldKey="characterReaction" config={config} onChange={onChange} placeholder="تغییر حالت چهره یا زبان بدن" />
                <TextField label="پایان صحنه" fieldKey="sceneEnd" config={config} onChange={onChange} placeholder="فریم پایانی صحنه" />
                <TextField label="جزئیات صدا یا دیالوگ" fieldKey="audioNotes" config={config} onChange={onChange} placeholder="مثال: صدای باران آرام + موسیقی پیانو" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-slate-800/60">
                <TextField label="ثبات شخصیت‌ها در کل نماها" fieldKey="consistencyCharacters" config={config} onChange={onChange} placeholder="سن، ساختار چهره و جثه ثابت" />
                <TextField label="ثبات لباس" fieldKey="consistencyClothing" config={config} onChange={onChange} placeholder="جزئیات لباس بدون تغییر بین شات‌ها" />
                <TextField label="ثبات محیط و لوکیشن" fieldKey="consistencyEnvironment" config={config} onChange={onChange} placeholder="معماری و چیدمان یکسان" />
                <TextField label="ثبات نورپردازی" fieldKey="consistencyLighting" config={config} onChange={onChange} placeholder="زاویه و دمای رنگ نور ثابت" />
                <TextField label="ثبات رنگ‌بندی" fieldKey="consistencyPalette" config={config} onChange={onChange} placeholder="پالت رنگ واحد در تمام نماها" />
              </div>
            </div>
          )}
        </div>
      </>
    );
  };

  const renderAudioFields = () => {
    const voiceLang = String(config.voiceLanguage ?? 'fa');
    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <SelectWithCustom
            label="نوع خروجی صدا"
            fieldKey="audioType"
            options={AUDIO_TYPE_OPTIONS}
            config={config}
            onChange={onChange}
          />
          <div>
            <label className={labelClass}>زبان</label>
            <select
              value={voiceLang}
              onChange={(e) => onChange('voiceLanguage', e.target.value)}
              className={inputClass}
            >
              {AUDIO_LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>نوع صدا</label>
            <select
              value={String(config.voiceGender ?? 'neutral')}
              onChange={(e) => onChange('voiceGender', e.target.value)}
              className={inputClass}
            >
              <option value="male">مرد (Male)</option>
              <option value="female">زن (Female)</option>
              <option value="child">کودک (Child)</option>
              <option value="elder">سالمند / راوی کهن‌سال</option>
              <option value="neutral">خنثی / راوی عمومی</option>
            </select>
          </div>
          <SelectWithCustom
            label="لحن و سبک اجرا"
            fieldKey="deliveryStyle"
            options={AUDIO_DELIVERY_OPTIONS}
            config={config}
            onChange={onChange}
          />
          <SelectWithCustom
            label="فرمت خروجی صوتی"
            fieldKey="audioOutputFormat"
            options={AUDIO_OUTPUT_FORMAT_OPTIONS}
            config={config}
            onChange={onChange}
          />
          <TextField
            label="مدت‌زمان تقریبی"
            fieldKey="duration"
            config={config}
            onChange={onChange}
            placeholder="مثال: 30 ثانیه یا 2 دقیقه"
          />
        </div>

        <TextField
          label="متن گفتار، دیالوگ یا شرح افکت صوتی"
          fieldKey="spokenScriptText"
          config={config}
          onChange={onChange}
          multiline
          placeholder="متنی که قرار است خوانده شود یا توضیح دقیق صدای محیط / افکت صوتی..."
        />

        {voiceLang === 'fa' && (
          <label className="flex items-center gap-2.5 text-xs text-slate-200 bg-[#0E111A] border border-slate-800 rounded-lg px-3.5 py-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(config.persianDiacriticsGuidance ?? true)}
              onChange={(e) => onChange('persianDiacriticsGuidance', e.target.checked)}
              className="rounded border-slate-600 text-violet-600 focus:ring-violet-500"
            />
            <span>اعمال اعراب‌گذاری فارسی (حرکات)، تلفظ دقیق واژگان هم‌نگاره و مکث‌های طبیعی فارسی در پرامپت</span>
          </label>
        )}

        <div className="border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={() => setAdvancedOpen((v) => !v)}
            className="flex items-center gap-2 text-xs font-semibold text-violet-300 hover:text-violet-200 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>تنظیمات پیشرفته صدا (سرعت گفتار، مکث، تلفظ و بافت صدا)</span>
            {advancedOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {advancedOpen && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <TextField label="سرعت گفتار" fieldKey="speechSpeed" config={config} onChange={onChange} placeholder="مثال: شمرده و متعادل (0.95x)" />
              <TextField label="الگوی مکث‌ها" fieldKey="pausesPattern" config={config} onChange={onChange} placeholder="مثال: مکث ۰.۵ ثانیه بین پاراگراف‌ها" />
              <TextField label="نکات تلفظ" fieldKey="pronunciationNotes" config={config} onChange={onChange} placeholder="تلفظ اسامی خاص یا اصطلاحات" />
              <TextField label="بافت و شدت احساسی صدا" fieldKey="vocalTone" config={config} onChange={onChange} placeholder="مثال: گرم، بم و رادیویی" />
            </div>
          )}
        </div>
      </>
    );
  };

  const renderMusicFields = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <SelectWithCustom
          label="سبک موسیقی"
          fieldKey="musicStyle"
          options={MUSIC_STYLE_OPTIONS}
          config={config}
          onChange={onChange}
        />
        <SelectWithCustom
          label="ژانر موسیقی"
          fieldKey="musicGenre"
          options={MUSIC_GENRE_OPTIONS}
          config={config}
          onChange={onChange}
        />
        <TextField label="حس و حال (Mood)" fieldKey="moodAtmosphere" config={config} onChange={onChange} placeholder="مثال: حماسی، نوستالژیک، رازآلود" />
        <TextField label="سازها" fieldKey="instruments" config={config} onChange={onChange} placeholder="مثال: پیانو، ویولن سل، پرکاشن سینمایی، سینث پد" />
        <TextField label="BPM (تمپو)" fieldKey="tempoBpm" config={config} onChange={onChange} placeholder="مثال: 95 BPM" />
        <TextField label="مدت‌زمان" fieldKey="duration" config={config} onChange={onChange} placeholder="مثال: 90 ثانیه یا 2 دقیقه" />
        <TextField label="شدت انرژی" fieldKey="energyIntensity" config={config} onChange={onChange} placeholder="مثال: شروع آرام و اوج پرانرژی در میانه" />
        <div>
          <label className={labelClass}>موسیقی باکلام یا بی‌کلام</label>
          <select
            value={String(config.vocalType ?? 'instrumental')}
            onChange={(e) => onChange('vocalType', e.target.value)}
            className={inputClass}
          >
            <option value="instrumental">بی‌کلام (Instrumental)</option>
            <option value="with_vocals">باکلام (With Vocals)</option>
            <option value="choir">هم‌خوانی و کرال سینمایی (Choir)</option>
          </select>
        </div>
        <TextField label="ساختار شروع و پایان" fieldKey="introOutro" config={config} onChange={onChange} placeholder="مثال: ورود تدریجی پیانو و فیدآوت ملایم در پایان" />
      </div>
    </>
  );

  const renderStoryOrScreenplayFields = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className={labelClass}>ژانر</label>
          <select
            value={String(config.genre ?? 'drama')}
            onChange={(e) => onChange('genre', e.target.value)}
            className={inputClass}
          >
            {STORY_GENRE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <TextField label="مدت‌زمان یا طول اثر" fieldKey="duration" config={config} onChange={onChange} placeholder="مثال: فیلم کوتاه ۵ دقیقه‌ای" />
        <TextField label="مخاطب هدف" fieldKey="targetAudience" config={config} onChange={onChange} placeholder="مثال: نوجوانان و بزرگسالان" />
        <TextField label="تعداد شخصیت‌های اصلی" fieldKey="characterCount" config={config} onChange={onChange} placeholder="مثال: ۳ شخصیت کلیدی" />
        <TextField label="مکان و زمان روایت" fieldKey="settingLocation" config={config} onChange={onChange} placeholder="مثال: شهر بندری مه‌آلود در پاییز" />
        <TextField label="لحن روایت" fieldKey="narrativeTone" config={config} onChange={onChange} placeholder="مثال: شاعرانه، پرکشش و احساسی" />
      </div>

      <TextField
        label="ایده اولیه، تم اصلی یا پیام داستان"
        fieldKey="coreTheme"
        config={config}
        onChange={onChange}
        multiline
        placeholder="خلاصه ایده یا پیام محوری داستان / فیلم‌نامه..."
      />

      <div className="border-t border-slate-800/80 pt-3">
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          className="flex items-center gap-2 text-xs font-semibold text-violet-300 hover:text-violet-200 transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>تنظیمات پیشرفته روایت (زاویه دید، ساختار پرده‌ها، تراکم دیالوگ و پایان)</span>
          {advancedOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {advancedOpen && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>زاویه دید (POV)</label>
              <select value={String(config.pov ?? 'third_limited')} onChange={(e) => onChange('pov', e.target.value)} className={inputClass}>
                <option value="first_person">اول‌شخص</option>
                <option value="third_limited">سوم‌شخص محدود</option>
                <option value="third_omniscient">سوم‌شخص دانای کل</option>
                <option value="multi_pov">چندزاویه‌دید</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>ساختار داستانی</label>
              <select value={String(config.storyStructure ?? 'three_act')} onChange={(e) => onChange('storyStructure', e.target.value)} className={inputClass}>
                <option value="three_act">ساختار کلاسیک ۳ پرده‌ای</option>
                <option value="hero_journey">سفر قهرمان</option>
                <option value="episodic">اپیزودیک</option>
                <option value="nonlinear">غیرخطی / فلش‌بک</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>میزان دیالوگ</label>
              <select value={String(config.dialogueDensity ?? 'balanced')} onChange={(e) => onChange('dialogueDensity', e.target.value)} className={inputClass}>
                <option value="minimal">حداقل دیالوگ (قصه‌گویی بصری)</option>
                <option value="balanced">متعادل</option>
                <option value="dialogue_heavy">دیالوگ‌محور</option>
              </select>
            </div>
            <TextField label="تعداد پرده / فصل" fieldKey="actCount" config={config} onChange={onChange} placeholder="مثال: 3 پرده" />
            <TextField label="تعداد صحنه" fieldKey="sceneCount" config={config} onChange={onChange} placeholder="مثال: 8 صحنه" />
            <div>
              <label className={labelClass}>نوع پایان‌بندی</label>
              <select value={String(config.endingType ?? 'twist')} onChange={(e) => onChange('endingType', e.target.value)} className={inputClass}>
                <option value="happy">خوش و امیدوارکننده</option>
                <option value="open">باز و تأمل‌برانگیز</option>
                <option value="twist">غافلگیرکننده (Twist)</option>
                <option value="bittersweet">تلخ و شیرین</option>
                <option value="cliffhanger">معلق برای قسمت بعد</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <TextField label="محدودیت‌های محتوایی یا رده سنی" fieldKey="contentConstraints" config={config} onChange={onChange} placeholder="مثال: مناسب خانواده، بدون خشونت شدید" />
            </div>
          </div>
        )}
      </div>
    </>
  );

  const renderCharacterDesignFields = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <TextField label="نام و نقش شخصیت" fieldKey="characterName" config={config} onChange={onChange} placeholder="مثال: آریو — مهندس ساعت‌های جادویی" />
      <SelectWithCustom label="سبک طراحی" fieldKey="artStyle" options={IMAGE_ART_STYLE_OPTIONS} config={config} onChange={onChange} />
      <TextField label="ساختار شیت کاراکتر (Sheet Layout)" fieldKey="sheetLayout" config={config} onChange={onChange} placeholder="مثال: نمای روبه‌رو، سه‌رخ و تمام‌قد با پس‌زمینه ساده" />
      <TextField label="ویژگی‌های چهره، سن و بدن" fieldKey="appearanceTraits" config={config} onChange={onChange} multiline placeholder="رنگ چشم، مدل مو، فرم چهره، قد و اندام" />
      <TextField label="پوشش، رنگ شاخص و اکسسوری" fieldKey="outfitDetails" config={config} onChange={onChange} multiline placeholder="کت چرمی سرمه‌ای، عینک برنجی، کوله‌پشتی چرمی" />
      <TextField label="شخصیت، حالت ایستادن و بیان چهره" fieldKey="personalityMood" config={config} onChange={onChange} multiline placeholder="با اعتمادبه‌نفس، لبخند مرموز، ژست پویا" />
    </div>
  );

  const renderEnvironmentDesignFields = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <TextField label="نوع مکان و معماری" fieldKey="locationType" config={config} onChange={onChange} placeholder="مثال: رصدخانه قدیمی در بالای صخره ساحلی" />
      <TextField label="دوره زمانی و دنیاسازی" fieldKey="timePeriod" config={config} onChange={onChange} placeholder="مثال: استیم‌پانک قرن نوزدهم / آینده نزدیک" />
      <SelectWithCustom label="سبک هنری محیط" fieldKey="artStyle" options={IMAGE_ART_STYLE_OPTIONS} config={config} onChange={onChange} />
      <SelectWithCustom label="نورپردازی و ساعت روز" fieldKey="lighting" options={LIGHTING_OPTIONS} config={config} onChange={onChange} />
      <SelectWithCustom label="نسبت کادر" fieldKey="aspectRatio" options={ASPECT_RATIO_OPTIONS} config={config} onChange={onChange} />
      <TextField label="رنگ‌بندی و اتمسفر" fieldKey="atmosphere" config={config} onChange={onChange} placeholder="مثال: مه آبی سحرگاهی با نور گرم فانوس‌ها" />
    </div>
  );

  const renderAdOrSocialFields = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <TextField
        label={contentType === 'advertisement' ? 'نام برند یا محصول' : 'پلتفرم و فرمت (اینستاگرام، یوتیوب، تیک‌تاک...)'}
        fieldKey={contentType === 'advertisement' ? 'brandOrProduct' : 'platform'}
        config={config}
        onChange={onChange}
        placeholder={contentType === 'advertisement' ? 'نام محصول یا سرویس' : 'مثال: ریلز اینستاگرام ۶۰ ثانیه‌ای'}
      />
      <TextField
        label={contentType === 'advertisement' ? 'هدف کمپین تبلیغاتی' : 'موضوع محتوا و قلاب شروع (Hook)'}
        fieldKey={contentType === 'advertisement' ? 'adGoal' : 'topic'}
        config={config}
        onChange={onChange}
        placeholder={contentType === 'advertisement' ? 'فروش مستقیم، معرفی محصول جدید یا آگاهی از برند' : 'موضوع دقیق و جمله قلاب ۳ ثانیه اول'}
      />
      <TextField label="مخاطب هدف" fieldKey="targetAudience" config={config} onChange={onChange} placeholder="مثال: مدیران کسب‌وکار یا طراحان دیجیتال" />
      <TextField label="لحن و سبک پیام" fieldKey="tone" config={config} onChange={onChange} placeholder="مثال: پرانرژی، الهام‌بخش یا تخصصی" />
      <TextField label="مزیت کلیدی یا ارزش پیشنهادی" fieldKey="keyBenefit" config={config} onChange={onChange} placeholder="چرا مخاطب باید به این محتوا توجه کند؟" />
      <TextField label="دعوت به اقدام (CTA)" fieldKey="cta" config={config} onChange={onChange} placeholder="مثال: ثبت‌نام رایگان / ارسال پیام / ذخیره پست" />
    </div>
  );

  const renderCodingFields = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <TextField label="زبان برنامه‌نویسی و فریم‌ورک" fieldKey="techStack" config={config} onChange={onChange} dir="ltr" placeholder="Python 3.11, TypeScript, React, FastAPI, FFmpeg..." />
      <TextField label="نوع تسک مهندسی" fieldKey="codingTaskType" config={config} onChange={onChange} placeholder="مثال: پیاده‌سازی معماری، رفع باگ، اسکریپت تولید فایل، تست‌نویسی" />
      <TextField label="هدف و نیازمندی‌های فنی" fieldKey="technicalGoal" config={config} onChange={onChange} multiline placeholder="شرح دقیق ورودی‌ها، خروجی‌ها و رفتار مورد انتظار..." />
      <TextField label="محدودیت‌ها و استانداردهای کد" fieldKey="codingConstraints" config={config} onChange={onChange} multiline placeholder="مثال: کد کامل و قابل اجرا، وابستگی شفاف، بررسی صحت خروجی" />
    </div>
  );

  const renderResearchOrGeneralFields = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <TextField label="حوزه یا موضوع اصلی" fieldKey="topic" config={config} onChange={onChange} placeholder="موضوع پژوهش، تحلیل یا درخواست عمومی" />
      <TextField label="نقش پیشنهادی هوش مصنوعی" fieldKey="personaRole" config={config} onChange={onChange} placeholder="مثال: تحلیلگر ارشد صنعت انیمیشن / مشاور استراتژی" />
      <TextField label="ساختار و قالب خروجی مورد انتظار" fieldKey="outputFormat" config={config} onChange={onChange} placeholder="مثال: جدول مقایسه‌ای، گزارش اجرایی، فهرست گام‌به‌گام" />
      <TextField label="معیارهای کیفیت و محدودیت‌ها" fieldKey="constraints" config={config} onChange={onChange} placeholder="مثال: استناد به منطق روشن، پرهیز از کلی‌گویی" />
    </div>
  );

  return (
    <div className="space-y-4">
      {contentType === 'image' && renderImageFields()}
      {(contentType === 'video' || contentType === 'animation') && renderVideoOrAnimationFields()}
      {contentType === 'audio' && renderAudioFields()}
      {contentType === 'music' && renderMusicFields()}
      {(contentType === 'story_script' || contentType === 'screenplay') && renderStoryOrScreenplayFields()}
      {contentType === 'character_design' && renderCharacterDesignFields()}
      {contentType === 'environment_design' && renderEnvironmentDesignFields()}
      {(contentType === 'advertisement' || contentType === 'social_media') && renderAdOrSocialFields()}
      {contentType === 'coding' && renderCodingFields()}
      {(contentType === 'research' || contentType === 'general') && renderResearchOrGeneralFields()}
    </div>
  );
}
