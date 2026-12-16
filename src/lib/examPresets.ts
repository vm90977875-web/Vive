export interface ExamPreset {
  id: string;
  name: string;
  nameHi: string;
  category: 'photo' | 'signature' | 'both';
  widthPx: number;
  heightPx: number;
  minKb: number;
  maxKb: number;
  defaultTargetKb: number;
  dpi: number;
  notes: string;
  notesHi: string;
}

export const EXAM_PRESETS: ExamPreset[] = [
  {
    id: 'upsc',
    name: 'UPSC CSE / NDA',
    nameHi: 'UPSC CSE / NDA',
    category: 'both',
    widthPx: 550,
    heightPx: 550,
    minKb: 20,
    maxKb: 300,
    defaultTargetKb: 95,
    dpi: 300,
    notes: 'Square 1:1 photo (350–1000px), 20–300 KB JPEG',
    notesHi: 'वर्गाकार 1:1 फोटो (350–1000px), 20–300 KB JPEG',
  },
  {
    id: 'ssc',
    name: 'SSC CGL / CHSL / MTS',
    nameHi: 'SSC CGL / CHSL / MTS',
    category: 'both',
    widthPx: 413,
    heightPx: 531,
    minKb: 20,
    maxKb: 50,
    defaultTargetKb: 42,
    dpi: 300,
    notes: '3.5 × 4.5 cm (413 × 531 px), strictly 20–50 KB',
    notesHi: '3.5 × 4.5 सेमी (413 × 531 px), 20–50 KB के भीतर',
  },
  {
    id: 'neet_passport',
    name: 'NEET UG / CUET Passport',
    nameHi: 'NEET UG / CUET पासपोर्ट',
    category: 'both',
    widthPx: 413,
    heightPx: 531,
    minKb: 10,
    maxKb: 200,
    defaultTargetKb: 120,
    dpi: 300,
    notes: 'White background recommended, 10–200 KB JPEG',
    notesHi: 'सफेद पृष्ठभूमि अनुशंसित, 10–200 KB JPEG',
  },
  {
    id: 'neet_postcard',
    name: 'NEET Postcard (4×6 in)',
    nameHi: 'NEET पोस्टकार्ड (4×6 इंच)',
    category: 'photo',
    widthPx: 1200,
    heightPx: 1800,
    minKb: 50,
    maxKb: 300,
    defaultTargetKb: 180,
    dpi: 300,
    notes: '4 × 6 inch postcard portrait, 50–300 KB JPEG',
    notesHi: '4 × 6 इंच पोस्टकार्ड फोटो, 50–300 KB JPEG',
  },
  {
    id: 'ibps',
    name: 'IBPS / SBI PO & Clerk',
    nameHi: 'IBPS / SBI PO व क्लर्क',
    category: 'both',
    widthPx: 200,
    heightPx: 230,
    minKb: 20,
    maxKb: 50,
    defaultTargetKb: 38,
    dpi: 200,
    notes: '200 × 230 px portrait, strictly 20–50 KB',
    notesHi: '200 × 230 px फोटो, 20–50 KB के भीतर',
  },
  {
    id: 'gate',
    name: 'GATE / IIT JAM',
    nameHi: 'GATE / IIT JAM',
    category: 'both',
    widthPx: 480,
    heightPx: 640,
    minKb: 5,
    maxKb: 200,
    defaultTargetKb: 110,
    dpi: 300,
    notes: '3:4 aspect ratio (480 × 640 px), 5–200 KB',
    notesHi: '3:4 अनुपात (480 × 640 px), 5–200 KB',
  },
  {
    id: 'rrb',
    name: 'RRB NTPC / Group D',
    nameHi: 'RRB NTPC / ग्रुप D',
    category: 'both',
    widthPx: 413,
    heightPx: 531,
    minKb: 20,
    maxKb: 50,
    defaultTargetKb: 40,
    dpi: 300,
    notes: '35 × 45 mm portrait, 20–50 KB JPEG',
    notesHi: '35 × 45 मिमी पोर्ट्रेट, 20–50 KB JPEG',
  },
  {
    id: 'passport_pan',
    name: 'PAN Card / Indian Passport',
    nameHi: 'पैन कार्ड / पासपोर्ट',
    category: 'both',
    widthPx: 213,
    heightPx: 213,
    minKb: 15,
    maxKb: 50,
    defaultTargetKb: 35,
    dpi: 300,
    notes: 'PAN 213 × 213 px @ 300 DPI, under 50 KB',
    notesHi: 'पैन 213 × 213 px @ 300 DPI, 50 KB से कम',
  },
  {
    id: 'custom',
    name: 'Custom Size & KB',
    nameHi: 'कस्टम साइज़ व KB',
    category: 'both',
    widthPx: 400,
    heightPx: 500,
    minKb: 10,
    maxKb: 500,
    defaultTargetKb: 80,
    dpi: 300,
    notes: 'Specify custom pixel width, height, and target KB',
    notesHi: 'अपनी आवश्यकतानुसार चौड़ाई, ऊंचाई और KB चुनें',
  },
];

export const SIGNATURE_PRESETS: Array<{
  id: string;
  name: string;
  widthPx: number;
  heightPx: number;
  minKb: number;
  maxKb: number;
  defaultTargetKb: number;
}> = [
  { id: 'ssc_sig', name: 'SSC / IBPS / RRB (140×60)', widthPx: 280, heightPx: 120, minKb: 10, maxKb: 20, defaultTargetKb: 16 },
  { id: 'upsc_sig', name: 'UPSC CSE (350×150)', widthPx: 420, heightPx: 180, minKb: 20, maxKb: 100, defaultTargetKb: 45 },
  { id: 'neet_sig', name: 'NEET / CUET (256×64)', widthPx: 512, heightPx: 128, minKb: 4, maxKb: 30, defaultTargetKb: 18 },
  { id: 'gate_sig', name: 'GATE (560×160)', widthPx: 560, heightPx: 160, minKb: 5, maxKb: 150, defaultTargetKb: 40 },
  { id: 'pan_sig', name: 'PAN Card (400×200)', widthPx: 400, heightPx: 200, minKb: 5, maxKb: 30, defaultTargetKb: 20 },
];

export interface BinarySearchCompressionResult<T> {
  payload: T;
  quality: number;
  sizeBytes: number;
  sizeKb: number;
  iterations: number;
  withinMaxTarget: boolean;
  withinRange: boolean;
}

/**
 * Exact binary search over JPEG/WebP quality [minQuality, maxQuality] to find the
 * highest visual quality whose encoded byte size stays <= targetMaxKb * 1024.
 */
export async function binarySearchQuality<T>(options: {
  targetMaxKb: number;
  targetMinKb?: number;
  minQuality?: number;
  maxQuality?: number;
  maxIterations?: number;
  encodeAtQuality: (quality: number) => Promise<{ payload: T; sizeBytes: number }>;
}): Promise<BinarySearchCompressionResult<T>> {
  const {
    targetMaxKb,
    targetMinKb = 0,
    minQuality = 0.05,
    maxQuality = 0.98,
    maxIterations = 12,
    encodeAtQuality,
  } = options;

  const targetMaxBytes = Math.max(1024, Math.floor(targetMaxKb * 1024));
  const targetMinBytes = Math.max(0, Math.floor(targetMinKb * 1024));

  // Check highest quality first — if already under max, no quality loss needed.
  const highAttempt = await encodeAtQuality(maxQuality);
  if (highAttempt.sizeBytes <= targetMaxBytes) {
    return {
      payload: highAttempt.payload,
      quality: Number(maxQuality.toFixed(3)),
      sizeBytes: highAttempt.sizeBytes,
      sizeKb: Number((highAttempt.sizeBytes / 1024).toFixed(1)),
      iterations: 1,
      withinMaxTarget: true,
      withinRange: highAttempt.sizeBytes >= targetMinBytes,
    };
  }

  let low = minQuality;
  let high = maxQuality;
  let bestUnder: { payload: T; quality: number; sizeBytes: number } | null = null;
  let lowestAttempt = highAttempt;
  let lowestQuality = maxQuality;
  let iterations = 1;

  for (let i = 0; i < maxIterations; i++) {
    const mid = (low + high) / 2;
    iterations++;
    const attempt = await encodeAtQuality(mid);

    if (attempt.sizeBytes < lowestAttempt.sizeBytes) {
      lowestAttempt = attempt;
      lowestQuality = mid;
    }

    if (attempt.sizeBytes <= targetMaxBytes) {
      bestUnder = { payload: attempt.payload, quality: mid, sizeBytes: attempt.sizeBytes };
      low = mid;
      // Stop early if within 2% of target ceiling
      if (attempt.sizeBytes >= targetMaxBytes * 0.96) {
        break;
      }
    } else {
      high = mid;
    }
  }

  const chosen = bestUnder ?? {
    payload: lowestAttempt.payload,
    quality: lowestQuality,
    sizeBytes: lowestAttempt.sizeBytes,
  };

  return {
    payload: chosen.payload,
    quality: Number(chosen.quality.toFixed(3)),
    sizeBytes: chosen.sizeBytes,
    sizeKb: Number((chosen.sizeBytes / 1024).toFixed(1)),
    iterations,
    withinMaxTarget: chosen.sizeBytes <= targetMaxBytes,
    withinRange: chosen.sizeBytes <= targetMaxBytes && chosen.sizeBytes >= targetMinBytes,
  };
}
