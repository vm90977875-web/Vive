import { useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { CreditCard, Download, Upload } from 'lucide-react';
import {
  compressCanvasWithBinarySearch,
  fileToDataUrl,
  generateSampleIdCardDataUrl,
  loadImageFromSource,
  renderIdMergeCanvas,
} from '../../lib/imageProcessing';
import type { Language } from '../../lib/i18n';
import { TRANSLATIONS } from '../../lib/i18n';
import type { AnalyticsEventType } from '../../lib/analyticsHelpers';

interface IdMergerToolProps {
  language: Language;
  onExportRecorded: (params: {
    eventType: AnalyticsEventType;
    toolName: string;
    examPreset?: string;
    outputSizeKb?: number;
  }) => void;
}

export function IdMergerTool({ language, onExportRecorded }: IdMergerToolProps) {
  const t = TRANSLATIONS[language];
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const [frontSrc, setFrontSrc] = useState<string>('');
  const [backSrc, setBackSrc] = useState<string>('');
  const [layout, setLayout] = useState<'vertical' | 'horizontal'>('vertical');
  const [pageSize, setPageSize] = useState<'a4' | 'compact'>('a4');
  const [addCutBorder, setAddCutBorder] = useState<boolean>(true);
  const [targetMaxKb, setTargetMaxKb] = useState<number>(220);

  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [outputKb, setOutputKb] = useState<number>(0);

  const handleLoadSamples = () => {
    setFrontSrc(generateSampleIdCardDataUrl('front'));
    setBackSrc(generateSampleIdCardDataUrl('back'));
  };

  useEffect(() => {
    if (!frontSrc || !backSrc) {
      setPreviewUrl('');
      setOutputKb(0);
      return;
    }
    let cancelled = false;
    const build = async () => {
      try {
        const [fImg, bImg] = await Promise.all([
          loadImageFromSource(frontSrc),
          loadImageFromSource(backSrc),
        ]);
        const canvas = renderIdMergeCanvas({
          frontImg: fImg,
          backImg: bImg,
          layout,
          pageSize,
          gapPx: 48,
          addCutBorder,
        });
        const res = await compressCanvasWithBinarySearch(
          canvas,
          targetMaxKb,
          0,
          'image/jpeg',
        );
        if (!cancelled) {
          setPreviewUrl(res.payload.dataUrl);
          setOutputKb(res.sizeKb);
        }
      } catch {
        // Ignore transient image decode error
      }
    };
    const timer = window.setTimeout(build, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [frontSrc, backSrc, layout, pageSize, addCutBorder, targetMaxKb]);

  const handleDownloadJpg = () => {
    if (!previewUrl) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = `id-merged-${layout}-${outputKb}kb.jpg`;
    a.click();
    onExportRecorded({
      eventType: 'id_merge',
      toolName: 'ID Card Merger',
      examPreset: `${layout} JPEG`,
      outputSizeKb: outputKb,
    });
  };

  const handleDownloadPdf = async () => {
    if (!previewUrl) return;
    const img = await loadImageFromSource(previewUrl);
    const pdf = new jsPDF({
      orientation: img.naturalWidth > img.naturalHeight ? 'landscape' : 'portrait',
      unit: 'pt',
      format: 'a4',
      compress: true,
    });
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    const ratio = img.naturalWidth / img.naturalHeight;
    let w = pw - 40;
    let h = w / ratio;
    if (h > ph - 40) {
      h = ph - 40;
      w = h * ratio;
    }
    pdf.addImage(previewUrl, 'JPEG', (pw - w) / 2, (ph - h) / 2, w, h, undefined, 'FAST');
    const blob = pdf.output('blob');
    const kb = Number((blob.size / 1024).toFixed(1));
    pdf.save(`id-merged-${layout}-${kb}kb.pdf`);
    onExportRecorded({
      eventType: 'id_merge',
      toolName: 'ID Card Merger',
      examPreset: `${layout} PDF`,
      outputSizeKb: kb,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white font-display">
              {t.tools.idmerge.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {t.tools.idmerge.desc}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSamples}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <CreditCard className="w-4 h-4" />
            <span>{t.common.loadSample}</span>
          </button>
        </div>

        {/* Front & Back Uploaders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center space-y-2 bg-slate-50 dark:bg-slate-950">
            <input
              ref={frontInputRef}
              type="file"
              accept="image/*"
              aria-label="Upload Front Side"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setFrontSrc(await fileToDataUrl(f));
              }}
              className="hidden"
            />
            {frontSrc ? (
              <img
                src={frontSrc}
                alt="Front ID side"
                className="h-28 w-full object-contain rounded"
              />
            ) : (
              <div className="h-28 flex items-center justify-center text-xs text-slate-500">
                {language === 'HI' ? 'आगे का हिस्सा (Front)' : 'Front Side Scan'}
              </div>
            )}
            <button
              type="button"
              onClick={() => frontInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{language === 'HI' ? 'फ्रंट चुनें' : 'Select Front'}</span>
            </button>
          </div>

          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center space-y-2 bg-slate-50 dark:bg-slate-950">
            <input
              ref={backInputRef}
              type="file"
              accept="image/*"
              aria-label="Upload Back Side"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setBackSrc(await fileToDataUrl(f));
              }}
              className="hidden"
            />
            {backSrc ? (
              <img
                src={backSrc}
                alt="Back ID side"
                className="h-28 w-full object-contain rounded"
              />
            ) : (
              <div className="h-28 flex items-center justify-center text-xs text-slate-500">
                {language === 'HI' ? 'पीछे का हिस्सा (Back)' : 'Back Side Scan'}
              </div>
            )}
            <button
              type="button"
              onClick={() => backInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{language === 'HI' ? 'बैक चुनें' : 'Select Back'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="id-layout"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {language === 'HI' ? 'व्यवस्था' : 'Arrangement'}
            </label>
            <select
              id="id-layout"
              value={layout}
              onChange={(e) => setLayout(e.target.value as 'vertical' | 'horizontal')}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="vertical">Stacked Vertical (Top + Bottom)</option>
              <option value="horizontal">Side-by-Side (Left + Right)</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="id-pagesize"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {language === 'HI' ? 'कैनवास आकार' : 'Canvas Size'}
            </label>
            <select
              id="id-pagesize"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as 'a4' | 'compact')}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="a4">A4 Printable Sheet</option>
              <option value="compact">Compact Card Frame</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={addCutBorder}
              onChange={(e) => setAddCutBorder(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600"
            />
            <span>{language === 'HI' ? 'कट गाइड बॉर्डर' : 'Dashed Cut Guides'}</span>
          </label>
          <div className="flex items-center gap-2">
            <label htmlFor="id-kb" className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.common.targetKb}:
            </label>
            <input
              id="id-kb"
              type="number"
              min={40}
              max={1000}
              value={targetMaxKb}
              onChange={(e) =>
                setTargetMaxKb(Math.max(40, Math.min(1000, Number(e.target.value) || 200)))
              }
              className="w-24 h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-right"
            />
          </div>
        </div>
      </div>

      {/* Preview Column */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {language === 'HI' ? 'मर्ज किया गया आउटपुट' : 'Merged ID Preview'}
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {previewUrl ? `${outputKb} KB` : '—'}
          </span>
        </div>

        <div className="min-h-[300px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Merged ID card front and back"
              className="max-h-[340px] w-auto object-contain rounded border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <button
              type="button"
              onClick={handleLoadSamples}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
            >
              {t.common.loadSample}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!previewUrl}
            onClick={handleDownloadJpg}
            className="h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{t.common.exportJpg}</span>
          </button>
          <button
            type="button"
            disabled={!previewUrl}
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
