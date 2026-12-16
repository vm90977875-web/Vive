import { useEffect, useState, useRef } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  RefreshCw,
  Upload,
  AlertCircle,
} from 'lucide-react';
import { EXAM_PRESETS, type ExamPreset } from '../../lib/examPresets';
import {
  compressCanvasWithBinarySearch,
  fileToDataUrl,
  generateSamplePortraitDataUrl,
  loadImageFromSource,
  renderPassportPhotoCanvas,
} from '../../lib/imageProcessing';
import type { Language } from '../../lib/i18n';
import { TRANSLATIONS } from '../../lib/i18n';
import type { AnalyticsEventType } from '../../lib/analyticsHelpers';

interface PhotoResizerToolProps {
  language: Language;
  onExportRecorded: (params: {
    eventType: AnalyticsEventType;
    toolName: string;
    examPreset?: string;
    outputSizeKb?: number;
  }) => void;
}

export function PhotoResizerTool({ language, onExportRecorded }: PhotoResizerToolProps) {
  const t = TRANSLATIONS[language];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedPreset, setSelectedPreset] = useState<ExamPreset>(EXAM_PRESETS[1]); // SSC default
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [widthPx, setWidthPx] = useState<number>(EXAM_PRESETS[1].widthPx);
  const [heightPx, setHeightPx] = useState<number>(EXAM_PRESETS[1].heightPx);
  const [targetMaxKb, setTargetMaxKb] = useState<number>(EXAM_PRESETS[1].defaultTargetKb);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>('cover');
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [includeSlate, setIncludeSlate] = useState<boolean>(false);
  const [candidateName, setCandidateName] = useState<string>('AARAV SHARMA');
  const [photoDate, setPhotoDate] = useState<string>('15-12-2026');
  const [addBorder, setAddBorder] = useState<boolean>(false);

  const [processing, setProcessing] = useState<boolean>(false);
  const [outputUrl, setOutputUrl] = useState<string>('');
  const [outputKb, setOutputKb] = useState<number>(0);
  const [outputQuality, setOutputQuality] = useState<number>(0);
  const [iterations, setIterations] = useState<number>(0);
  const [withinRange, setWithinRange] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handlePresetChange = (presetId: string) => {
    const preset = EXAM_PRESETS.find((p) => p.id === presetId) ?? EXAM_PRESETS[0];
    setSelectedPreset(preset);
    setWidthPx(preset.widthPx);
    setHeightPx(preset.heightPx);
    setTargetMaxKb(preset.defaultTargetKb);
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');
    try {
      const url = await fileToDataUrl(file);
      setSourceUrl(url);
    } catch {
      setErrorMsg(
        language === 'HI'
          ? 'छवि लोड करने में त्रुटि हुई।'
          : 'Could not read the selected image file.',
      );
    }
  };

  const handleLoadSample = () => {
    setErrorMsg('');
    setSourceUrl(generateSamplePortraitDataUrl());
  };

  useEffect(() => {
    if (!sourceUrl) {
      setOutputUrl('');
      setOutputKb(0);
      return;
    }

    let cancelled = false;
    const runCompression = async () => {
      setProcessing(true);
      setErrorMsg('');
      try {
        const img = await loadImageFromSource(sourceUrl);
        const canvas = renderPassportPhotoCanvas({
          image: img,
          widthPx,
          heightPx,
          fitMode,
          backgroundColor: bgColor,
          includeNameDateSlate: includeSlate,
          candidateName,
          photoDate,
          addBorder,
        });

        const res = await compressCanvasWithBinarySearch(
          canvas,
          targetMaxKb,
          selectedPreset.minKb,
          'image/jpeg',
        );

        if (!cancelled) {
          setOutputUrl(res.payload.dataUrl);
          setOutputKb(res.sizeKb);
          setOutputQuality(Math.round(res.quality * 100));
          setIterations(res.iterations);
          setWithinRange(res.withinMaxTarget);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Compression failed.');
        }
      } finally {
        if (!cancelled) setProcessing(false);
      }
    };

    const timer = window.setTimeout(runCompression, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    sourceUrl,
    widthPx,
    heightPx,
    targetMaxKb,
    fitMode,
    bgColor,
    includeSlate,
    candidateName,
    photoDate,
    addBorder,
    selectedPreset.minKb,
  ]);

  const handleDownload = () => {
    if (!outputUrl) return;
    const link = document.createElement('a');
    link.href = outputUrl;
    link.download = `formready-${selectedPreset.id}-${widthPx}x${heightPx}-${outputKb}kb.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    onExportRecorded({
      eventType: 'photo_export',
      toolName: 'Smart Photo Resizer',
      examPreset: selectedPreset.name,
      outputSizeKb: outputKb,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Configuration Column */}
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white font-display">
              {t.tools.photo.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {language === 'HI' ? selectedPreset.notesHi : selectedPreset.notes}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              aria-label={t.common.uploadImage}
              onChange={(e) => handleFileChange(e.target.files?.[0])}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>{t.common.uploadImage}</span>
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4" />
              <span>{t.common.loadSample}</span>
            </button>
          </div>
        </div>

        {/* Exam Preset Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="photo-preset-select"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t.common.examPreset}
            </label>
            <select
              id="photo-preset-select"
              value={selectedPreset.id}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              {EXAM_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {language === 'HI' ? preset.nameHi : preset.name} ({preset.minKb}–{preset.maxKb} KB)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="photo-target-kb"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t.common.targetKb} ({targetMaxKb} KB)
            </label>
            <div className="flex items-center gap-3">
              <input
                id="photo-target-kb"
                type="range"
                min={5}
                max={500}
                step={1}
                value={targetMaxKb}
                onChange={(e) => setTargetMaxKb(Number(e.target.value))}
                className="flex-1 accent-indigo-600"
              />
              <input
                type="number"
                aria-label="Target Max KB numeric"
                min={5}
                max={500}
                value={targetMaxKb}
                onChange={(e) =>
                  setTargetMaxKb(Math.max(5, Math.min(500, Number(e.target.value) || 20)))
                }
                className="w-20 h-10 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-right text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        {/* Dimensions & Fit */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="photo-width"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {language === 'HI' ? 'चौड़ाई (px)' : 'Width (px)'}
            </label>
            <input
              id="photo-width"
              type="number"
              min={100}
              max={2400}
              value={widthPx}
              onChange={(e) =>
                setWidthPx(Math.max(100, Math.min(2400, Number(e.target.value) || 200)))
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label
              htmlFor="photo-height"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {language === 'HI' ? 'ऊंचाई (px)' : 'Height (px)'}
            </label>
            <input
              id="photo-height"
              type="number"
              min={100}
              max={2400}
              value={heightPx}
              onChange={(e) =>
                setHeightPx(Math.max(100, Math.min(2400, Number(e.target.value) || 230)))
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label
              htmlFor="photo-fit"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {language === 'HI' ? 'फ़िट मोड' : 'Crop Fit'}
            </label>
            <select
              id="photo-fit"
              value={fitMode}
              onChange={(e) => setFitMode(e.target.value as 'cover' | 'contain')}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="cover">{language === 'HI' ? 'फिल (क्रॉप)' : 'Fill & Center'}</option>
              <option value="contain">{language === 'HI' ? 'पूरा फ्रेम' : 'Fit Full Image'}</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="photo-bg"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {language === 'HI' ? 'बैकग्राउंड' : 'Backdrop'}
            </label>
            <select
              id="photo-bg"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="#ffffff">Pure White</option>
              <option value="#eff6ff">Passport Sky</option>
              <option value="#f1f5f9">Soft Gray</option>
            </select>
          </div>
        </div>

        {/* Name + DOP Slate & Border */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center gap-6">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={includeSlate}
                onChange={(e) => setIncludeSlate(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
              />
              <span>
                {language === 'HI'
                  ? 'फोटो पर नाम व तारीख (DOP) स्लेट जोड़ें'
                  : 'Add Name & Date of Photo (DOP) Slate'}
              </span>
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={addBorder}
                onChange={(e) => setAddBorder(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
              />
              <span>{language === 'HI' ? 'बॉर्डर जोड़ें' : 'Thin Frame Border'}</span>
            </label>
          </div>

          {includeSlate && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="slate-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {language === 'HI' ? 'अभ्यर्थी का नाम' : 'Candidate Name'}
                </label>
                <input
                  id="slate-name"
                  type="text"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  maxLength={32}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="slate-date"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {language === 'HI' ? 'फोटो की तारीख' : 'Date of Photo (DOP)'}
                </label>
                <input
                  id="slate-date"
                  type="text"
                  value={photoDate}
                  onChange={(e) => setPhotoDate(e.target.value)}
                  placeholder="15-12-2026"
                  maxLength={20}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Preview & Download Column */}
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {language === 'HI' ? 'लाइव आउटपुट प्रीव्यू' : 'Compressed Output Preview'}
          </h3>
          {processing && (
            <span className="inline-flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>{t.common.processing}</span>
            </span>
          )}
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="min-h-[260px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
          {outputUrl ? (
            <img
              src={outputUrl}
              alt="Compressed passport photo output"
              className="max-h-[300px] w-auto object-contain rounded border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="text-center space-y-3 max-w-xs">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {language === 'HI'
                  ? 'शुरू करने के लिए अपनी फोटो अपलोड करें या सैंपल फोटो लोड करें।'
                  : 'Upload your portrait photo or load a sample portrait to run exact binary-search KB compression.'}
              </p>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <Camera className="w-4 h-4" />
                <span>{t.common.loadSample}</span>
              </button>
            </div>
          )}
        </div>

        {/* Unboxed tabular telemetry metrics */}
        <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-left">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t.common.actualSize}
            </div>
            <div
              data-testid="photo-output-kb"
              className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5"
            >
              {outputUrl ? `${outputKb} KB` : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t.common.dimensions}
            </div>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              {widthPx}×{heightPx}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'HI' ? 'क्वालिटी / पास' : 'Quality / Steps'}
            </div>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              {outputUrl ? `${outputQuality}% · ${iterations}` : '—'}
            </div>
          </div>
        </div>

        {outputUrl && (
          <div className="flex items-center justify-between text-xs pt-1">
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                withinRange
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {withinRange
                  ? language === 'HI'
                    ? `${targetMaxKb} KB सीमा के भीतर तैयार`
                    : `Verified under ${targetMaxKb} KB limit`
                  : language === 'HI'
                    ? 'आकार लक्ष्य से थोड़ा अधिक — आयाम कम करें'
                    : 'Minimum JPEG floor reached; reduce pixels if smaller KB needed'}
              </span>
            </span>
          </div>
        )}

        <button
          type="button"
          disabled={!outputUrl || processing}
          onClick={handleDownload}
          className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>{t.common.exportJpg}</span>
        </button>
      </div>
    </div>
  );
}
