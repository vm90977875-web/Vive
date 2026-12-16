import { useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Camera, Download, Grid, Upload } from 'lucide-react';
import {
  canvasToBlob,
  fileToDataUrl,
  generateSamplePortraitDataUrl,
  loadImageFromSource,
  renderPrintSheetCanvas,
} from '../../lib/imageProcessing';
import type { Language } from '../../lib/i18n';
import { TRANSLATIONS } from '../../lib/i18n';
import type { AnalyticsEventType } from '../../lib/analyticsHelpers';

interface PrintSheetToolProps {
  language: Language;
  onExportRecorded: (params: {
    eventType: AnalyticsEventType;
    toolName: string;
    examPreset?: string;
    outputSizeKb?: number;
  }) => void;
}

export function PrintSheetTool({ language, onExportRecorded }: PrintSheetToolProps) {
  const t = TRANSLATIONS[language];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [photoSrc, setPhotoSrc] = useState<string>('');
  const [paper, setPaper] = useState<'4x6' | 'a4'>('4x6');
  const [copies, setCopies] = useState<number>(8);
  const [photoRatio, setPhotoRatio] = useState<'3.5x4.5' | 'square'>('3.5x4.5');
  const [showCutGuides, setShowCutGuides] = useState<boolean>(true);
  const [sheetPreviewUrl, setSheetPreviewUrl] = useState<string>('');
  const [sheetSizeKb, setSheetSizeKb] = useState<number>(0);

  const handleLoadSample = () => {
    setPhotoSrc(generateSamplePortraitDataUrl());
  };

  useEffect(() => {
    if (!photoSrc) {
      setSheetPreviewUrl('');
      setSheetSizeKb(0);
      return;
    }
    let cancelled = false;
    const build = async () => {
      try {
        const img = await loadImageFromSource(photoSrc);
        const canvas = renderPrintSheetCanvas({
          photoImg: img,
          paper,
          copies,
          photoRatio,
          showCutGuides,
        });
        const blob = await canvasToBlob(canvas, 'image/jpeg', 0.94);
        const url = URL.createObjectURL(blob);
        if (!cancelled) {
          setSheetPreviewUrl((prev) => {
            if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
            return url;
          });
          setSheetSizeKb(Number((blob.size / 1024).toFixed(1)));
        }
      } catch {
        // Ignore transient decode failure
      }
    };
    const timer = window.setTimeout(build, 100);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [photoSrc, paper, copies, photoRatio, showCutGuides]);

  const handleDownloadJpg = () => {
    if (!sheetPreviewUrl) return;
    const a = document.createElement('a');
    a.href = sheetPreviewUrl;
    a.download = `print-sheet-${paper}-${copies}x.jpg`;
    a.click();
    onExportRecorded({
      eventType: 'print_sheet',
      toolName: 'Print Sheet Maker',
      examPreset: `${paper.toUpperCase()} · ${copies} copies`,
      outputSizeKb: sheetSizeKb,
    });
  };

  const handleDownloadPdf = async () => {
    if (!photoSrc) return;
    const img = await loadImageFromSource(photoSrc);
    const canvas = renderPrintSheetCanvas({
      photoImg: img,
      paper,
      copies,
      photoRatio,
      showCutGuides,
    });
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const pdf = new jsPDF({
      orientation: paper === '4x6' ? 'landscape' : 'portrait',
      unit: 'in',
      format: paper === '4x6' ? [6, 4] : 'a4',
      compress: true,
    });
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    pdf.addImage(dataUrl, 'JPEG', 0, 0, pw, ph, undefined, 'FAST');
    const blob = pdf.output('blob');
    const kb = Number((blob.size / 1024).toFixed(1));
    pdf.save(`print-sheet-${paper}-${copies}x.pdf`);
    onExportRecorded({
      eventType: 'print_sheet',
      toolName: 'Print Sheet Maker',
      examPreset: `${paper.toUpperCase()} PDF · ${copies} copies`,
      outputSizeKb: kb,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-display">
            {t.tools.printsheet.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {t.tools.printsheet.desc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            aria-label="Upload portrait photo for print sheet"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setPhotoSrc(await fileToDataUrl(f));
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            <Upload className="w-4 h-4" />
            <span>{t.common.uploadImage}</span>
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Camera className="w-4 h-4" />
            <span>{t.common.loadSample}</span>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="sheet-paper"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {language === 'HI' ? 'प्रिंट पेपर साइज़' : 'Paper Format (300 DPI)'}
            </label>
            <select
              id="sheet-paper"
              value={paper}
              onChange={(e) => {
                const next = e.target.value as '4x6' | 'a4';
                setPaper(next);
                if (next === '4x6' && copies > 8) setCopies(8);
              }}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="4x6">4 × 6 Inch Lab Print (up to 8 photos)</option>
              <option value="a4">A4 Sheet (up to 25 photos)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="sheet-copies"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {language === 'HI' ? 'फोटो की संख्या' : 'Copies'}
              </label>
              <select
                id="sheet-copies"
                value={copies}
                onChange={(e) => setCopies(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100"
              >
                {[4, 6, 8, 12, 16, 20, 25].map((n) => (
                  <option key={n} value={n} disabled={paper === '4x6' && n > 8}>
                    {n} copies
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="sheet-ratio"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {language === 'HI' ? 'पासपोर्ट अनुपात' : 'Photo Cut Size'}
              </label>
              <select
                id="sheet-ratio"
                value={photoRatio}
                onChange={(e) =>
                  setPhotoRatio(e.target.value as '3.5x4.5' | 'square')
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="3.5x4.5">3.5 × 4.5 cm (Standard)</option>
                <option value="square">3.5 × 3.5 cm (Square)</option>
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={showCutGuides}
              onChange={(e) => setShowCutGuides(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600"
            />
            <span>{language === 'HI' ? 'कटिंग बॉर्डर लाइन दिखाएं' : 'Show Scissors Cut Lines'}</span>
          </label>
        </div>
      </div>

      <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {language === 'HI' ? 'प्रिंट शीट प्रीव्यू' : '300 DPI Sheet Preview'}
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {sheetPreviewUrl ? `${sheetSizeKb} KB` : '—'}
          </span>
        </div>

        <div className="min-h-[300px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-4">
          {sheetPreviewUrl ? (
            <img
              src={sheetPreviewUrl}
              alt="Passport print sheet grid"
              className="max-h-[360px] w-auto object-contain rounded shadow-sm border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <button
              type="button"
              onClick={handleLoadSample}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
            >
              {t.common.loadSample}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!sheetPreviewUrl}
            onClick={handleDownloadJpg}
            className="h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{t.common.exportJpg}</span>
          </button>
          <button
            type="button"
            disabled={!sheetPreviewUrl}
            onClick={handleDownloadPdf}
            className="h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{t.common.exportPdf}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
