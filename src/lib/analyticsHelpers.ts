export type AdSlot = 'top_banner' | 'mid_banner' | 'bottom_banner';
export type AdMediaType = 'image' | 'video';

export interface AdBannerRecord {
  id: string;
  title: string;
  subtitle?: string;
  slot: AdSlot;
  mediaType: AdMediaType;
  mediaUrl: string;
  targetUrl?: string;
  ctaLabel?: string;
  active: boolean;
  priority: number;
  clicks: number;
  impressions: number;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export type AnalyticsEventType =
  | 'app_open'
  | 'photo_export'
  | 'signature_export'
  | 'pdf_export'
  | 'id_merge'
  | 'print_sheet'
  | 'ai_photo_check'
  | 'ai_notification_scan'
  | 'ad_click';

export interface AnalyticsEventRecord {
  id: string;
  userId: string;
  userEmail: string;
  eventType: AnalyticsEventType;
  toolName: string;
  examPreset?: string;
  outputSizeKb?: number;
  platform: 'android' | 'web';
  createdAt: Date | null;
}

export interface UserProfileRecord {
  userId: string;
  displayName: string;
  email: string;
  photoUrl: string;
  role: 'student' | 'admin';
  totalVisits: number;
  totalExports: number;
  preferredLanguage: 'EN' | 'HI';
  lastActiveAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function computeCtrPercent(clicks: number, impressions: number): number {
  if (!Number.isFinite(clicks) || !Number.isFinite(impressions) || impressions <= 0) {
    return 0;
  }
  return Number(((clicks / impressions) * 100).toFixed(2));
}

export function selectHighestPriorityAdForSlot(
  ads: AdBannerRecord[],
  slot: AdSlot,
): AdBannerRecord | null {
  const candidates = ads.filter((ad) => ad.active === true && ad.slot === slot && Boolean(ad.mediaUrl));
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const bTime = b.updatedAt ? b.updatedAt.getTime() : 0;
    const aTime = a.updatedAt ? a.updatedAt.getTime() : 0;
    return bTime - aTime;
  });

  return candidates[0];
}

export function aggregatePlatformSplit(events: AnalyticsEventRecord[]): {
  android: number;
  web: number;
  androidPct: number;
  webPct: number;
} {
  let android = 0;
  let web = 0;
  for (const ev of events) {
    if (ev.platform === 'android') android++;
    else if (ev.platform === 'web') web++;
  }
  const total = android + web;
  if (total === 0) {
    return { android: 0, web: 0, androidPct: 0, webPct: 0 };
  }
  return {
    android,
    web,
    androidPct: Math.round((android / total) * 100),
    webPct: Math.round((web / total) * 100),
  };
}

export function aggregateToolCounts(
  events: AnalyticsEventRecord[],
): Array<{ name: string; count: number }> {
  const map = new Map<string, number>();
  for (const ev of events) {
    if (ev.eventType === 'app_open') continue;
    const key = ev.toolName || ev.eventType;
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function aggregatePresetCounts(
  events: AnalyticsEventRecord[],
): Array<{ name: string; count: number }> {
  const map = new Map<string, number>();
  for (const ev of events) {
    if (!ev.examPreset) continue;
    map.set(ev.examPreset, (map.get(ev.examPreset) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function aggregateDailyActivity(
  events: AnalyticsEventRecord[],
  days = 7,
  referenceDate = new Date(),
): Array<{ dateKey: string; label: string; visits: number; exports: number }> {
  const buckets: Array<{ dateKey: string; label: string; visits: number; exports: number }> = [];
  const indexByKey = new Map<string, number>();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(referenceDate);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dateKey = `${yyyy}-${mm}-${dd}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    indexByKey.set(dateKey, buckets.length);
    buckets.push({ dateKey, label, visits: 0, exports: 0 });
  }

  for (const ev of events) {
    if (!ev.createdAt) continue;
    const d = ev.createdAt;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const key = `${yyyy}-${mm}-${dd}`;
    const idx = indexByKey.get(key);
    if (idx === undefined) continue;
    if (ev.eventType === 'app_open') {
      buckets[idx].visits += 1;
    } else if (ev.eventType !== 'ad_click') {
      buckets[idx].exports += 1;
    }
  }

  return buckets;
}
