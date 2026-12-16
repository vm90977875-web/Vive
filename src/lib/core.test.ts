import test from 'node:test';
import assert from 'node:assert/strict';
import { binarySearchQuality } from './examPresets';
import {
  calculateExactAge,
  checkAgeEligibility,
  convertCgpaToPercentage,
  calculateWeightedCgpa,
} from './calculators';
import {
  computeCtrPercent,
  selectHighestPriorityAdForSlot,
  aggregatePlatformSplit,
  aggregateToolCounts,
  aggregateDailyActivity,
  type AdBannerRecord,
  type AnalyticsEventRecord,
} from './analyticsHelpers';

test('binarySearchQuality finds highest quality under max KB target', async () => {
  // Monotonic byte function: size = 10KB + quality * 90KB
  const result = await binarySearchQuality({
    targetMaxKb: 50,
    targetMinKb: 20,
    encodeAtQuality: async (quality) => ({
      payload: `q=${quality.toFixed(3)}`,
      sizeBytes: Math.round((10 + quality * 90) * 1024),
    }),
  });

  assert.equal(result.withinMaxTarget, true);
  assert.equal(result.withinRange, true);
  assert.ok(result.sizeKb <= 50, `Expected <= 50KB, got ${result.sizeKb}`);
  assert.ok(result.sizeKb >= 46, `Expected near 50KB ceiling, got ${result.sizeKb}`);
});

test('binarySearchQuality returns max quality directly when already under target', async () => {
  const result = await binarySearchQuality({
    targetMaxKb: 200,
    encodeAtQuality: async (quality) => ({
      payload: 'ok',
      sizeBytes: Math.round(quality * 40 * 1024),
    }),
  });

  assert.equal(result.iterations, 1);
  assert.equal(result.quality, 0.98);
  assert.equal(result.withinMaxTarget, true);
});

test('calculateExactAge handles leap years and month rollovers accurately', () => {
  const age = calculateExactAge('2000-02-29', '2026-08-01');
  assert.equal(age.isValid, true);
  assert.equal(age.years, 26);
  assert.equal(age.months, 5);
  assert.equal(age.days, 3);
  assert.ok(age.totalDays > 9600);

  const invalid = calculateExactAge('2027-01-01', '2026-08-01');
  assert.equal(invalid.isValid, false);
});

test('checkAgeEligibility enforces inclusive min and exact upper limit', () => {
  const exactMax = calculateExactAge('2005-01-01', '2026-01-01'); // 21y 0m 0d
  assert.equal(checkAgeEligibility(exactMax, 18, 21).eligible, true);

  const oneDayOver = calculateExactAge('2004-12-31', '2026-01-01'); // 21y 0m 1d
  assert.equal(checkAgeEligibility(oneDayOver, 18, 21).eligible, false);
});

test('CGPA conversion and weighted SGPA calculations match standard formulas', () => {
  const cbse = convertCgpaToPercentage(8.4, 'cbse_9_5');
  assert.equal(cbse.isValid, true);
  assert.equal(cbse.percentage, 79.8);
  assert.equal(cbse.division, 'First Class with Distinction');

  const aicte = convertCgpaToPercentage(7.75, 'aicte_10');
  assert.equal(aicte.percentage, 70);

  const weighted = calculateWeightedCgpa([
    { sgpa: 8.0, credits: 20 },
    { sgpa: 9.0, credits: 20 },
  ]);
  assert.equal(weighted, 8.5);
});

test('analytics helpers compute CTR, ad priority selection, platform split, and daily buckets', () => {
  assert.equal(computeCtrPercent(25, 1000), 2.5);
  assert.equal(computeCtrPercent(10, 0), 0);

  const ads: AdBannerRecord[] = [
    {
      id: 'ad1',
      title: 'Paused Top',
      slot: 'top_banner',
      mediaType: 'image',
      mediaUrl: 'https://example.com/1.png',
      active: false,
      priority: 100,
      clicks: 0,
      impressions: 0,
    },
    {
      id: 'ad2',
      title: 'Low Priority',
      slot: 'top_banner',
      mediaType: 'image',
      mediaUrl: 'https://example.com/2.png',
      active: true,
      priority: 5,
      clicks: 2,
      impressions: 100,
    },
    {
      id: 'ad3',
      title: 'High Priority',
      slot: 'top_banner',
      mediaType: 'video',
      mediaUrl: 'https://example.com/3.mp4',
      active: true,
      priority: 20,
      clicks: 10,
      impressions: 200,
    },
  ];

  const chosen = selectHighestPriorityAdForSlot(ads, 'top_banner');
  assert.equal(chosen?.id, 'ad3');
  assert.equal(selectHighestPriorityAdForSlot(ads, 'bottom_banner'), null);

  const refDate = new Date(2026, 11, 16, 12, 0, 0);
  const events: AnalyticsEventRecord[] = [
    {
      id: 'e1',
      userId: 'u1',
      userEmail: 'a@b.com',
      eventType: 'app_open',
      toolName: 'Studio',
      platform: 'web',
      createdAt: new Date(2026, 11, 16, 10, 0, 0),
    },
    {
      id: 'e2',
      userId: 'u1',
      userEmail: 'a@b.com',
      eventType: 'photo_export',
      toolName: 'Smart Photo Resizer',
      examPreset: 'UPSC CSE',
      platform: 'android',
      createdAt: new Date(2026, 11, 16, 11, 0, 0),
    },
    {
      id: 'e3',
      userId: 'u2',
      userEmail: 'c@d.com',
      eventType: 'pdf_export',
      toolName: 'Image-to-PDF',
      platform: 'web',
      createdAt: new Date(2026, 11, 15, 9, 0, 0),
    },
  ];

  const split = aggregatePlatformSplit(events);
  assert.equal(split.android, 1);
  assert.equal(split.web, 2);

  const tools = aggregateToolCounts(events);
  assert.equal(tools.length, 2);

  const daily = aggregateDailyActivity(events, 7, refDate);
  assert.equal(daily.length, 7);
  assert.equal(daily[6].visits, 1);
  assert.equal(daily[6].exports, 1);
  assert.equal(daily[5].exports, 1);
});
