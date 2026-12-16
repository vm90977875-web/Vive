import { binarySearchQuality, type BinarySearchCompressionResult } from './examPresets';

export function loadImageFromSource(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image.'));
    img.src = src;
  });
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas encoding produced empty output.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

export async function compressCanvasWithBinarySearch(
  canvas: HTMLCanvasElement,
  targetMaxKb: number,
  targetMinKb = 0,
  mimeType: 'image/jpeg' | 'image/webp' = 'image/jpeg',
): Promise<BinarySearchCompressionResult<{ blob: Blob; dataUrl: string }>> {
  return binarySearchQuality({
    targetMaxKb,
    targetMinKb,
    encodeAtQuality: async (quality) => {
      const blob = await canvasToBlob(canvas, mimeType, quality);
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error('Failed to encode preview URL.'));
        r.readAsDataURL(blob);
      });
      return {
        payload: { blob, dataUrl },
        sizeBytes: blob.size,
      };
    },
  });
}

export function renderPassportPhotoCanvas(options: {
  image: HTMLImageElement;
  widthPx: number;
  heightPx: number;
  fitMode: 'cover' | 'contain';
  backgroundColor: string;
  includeNameDateSlate: boolean;
  candidateName: string;
  photoDate: string;
  addBorder: boolean;
}): HTMLCanvasElement {
  const {
    image,
    widthPx,
    heightPx,
    fitMode,
    backgroundColor,
    includeNameDateSlate,
    candidateName,
    photoDate,
    addBorder,
  } = options;

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(60, Math.round(widthPx));
  canvas.height = Math.max(60, Math.round(heightPx));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable.');

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const slateHeight = includeNameDateSlate ? Math.max(44, Math.round(canvas.height * 0.16)) : 0;
  const drawHeight = canvas.height - slateHeight;
  const drawWidth = canvas.width;

  const imgRatio = image.naturalWidth / Math.max(1, image.naturalHeight);
  const boxRatio = drawWidth / Math.max(1, drawHeight);

  let sx = 0;
  let sy = 0;
  let sw = image.naturalWidth;
  let sh = image.naturalHeight;
  let dx = 0;
  let dy = 0;
  let dw = drawWidth;
  let dh = drawHeight;

  if (fitMode === 'cover') {
    if (imgRatio > boxRatio) {
      sw = image.naturalHeight * boxRatio;
      sx = (image.naturalWidth - sw) / 2;
    } else {
      sh = image.naturalWidth / boxRatio;
      sy = (image.naturalHeight - sh) / 2;
    }
  } else {
    if (imgRatio > boxRatio) {
      dh = drawWidth / imgRatio;
      dy = (drawHeight - dh) / 2;
    } else {
      dw = drawHeight * imgRatio;
      dx = (drawWidth - dw) / 2;
    }
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);

  if (includeNameDateSlate) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, drawHeight, canvas.width, slateHeight);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(1, Math.round(canvas.width * 0.004));
    ctx.beginPath();
    ctx.moveTo(0, drawHeight);
    ctx.lineTo(canvas.width, drawHeight);
    ctx.stroke();

    const nameSize = Math.max(11, Math.round(slateHeight * 0.34));
    const dateSize = Math.max(10, Math.round(slateHeight * 0.28));
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cleanName = candidateName.trim().toUpperCase() || 'CANDIDATE NAME';
    const cleanDate = photoDate.trim() ? `DOP: ${photoDate.trim()}` : 'DOP: DD-MM-YYYY';

    ctx.font = `700 ${nameSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(cleanName.slice(0, 28), canvas.width / 2, drawHeight + slateHeight * 0.34, canvas.width - 16);
    ctx.font = `600 ${dateSize}px "JetBrains Mono", monospace`;
    ctx.fillText(cleanDate, canvas.width / 2, drawHeight + slateHeight * 0.72, canvas.width - 16);
  }

  if (addBorder) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(2, Math.round(canvas.width * 0.008));
    ctx.strokeRect(0, 0, canvas.width, canvas.height);
  }

  return canvas;
}

export function cleanPaperSignatureCanvas(options: {
  image: HTMLImageElement;
  targetWidth: number;
  targetHeight: number;
  threshold: number;
  inkColor: 'preserve' | 'black' | 'navy';
  transparentBg: boolean;
}): HTMLCanvasElement {
  const { image, targetWidth, targetHeight, threshold, inkColor, transparentBg } = options;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(80, Math.round(targetWidth));
  canvas.height = Math.max(40, Math.round(targetHeight));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const imgRatio = image.naturalWidth / Math.max(1, image.naturalHeight);
  const boxRatio = canvas.width / Math.max(1, canvas.height);
  let dw = canvas.width;
  let dh = canvas.height;
  let dx = 0;
  let dy = 0;
  if (imgRatio > boxRatio) {
    dh = canvas.width / imgRatio;
    dy = (canvas.height - dh) / 2;
  } else {
    dw = canvas.height * imgRatio;
    dx = (canvas.width - dw) / 2;
  }

  ctx.drawImage(image, dx, dy, dw, dh);
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b;

    if (luminance >= threshold) {
      if (transparentBg) {
        data[i + 3] = 0;
      } else {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        data[i + 3] = 255;
      }
    } else {
      // Crisp contrast boost for ink strokes
      const darkness = Math.max(0, Math.min(1, (threshold - luminance) / Math.max(20, threshold)));
      if (inkColor === 'black') {
        data[i] = 15;
        data[i + 1] = 23;
        data[i + 2] = 42;
        data[i + 3] = Math.round(180 + darkness * 75);
      } else if (inkColor === 'navy') {
        data[i] = 23;
        data[i + 1] = 37;
        data[i + 2] = 128;
        data[i + 3] = Math.round(180 + darkness * 75);
      } else {
        data[i] = Math.max(0, Math.round(r * 0.78));
        data[i + 1] = Math.max(0, Math.round(g * 0.78));
        data[i + 2] = Math.max(0, Math.round(b * 0.82));
        data[i + 3] = 255;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

export function generateSamplePortraitDataUrl(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Clean off-white studio backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, 680);
  bg.addColorStop(0, '#f1f5f9');
  bg.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 560, 680);

  // Shoulders & blazer
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(70, 680);
  ctx.quadraticCurveTo(95, 470, 280, 455);
  ctx.quadraticCurveTo(465, 470, 490, 680);
  ctx.closePath();
  ctx.fill();

  // Shirt collar
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(220, 462);
  ctx.lineTo(280, 565);
  ctx.lineTo(340, 462);
  ctx.closePath();
  ctx.fill();

  // Neck
  ctx.fillStyle = '#d6a384';
  ctx.fillRect(242, 390, 76, 86);

  // Head
  ctx.fillStyle = '#e0b090';
  ctx.beginPath();
  ctx.ellipse(280, 275, 102, 130, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = '#1f2430';
  ctx.beginPath();
  ctx.ellipse(280, 200, 108, 76, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Eyes & smile
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(240, 268, 8, 0, Math.PI * 2);
  ctx.arc(320, 268, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#9a5b48';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(280, 325, 28, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  return canvas.toDataURL('image/jpeg', 0.95);
}

export function generateSampleIdCardDataUrl(side: 'front' | 'back'): string {
  const canvas = document.createElement('canvas');
  canvas.width = 860;
  canvas.height = 540;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 860, 540);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 836, 516);

  // Tricolor header band
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(14, 14, 832, 22);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(14, 48, 832, 12);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    side === 'front' ? 'GOVERNMENT STUDENT ID — FRONT' : 'IDENTITY VERIFICATION — BACK',
    40,
    108,
  );

  if (side === 'front') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(40, 145, 180, 220);
    ctx.fillStyle = '#475569';
    ctx.font = '600 18px "DM Sans", sans-serif';
    ctx.fillText('PHOTO', 98, 262);

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 22px "DM Sans", sans-serif';
    ctx.fillText('Name: Aarav Sharma', 255, 185);
    ctx.fillText('DOB: 14 / 08 / 2002', 255, 232);
    ctx.fillText('Gender: Male', 255, 279);

    ctx.font = '700 32px "JetBrains Mono", monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('4829 7710 3904', 255, 435);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.font = '600 22px "DM Sans", sans-serif';
    ctx.fillText('Address: 42 Academic Enclave, Sector 14', 44, 185);
    ctx.fillText('New Delhi - 110001, India', 44, 225);

    // QR placeholder block
    ctx.fillStyle = '#0f172a';
    for (let x = 0; x < 6; x++) {
      for (let y = 0; y < 6; y++) {
        if ((x + y) % 2 === 0 || x === 0 || y === 5) {
          ctx.fillRect(620 + x * 28, 160 + y * 28, 22, 22);
        }
      }
    }
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText('4829 7710 3904', 44, 435);
  }

  return canvas.toDataURL('image/png');
}

export function generateSampleSignatureDataUrl(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;

  // Simulated slightly warm off-white paper with shadow gradient
  const g = ctx.createLinearGradient(0, 0, 600, 240);
  g.addColorStop(0, '#e5e0d5');
  g.addColorStop(1, '#cfc8b8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 600, 240);

  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(85, 160);
  ctx.bezierCurveTo(130, 50, 175, 45, 165, 160);
  ctx.bezierCurveTo(190, 120, 240, 110, 260, 150);
  ctx.bezierCurveTo(285, 185, 325, 95, 355, 130);
  ctx.bezierCurveTo(380, 160, 445, 110, 510, 125);
  ctx.stroke();

  return canvas.toDataURL('image/jpeg', 0.92);
}

export function renderIdMergeCanvas(options: {
  frontImg: HTMLImageElement;
  backImg: HTMLImageElement;
  layout: 'vertical' | 'horizontal';
  pageSize: 'a4' | 'compact';
  gapPx: number;
  addCutBorder: boolean;
}): HTMLCanvasElement {
  const { frontImg, backImg, layout, pageSize, gapPx, addCutBorder } = options;

  const canvas = document.createElement('canvas');
  if (pageSize === 'a4') {
    canvas.width = 1240;
    canvas.height = 1754;
  } else {
    canvas.width = layout === 'horizontal' ? 1760 : 960;
    canvas.height = layout === 'horizontal' ? 660 : 1240;
  }

  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const padding = 72;
  const availW = canvas.width - padding * 2;
  const availH = canvas.height - padding * 2;

  const drawCard = (
    img: HTMLImageElement,
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
  ) => {
    const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
    let w = boxW;
    let h = w / ratio;
    if (h > boxH) {
      h = boxH;
      w = h * ratio;
    }
    const x = boxX + (boxW - w) / 2;
    const y = boxY + (boxH - h) / 2;
    ctx.drawImage(img, x, y, w, h);
    if (addCutBorder) {
      ctx.save();
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);
      ctx.restore();
    }
  };

  if (layout === 'vertical') {
    const slotH = (availH - gapPx) / 2;
    drawCard(frontImg, padding, padding, availW, Math.min(slotH, 540));
    drawCard(backImg, padding, padding + Math.min(slotH, 540) + gapPx, availW, Math.min(slotH, 540));
  } else {
    const slotW = (availW - gapPx) / 2;
    drawCard(frontImg, padding, padding, slotW, availH);
    drawCard(backImg, padding + slotW + gapPx, padding, slotW, availH);
  }

  return canvas;
}

export function renderPrintSheetCanvas(options: {
  photoImg: HTMLImageElement;
  paper: '4x6' | 'a4';
  copies: number;
  photoRatio: '3.5x4.5' | 'square';
  showCutGuides: boolean;
}): HTMLCanvasElement {
  const { photoImg, paper, copies, photoRatio, showCutGuides } = options;

  // 300 DPI canvas dimensions
  const width = paper === '4x6' ? 1800 : 2480;
  const height = paper === '4x6' ? 1200 : 3508;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Standard 3.5cm x 4.5cm at 300 DPI ~ 413 x 531 px
  const tileW = photoRatio === 'square' ? 413 : 413;
  const tileH = photoRatio === 'square' ? 413 : 531;
  const gap = 32;

  const cols = Math.max(1, Math.floor((width - 80) / (tileW + gap)));
  const maxRows = Math.max(1, Math.floor((height - 80) / (tileH + gap)));
  const totalSlots = Math.min(copies, cols * maxRows);

  const usedCols = Math.min(cols, totalSlots);
  const usedRows = Math.ceil(totalSlots / cols);
  const gridW = usedCols * tileW + (usedCols - 1) * gap;
  const gridH = usedRows * tileH + (usedRows - 1) * gap;
  const startX = (width - gridW) / 2;
  const startY = (height - gridH) / 2;

  // Cover-crop source photo cleanly to tile aspect ratio
  const imgRatio = photoImg.naturalWidth / Math.max(1, photoImg.naturalHeight);
  const targetRatio = tileW / tileH;
  let sx = 0;
  let sy = 0;
  let sw = photoImg.naturalWidth;
  let sh = photoImg.naturalHeight;
  if (imgRatio > targetRatio) {
    sw = photoImg.naturalHeight * targetRatio;
    sx = (photoImg.naturalWidth - sw) / 2;
  } else {
    sh = photoImg.naturalWidth / targetRatio;
    sy = (photoImg.naturalHeight - sh) / 2;
  }

  for (let i = 0; i < totalSlots; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (tileW + gap);
    const y = startY + row * (tileH + gap);

    ctx.drawImage(photoImg, sx, sy, sw, sh, x, y, tileW, tileH);

    if (showCutGuides) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, tileW, tileH);
    }
  }

  return canvas;
}
