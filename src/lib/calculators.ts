export interface ExactAgeResult {
  isValid: boolean;
  error?: string;
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalWeeks: number;
  totalMonths: number;
}

function parseISODateUTC(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function calculateExactAge(dobISO: string, cutoffISO: string): ExactAgeResult {
  const dob = parseISODateUTC(dobISO);
  const cutoff = parseISODateUTC(cutoffISO);

  if (!dob || !cutoff) {
    return {
      isValid: false,
      error: 'Enter valid dates in YYYY-MM-DD format.',
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
      totalWeeks: 0,
      totalMonths: 0,
    };
  }

  if (dob.getTime() > cutoff.getTime()) {
    return {
      isValid: false,
      error: 'Date of birth cannot be after the cut-off date.',
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
      totalWeeks: 0,
      totalMonths: 0,
    };
  }

  let years = cutoff.getUTCFullYear() - dob.getUTCFullYear();
  let months = cutoff.getUTCMonth() - dob.getUTCMonth();
  let days = cutoff.getUTCDate() - dob.getUTCDate();

  if (days < 0) {
    // Days in the month immediately preceding cutoff month
    const prevMonthLastDay = new Date(
      Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth(), 0),
    ).getUTCDate();
    days += prevMonthLastDay;
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const totalDays = Math.round((cutoff.getTime() - dob.getTime()) / 86_400_000);
  const totalWeeks = Math.floor(totalDays / 7);
  const totalMonths = years * 12 + months;

  return {
    isValid: true,
    years,
    months,
    days,
    totalDays,
    totalWeeks,
    totalMonths,
  };
}

export function checkAgeEligibility(
  age: ExactAgeResult,
  minYears: number,
  maxYears: number,
): { eligible: boolean; reason: string } {
  if (!age.isValid) {
    return { eligible: false, reason: age.error ?? 'Invalid dates' };
  }
  if (age.years < minYears) {
    return {
      eligible: false,
      reason: `Below minimum age limit of ${minYears} years.`,
    };
  }
  if (age.years > maxYears || (age.years === maxYears && (age.months > 0 || age.days > 0))) {
    return {
      eligible: false,
      reason: `Exceeds upper age limit of ${maxYears} years.`,
    };
  }
  return {
    eligible: true,
    reason: `Meets ${minYears}–${maxYears} years eligibility window.`,
  };
}

export type GradingScaleId = 'cbse_9_5' | 'aicte_10' | 'vtu_10' | 'mumbai_7' | 'custom';

export interface CgpaConversionResult {
  isValid: boolean;
  error?: string;
  percentage: number;
  division: string;
  formulaText: string;
}

export function convertCgpaToPercentage(
  cgpa: number,
  scale: GradingScaleId,
  customMultiplier = 9.5,
): CgpaConversionResult {
  const maxScale = scale === 'mumbai_7' ? 7 : 10;
  if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > maxScale) {
    return {
      isValid: false,
      error: `Enter a CGPA between 0 and ${maxScale}.`,
      percentage: 0,
      division: 'Invalid',
      formulaText: '',
    };
  }

  let rawPct = 0;
  let formulaText = '';

  switch (scale) {
    case 'cbse_9_5':
      rawPct = cgpa * 9.5;
      formulaText = 'CGPA × 9.5 (CBSE Standard)';
      break;
    case 'aicte_10':
      rawPct = cgpa === 0 ? 0 : Math.max(0, (cgpa - 0.75) * 10);
      formulaText = '(CGPA − 0.75) × 10 (AICTE / Engineering)';
      break;
    case 'vtu_10':
      rawPct = cgpa === 0 ? 0 : Math.max(0, (cgpa - 0.75) * 10);
      formulaText = '(CGPA − 0.75) × 10 (VTU Formula)';
      break;
    case 'mumbai_7':
      rawPct = 7.1 * cgpa + 11;
      if (cgpa === 0) rawPct = 0;
      formulaText = '(7.1 × CGPA) + 11 (7-Point Scale)';
      break;
    case 'custom': {
      const mult = Number.isFinite(customMultiplier) && customMultiplier > 0 ? customMultiplier : 9.5;
      rawPct = cgpa * mult;
      formulaText = `CGPA × ${mult}`;
      break;
    }
  }

  const percentage = Number(Math.min(100, Math.max(0, rawPct)).toFixed(2));
  let division = 'Pass Class';
  if (percentage >= 75) division = 'First Class with Distinction';
  else if (percentage >= 60) division = 'First Class';
  else if (percentage >= 50) division = 'Second Class';
  else if (percentage < 35) division = 'Below Passing Threshold';

  return {
    isValid: true,
    percentage,
    division,
    formulaText,
  };
}

export interface SemesterEntry {
  sgpa: number;
  credits: number;
}

export function calculateWeightedCgpa(semesters: SemesterEntry[]): number {
  let totalCredits = 0;
  let weightedSum = 0;
  for (const sem of semesters) {
    if (Number.isFinite(sem.sgpa) && Number.isFinite(sem.credits) && sem.credits > 0 && sem.sgpa >= 0) {
      totalCredits += sem.credits;
      weightedSum += sem.sgpa * sem.credits;
    }
  }
  if (totalCredits === 0) return 0;
  return Number((weightedSum / totalCredits).toFixed(2));
}
