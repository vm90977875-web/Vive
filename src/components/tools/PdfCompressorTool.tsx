import { useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  fileToDataUrl,
  generateSampleIdCardDataUrl,
  loadImageFromSource,
  compressCanvasWithBinarySearch,
} from '../../lib/imageProcessing';
import type { Language } from '../../lib/i18n';
import { TRANSLATIONS } from '../../lib/i18n';
import type { AnalyticsEventType } from '../../lib/analyticsHelpers';

interface PdfPageItem {
  id: string;
  name: string;
  dataUrl: string;
}

interface PdfCompressorToolProps {
  language: Language;
  onExportRecorded: (params: {
    eventType: AnalyticsEventType;
    toolName: string;
    examPreset?: string;
    outputSizeKb?: number;
  }) => void;
}

export function PdfCompressorTool({
  language,
  onExportRecorded,
}: PdfCompressorToolProps) {
  const t = TRANSLATIONS[language];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pages, setPages] = useState<PdfPageItem[]>([]);
  const [targetTotalKb, setTargetTotalKb] = useState<number>(250);
  const [pageFormat, setPageFormat] = useState<'a4' | 'fit'>('a4');
  const [building, setBuilding] = useState<boolean>(false);
  const [lastPdfKb, setLastPdfKb] = useState<number | null>(null);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const loaded: PdfPageItem[] = [];
    for (const file of Array.from(files)) {
      const dataUrl = await fileToDataUrl(file);
      loaded.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        dataUrl,
      });
    }
    setPages((prev) => [...prev, ...loaded]);
    setLastPdfKb(null);
  };

  const handleLoadSamples = () => {
    setPages([
      {
        id: 'sample-1',
        name: 'ID-Front-Page1.png',
        dataUrl: generateSampleIdCardDataUrl('front'),
      },
      {
        id: 'sample-2',
        name: 'ID-Back-Page2.png',
        dataUrl: generateSampleIdCardDataUrl('back'),
      },
    ]);
    setLastPdfKb(null);
  };

  const movePage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= pages.length) return;
    setPages((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removePage = (id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id));
  };

  const handleGeneratePdf = async () => {
    if (pages.length === 0) return;
    setBuilding(true);
    try {
      // Reserve ~4 KB overhead for PDF structure, distribute remaining KB budget across pages
      const perPageKb = Math.max(12, Math.floor((targetTotalKb - 4) / pages.length));

      let pdf: jsPDF | null = null;
      for (let i = 0; i < pages.length; i++) {
        const img = await loadImageFromSource(pages[i].dataUrl);
        const maxDim = perPageKb < 45 ? 1100 : 1500;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(100, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(100, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const compressed = await compressCanvasWithBinarySearch(
          canvas,
          perPageKb,
          0,
          'image/jpeg',
        );

        const orientation = canvas.width > canvas.height ? 'landscape' : 'portrait';
        if (i === 0) {
          pdf = new jsPDF({
            orientation,
            unit: 'pt',
            format: pageFormat === 'a4' ? 'a4' : [canvas.width, canvas.height],
            compress: true,
          });
        } else {
          pdf!.addPage(
            pageFormat === 'a4' ? 'a4' : [canvas.width, canvas.height],
            orientation,
          );
        }

        const pageW = pdf!.internal.pageSize.getWidth();
        const pageH = pdf!.internal.pageSize.getHeight();
        if (pageFormat === 'a4') {
          const margin = 24;
          const maxW = pageW - margin * 2;
          const maxH = pageH - margin * 2;
          const ratio = canvas.width / canvas.height;
          let w = maxW;
          let h = w / ratio;
          if (h > maxH) {
            h = maxH;
            w = h * ratio;
          }
          const x = (pageW - w) / 2;
          const y = (pageH - h) / 2;
          pdf!.addImage(compressed.payload.dataUrl, 'JPEG', x, y, w, h, undefined, 'FAST');
        } else {
          pdf!.addImage(compressed.payload.dataUrl, 'JPEG', 0, 0, pageW, pageH, undefined, 'FAST');
        }
      }

      if (pdf) {
        const blob = pdf.output('blob');
        const kb = Number((blob.size / 1024).toFixed(1));
        setLastPdfKb(kb);
        pdf.save(`formready-documents-${kb}kb.pdf`);
        onExportRecorded({
          eventType: 'pdf_export',
          toolName: 'Image-to-PDF Compressor',
          examPreset: `${pages.length} Pages (${pageFormat.toUpperCase()})`,
          outputSizeKb: kb,
        });
      }
    } finally {
      setBuilding(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-display">
            {t.tools.pdf.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {t.tools.pdf.desc}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            aria-label="Add document pages"
            onChange={(e) => handleFilesSelected(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            <Upload className="w-4 h-4" />
            <span>{language === 'HI' ? 'पेज जोड़ें' : 'Add Pages'}</span>
          </button>
          <button
            type="button"
            onClick={handleLoadSamples}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <FileText className="w-4 h-4" />
            <span>{t.common.loadSample}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="pdf-target-kb"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            {language === 'HI' ? 'लक्ष्य कुल PDF साइज़ (KB)' : 'Target Total PDF Size'} ({targetTotalKb} KB)
          </label>
          <input
            id="pdf-target-kb"
            type="range"
            min={50}
            max={1500}
            step={10}
            value={targetTotalKb}
            onChange={(e) => setTargetTotalKb(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>
        <div>
          <label
            htmlFor="pdf-page-size"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            {language === 'HI' ? 'पेज लेआउट' : 'Page Sizing'}
          </label>
          <select
            id="pdf-page-size"
            value={pageFormat}
            onChange={(e) => setPageFormat(e.target.value as 'a4' | 'fit')}
            className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="a4">Standard A4 Document</option>
            <option value="fit">Fit Page to Image Bounds</option>
          </select>
        </div>
      </div>

      {pages.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-10 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {language === 'HI'
              ? 'मार्कशीट, जाति प्रमाणपत्र या दस्तावेज़ की तस्वीरें जोड़ें।'
              : 'Add one or more certificate/marksheet images to merge and compress into a single PDF.'}
          </p>
          <button
            type="button"
            onClick={handleLoadSamples}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
          >
            <span>{t.common.loadSample}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pages.map((page, idx) => (
            <div
              key={page.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-2"
            >
              <div className="h-40 rounded-lg overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                <img
                  src={page.dataUrl}
                  alt={page.name}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                  {idx + 1}. {page.name}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move page ${idx + 1} up`}
                    disabled={idx === 0}
                    onClick={() => movePage(idx, -1)}
                    className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move page ${idx + 1} down`}
                    disabled={idx === pages.length - 1}
                    onClick={() => movePage(idx, 1)}
                    className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove page ${idx + 1}`}
                    onClick={() => removePage(page.id)}
                    className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
          {pages.length} {pages.length === 1 ? 'page' : 'pages'} · Target ≤ {targetTotalKb} KB
          {lastPdfKb !== null ? ` · Last built: ${lastPdfKb} KB` : ''}
        </div>
        <button
          type="button"
          disabled={pages.length === 0 || building}
          onClick={handleGeneratePdf}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>{building ? t.common.processing : t.common.exportPdf}</span>
        </button>
      </div>
    </div>
  );
}
