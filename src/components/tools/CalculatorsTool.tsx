import { useState } from 'react';
import { Calendar, CheckCircle2, GraduationCap, Plus, Trash2, XCircle } from 'lucide-react';
import {
  calculateExactAge,
  calculateWeightedCgpa,
  checkAgeEligibility,
  convertCgpaToPercentage,
  type GradingScaleId,
  type SemesterEntry,
} from '../../lib/calculators';
import type { Language } from '../../lib/i18n';

interface CalculatorsToolProps {
  language: Language;
}

export function CalculatorsTool({ language }: CalculatorsToolProps) {
  const [subTab, setSubTab] = useState<'age' | 'cgpa'>('age');

  // Age calculator state
  const [dob, setDob] = useState<string>('2002-08-14');
  const [cutoff, setCutoff] = useState<string>('2026-08-01');
  const [minAge, setMinAge] = useState<number>(21);
  const [maxAge, setMaxAge] = useState<number>(32);

  const ageResult = calculateExactAge(dob, cutoff);
  const eligibility = checkAgeEligibility(ageResult, minAge, maxAge);

  // CGPA calculator state
  const [cgpaInput, setCgpaInput] = useState<string>('8.45');
  const [scale, setScale] = useState<GradingScaleId>('cbse_9_5');
  const [customMult, setCustomMult] = useState<number>(9.5);
  const [semesters, setSemesters] = useState<SemesterEntry[]>([
    { sgpa: 8.2, credits: 22 },
    { sgpa: 8.7, credits: 24 },
  ]);

  const cgpaNum = Number(cgpaInput);
  const cgpaResult = convertCgpaToPercentage(cgpaNum, scale, customMult);
  const weightedCgpa = calculateWeightedCgpa(semesters);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-display">
            {language === 'HI'
              ? 'आयु व CGPA पात्रता कैलकुलेटर'
              : 'Exam Age & CGPA Calculators'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {language === 'HI'
              ? 'आधिकारिक फॉर्म कट-ऑफ तिथि और विश्वविद्यालय ग्रेडिंग रूपांतरण की सटीक गणना करें।'
              : 'Verify exact exam cut-off age limits and convert university CGPA or semester SGPAs to percentage.'}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('age')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'age'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{language === 'HI' ? 'आयु कैलकुलेटर' : 'Age Eligibility'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('cgpa')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'cgpa'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>{language === 'HI' ? 'CGPA से प्रतिशत' : 'CGPA & SGPA'}</span>
          </button>
        </div>
      </div>

      {subTab === 'age' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="calc-dob"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {language === 'HI' ? 'जन्म तिथि (DOB)' : 'Date of Birth'}
                </label>
                <input
                  id="calc-dob"
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="calc-cutoff"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {language === 'HI' ? 'परीक्षा कट-ऑफ तिथि' : 'Exam Cut-off Date'}
                </label>
                <input
                  id="calc-cutoff"
                  type="date"
                  value={cutoff}
                  onChange={(e) => setCutoff(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: '01 Aug 2026 (UPSC/SSC)', val: '2026-08-01' },
                { label: '01 Jan 2026', val: '2026-01-01' },
                { label: '01 Jul 2026', val: '2026-07-01' },
              ].map((s) => (
                <button
                  key={s.val}
                  type="button"
                  onClick={() => setCutoff(s.val)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <label
                  htmlFor="min-age"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {language === 'HI' ? 'न्यूनतम आयु (वर्ष)' : 'Min Age (Years)'}
                </label>
                <input
                  id="min-age"
                  type="number"
                  min={14}
                  max={65}
                  value={minAge}
                  onChange={(e) => setMinAge(Number(e.target.value) || 18)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="max-age"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {language === 'HI' ? 'अधिकतम आयु (वर्ष)' : 'Max Age (Years)'}
                </label>
                <input
                  id="max-age"
                  type="number"
                  min={14}
                  max={65}
                  value={maxAge}
                  onChange={(e) => setMaxAge(Number(e.target.value) || 32)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6 space-y-5">
            {ageResult.isValid ? (
              <>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'HI' ? 'कट-ऑफ तिथि पर सटीक आयु' : 'Exact Age on Cut-off Date'}
                  </div>
                  <div
                    data-testid="exact-age-output"
                    className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1"
                  >
                    {ageResult.years}y · {ageResult.months}m · {ageResult.days}d
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 border-t border-slate-200 dark:border-slate-800 pt-4">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Total Months</div>
                    <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {ageResult.totalMonths.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Total Weeks</div>
                    <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {ageResult.totalWeeks.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Total Days</div>
                    <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {ageResult.totalDays.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div
                  className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-sm font-medium ${
                    eligibility.eligible
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  {eligibility.eligible ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 shrink-0" />
                  )}
                  <span>
                    {eligibility.eligible ? 'Eligible: ' : 'Not Eligible: '}
                    {eligibility.reason}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-sm text-rose-600 dark:text-rose-400 font-medium">
                {ageResult.error}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="cgpa-val"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {language === 'HI' ? 'आपका CGPA' : 'CGPA Score'}
                </label>
                <input
                  id="cgpa-val"
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  value={cgpaInput}
                  onChange={(e) => setCgpaInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>

              <div>
                <label
                  htmlFor="cgpa-scale"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {language === 'HI' ? 'विश्वविद्यालय / बोर्ड सूत्र' : 'Conversion Formula'}
                </label>
                <select
                  id="cgpa-scale"
                  value={scale}
                  onChange={(e) => setScale(e.target.value as GradingScaleId)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="cbse_9_5">CBSE Standard (× 9.5)</option>
                  <option value="aicte_10">AICTE / Engineering ((CGPA − 0.75) × 10)</option>
                  <option value="vtu_10">VTU Formula ((CGPA − 0.75) × 10)</option>
                  <option value="mumbai_7">Mumbai 7-Point ((7.1 × CGPA) + 11)</option>
                  <option value="custom">Custom Multiplier</option>
                </select>
              </div>
            </div>

            {scale === 'custom' && (
              <div>
                <label
                  htmlFor="custom-mult"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Custom Multiplier
                </label>
                <input
                  id="custom-mult"
                  type="number"
                  step="0.1"
                  value={customMult}
                  onChange={(e) => setCustomMult(Number(e.target.value) || 9.5)}
                  className="w-40 h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>
            )}

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'HI' ? 'समतुल्य प्रतिशत' : 'Equivalent Percentage'}
              </div>
              {cgpaResult.isValid ? (
                <>
                  <div
                    data-testid="cgpa-percentage-output"
                    className="text-3xl font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400"
                  >
                    {cgpaResult.percentage}%
                  </div>
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {cgpaResult.division} ·{' '}
                    <span className="text-slate-500 dark:text-slate-400">
                      {cgpaResult.formulaText}
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-sm text-rose-600 dark:text-rose-400">
                  {cgpaResult.error}
                </div>
              )}
            </div>
          </div>

          {/* Credit-weighted SGPA -> CGPA Calculator */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {language === 'HI'
                    ? 'सेमेस्टर SGPA से CGPA'
                    : 'Semester SGPA to Weighted CGPA'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Credit-weighted cumulative GPA across semesters
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSemesters((prev) => [...prev, { sgpa: 8.5, credits: 20 }])
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Sem</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
              {semesters.map((sem, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <span className="col-span-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                    Sem {idx + 1}
                  </span>
                  <div className="col-span-4">
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      max={10}
                      aria-label={`Semester ${idx + 1} SGPA`}
                      value={sem.sgpa}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setSemesters((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, sgpa: val } : s)),
                        );
                      }}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                  </div>
                  <div className="col-span-4">
                    <input
                      type="number"
                      min={1}
                      max={50}
                      aria-label={`Semester ${idx + 1} Credits`}
                      value={sem.credits}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setSemesters((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, credits: val } : s)),
                        );
                      }}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove Semester ${idx + 1}`}
                    onClick={() =>
                      setSemesters((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Weighted CGPA
              </span>
              <div className="flex items-center gap-3">
                <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {weightedCgpa}
                </span>
                <button
                  type="button"
                  onClick={() => setCgpaInput(String(weightedCgpa))}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Apply to Converter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
