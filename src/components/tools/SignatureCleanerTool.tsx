import { useEffect, useRef, useState } from 'react';
import { Download, Eraser, PenTool, Sparkles, Upload } from 'lucide-react';
import { SIGNATURE_PRESETS } from '../../lib/examPresets';
import {
  cleanPaperSignatureCanvas,
  compressCanvasWithBinarySearch,
  fileToDataUrl,
  generateSampleSignatureDataUrl,
  loadImageFromSource,
  canvasToBlob,
} from '../../lib/imageProcessing';
import type { Language } from '../../lib/i18n';
import { TRANSLATIONS } from '../../lib/i18n';
import type { AnalyticsEventType } from '../../lib/analyticsHelpers';

interface SignatureCleanerToolProps {
  language: Language;
  onExportRecorded: (params: {
    eventType: AnalyticsEventType;
    toolName: string;
    examPreset?: string;
    outputSizeKb?: number;
  }) => void;
}

export function SignatureCleanerTool({
  language,
  onExportRecorded,
}: SignatureCleanerToolProps) {
  const t = TRANSLATIONS[language];
  const [mode, setMode] = useState<'draw' | 'clean'>('draw');
  const [presetId, setPresetId] = useState<string>(SIGNATURE_PRESETS[0].id);
  const preset =
    SIGNATURE_PRESETS.find((p) => p.id === presetId) ?? SIGNATURE_PRESETS[0];

  // Draw pad state
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef<boolean>(false);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);
  const [penColor, setPenColor] = useState<string>('#0f172a');
  const [penWidth, setPenWidth] = useState<number>(4);

  // Paper cleaner state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [paperSrc, setPaperSrc] = useState<string>('');
  const [threshold, setThreshold] = useState<number>(175);
  const [inkMode, setInkMode] = useState<'preserve' | 'black' | 'navy'>('black');
  const [transparentBg, setTransparentBg] = useState<boolean>(false);
  const [targetMaxKb, setTargetMaxKb] = useState<number>(preset.defaultTargetKb);
  const [cleanedPreviewUrl, setCleanedPreviewUrl] = useState<string>('');
  const [cleanedKb, setCleanedKb] = useState<number>(0);

  useEffect(() => {
    setTargetMaxKb(preset.defaultTargetKb);
  }, [preset.defaultTargetKb]);

  // Initialize white pad on mount/reset
  const clearPad = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!transparentBg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawn(false);
  };

  useEffect(() => {
    clearPad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transparentBg]);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pos = getPointerPos(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    isDrawingRef.current = true;
    setHasDrawn(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pos = getPointerPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  const handlePaperUpload = async (file: File | undefined) => {
    if (!file) return;
    const url = await fileToDataUrl(file);
    setPaperSrc(url);
  };

  const handleLoadSamplePaper = () => {
    setMode('clean');
    setPaperSrc(generateSampleSignatureDataUrl());
  };

  // Run paper cleaning when inputs change
  useEffect(() => {
    if (mode !== 'clean' || !paperSrc) {
      return;
    }
    let cancelled = false;
    const runClean = async () => {
      try {
        const img = await loadImageFromSource(paperSrc);
        const cleaned = cleanPaperSignatureCanvas({
          image: img,
          targetWidth: preset.widthPx,
          targetHeight: preset.heightPx,
          threshold,
          inkColor: inkMode,
          transparentBg,
        });

        if (transparentBg) {
          const blob = await canvasToBlob(cleaned, 'image/png');
          const url = URL.createObjectURL(blob);
          if (!cancelled) {
            setCleanedPreviewUrl(url);
            setCleanedKb(Number((blob.size / 1024).toFixed(1)));
          }
        } else {
          const res = await compressCanvasWithBinarySearch(
            cleaned,
            targetMaxKb,
            preset.minKb,
            'image/jpeg',
          );
          if (!cancelled) {
            setCleanedPreviewUrl(res.payload.dataUrl);
            setCleanedKb(res.sizeKb);
          }
        }
      } catch {
        // Ignore transient decode failure
      }
    };
    const timer = window.setTimeout(runClean, 100);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mode, paperSrc, preset, threshold, inkMode, transparentBg, targetMaxKb]);

  const handleExportDraw = async () => {
    const srcCanvas = drawCanvasRef.current;
    if (!srcCanvas) return;

    const scaled = document.createElement('canvas');
    scaled.width = preset.widthPx;
    scaled.height = preset.heightPx;
    const ctx = scaled.getContext('2d')!;
    if (!transparentBg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, scaled.width, scaled.height);
    }
    ctx.drawImage(srcCanvas, 0, 0, scaled.width, scaled.height);

    if (transparentBg) {
      const blob = await canvasToBlob(scaled, 'image/png');
      const kb = Number((blob.size / 1024).toFixed(1));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `signature-${preset.id}-${kb}kb.png`;
      a.click();
      URL.revokeObjectURL(url);
      onExportRecorded({
        eventType: 'signature_export',
        toolName: 'Signature Pad',
        examPreset: preset.name,
        outputSizeKb: kb,
      });
    } else {
      const res = await compressCanvasWithBinarySearch(
        scaled,
        targetMaxKb,
        preset.minKb,
        'image/jpeg',
      );
      const a = document.createElement('a');
      a.href = res.payload.dataUrl;
      a.download = `signature-${preset.id}-${res.sizeKb}kb.jpg`;
      a.click();
      onExportRecorded({
        eventType: 'signature_export',
        toolName: 'Signature Pad',
        examPreset: preset.name,
        outputSizeKb: res.sizeKb,
      });
    }
  };

  const handleExportClean = () => {
    if (!cleanedPreviewUrl) return;
    const ext = transparentBg ? 'png' : 'jpg';
    const a = document.createElement('a');
    a.href = cleanedPreviewUrl;
    a.download = `signature-clean-${preset.id}-${cleanedKb}kb.${ext}`;
    a.click();
    onExportRecorded({
      eventType: 'signature_export',
      toolName: 'Signature Paper Cleaner',
      examPreset: preset.name,
      outputSizeKb: cleanedKb,
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-display">
            {t.tools.signature.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {t.tools.signature.desc}
          </p>
        </div>

        {/* Mode Segmented Buttons */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'draw'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>{language === 'HI' ? 'हस्ताक्षर बनाएं' : 'Draw Signature'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('clean')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'clean'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{language === 'HI' ? 'पेपर क्लीनर' : 'Paper Cleaner'}</span>
          </button>
        </div>
      </div>

      {/* Shared Exam Preset + Target KB Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label
            htmlFor="sig-preset"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            {t.common.examPreset}
          </label>
          <select
            id="sig-preset"
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
          >
            {SIGNATURE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.minKb}–{p.maxKb} KB)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="sig-kb"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            {t.common.targetKb} ({targetMaxKb} KB)
          </label>
          <input
            id="sig-kb"
            type="number"
            min={4}
            max={200}
            value={targetMaxKb}
            onChange={(e) =>
              setTargetMaxKb(Math.max(4, Math.min(200, Number(e.target.value) || 20)))
            }
            className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex items-end pb-2">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={transparentBg}
              onChange={(e) => setTransparentBg(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
            />
            <span>{language === 'HI' ? 'पारदर्शी PNG बैकग्राउंड' : 'Transparent PNG Backdrop'}</span>
          </label>
        </div>
      </div>

      {mode === 'draw' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {language === 'HI' ? 'स्याही' : 'Ink'}:
                </span>
                {[
                  { color: '#0f172a', label: 'Black Ink' },
                  { color: '#1e3a8a', label: 'Royal Blue Ink' },
                ].map((opt) => (
                  <button
                    key={opt.color}
                    type="button"
                    aria-label={opt.label}
                    onClick={() => setPenColor(opt.color)}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      penColor === opt.color
                        ? 'border-indigo-600 scale-110'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                    style={{ backgroundColor: opt.color }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="pen-width"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  {language === 'HI' ? 'मोटाई' : 'Stroke'} ({penWidth}px)
                </label>
                <input
                  id="pen-width"
                  type="range"
                  min={2}
                  max={10}
                  value={penWidth}
                  onChange={(e) => setPenWidth(Number(e.target.value))}
                  className="w-24 accent-indigo-600"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={clearPad}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>{t.common.reset}</span>
            </button>
          </div>

          <div
            className={`rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden ${
              transparentBg ? 'bg-checkerboard' : 'bg-white'
            }`}
          >
            <canvas
              ref={drawCanvasRef}
              data-testid="signature-draw-canvas"
              width={720}
              height={260}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="w-full h-[220px] touch-none cursor-crosshair block"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              {preset.widthPx}×{preset.heightPx} px · {transparentBg ? 'PNG' : `JPEG ≤ ${targetMaxKb} KB`}
            </span>
            <button
              type="button"
              disabled={!hasDrawn}
              onClick={handleExportDraw}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{transparentBg ? t.common.exportPng : t.common.exportJpg}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                aria-label="Upload paper signature image"
                onChange={(e) => handlePaperUpload(e.target.files?.[0])}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                <Upload className="w-4 h-4" />
                <span>{language === 'HI' ? 'फोटो अपलोड करें' : 'Upload Paper Scan'}</span>
              </button>
              <button
                type="button"
                onClick={handleLoadSamplePaper}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <span>{t.common.loadSample}</span>
              </button>
            </div>

            <div>
              <label
                htmlFor="clean-threshold"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {language === 'HI' ? 'सफाई थ्रेशोल्ड' : 'Shadow Removal Threshold'} ({threshold})
              </label>
              <input
                id="clean-threshold"
                type="range"
                min={100}
                max={235}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="ink-normalize"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {language === 'HI' ? 'स्याही रंग सुधार' : 'Ink Enhancement'}
              </label>
              <select
                id="ink-normalize"
                value={inkMode}
                onChange={(e) =>
                  setInkMode(e.target.value as 'preserve' | 'black' | 'navy')
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="black">Crisp Carbon Black</option>
                <option value="navy">Deep Ballpoint Blue</option>
                <option value="preserve">Preserve Original Ink</option>
              </select>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div
              className={`min-h-[200px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center p-4 ${
                transparentBg ? 'bg-checkerboard' : 'bg-slate-50 dark:bg-slate-950'
              }`}
            >
              {cleanedPreviewUrl ? (
                <img
                  src={cleanedPreviewUrl}
                  alt="Cleaned signature preview"
                  className="max-h-[180px] w-auto object-contain rounded border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <button
                  type="button"
                  onClick={handleLoadSamplePaper}
                  className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
                >
                  {t.common.loadSample}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {cleanedPreviewUrl
                  ? `${preset.widthPx}×${preset.heightPx} px · ${cleanedKb} KB`
                  : `${preset.widthPx}×${preset.heightPx} px`}
              </div>
              <button
                type="button"
                disabled={!cleanedPreviewUrl}
                onClick={handleExportClean}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{transparentBg ? t.common.exportPng : t.common.exportJpg}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
