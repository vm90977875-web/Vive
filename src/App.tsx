import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Calculator,
  Camera,
  CreditCard,
  FileText,
  Grid,
  Languages,
  Moon,
  PenTool,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type AppSection } from './components/Header';
import { AdSlotBanner } from './components/AdSlotBanner';
import { PhotoResizerTool } from './components/tools/PhotoResizerTool';
import { SignatureCleanerTool } from './components/tools/SignatureCleanerTool';
import { PdfCompressorTool } from './components/tools/PdfCompressorTool';
import { IdMergerTool } from './components/tools/IdMergerTool';
import { PrintSheetTool } from './components/tools/PrintSheetTool';
import { CalculatorsTool } from './components/tools/CalculatorsTool';
import { AdminDashboard } from './components/admin/AdminDashboard';
import {
  auth,
  checkIsUserAdmin,
  logWebAnalyticsEvent,
  signInWithGooglePopup,
  signOutUser,
  subscribeActiveAds,
  syncUserSessionToFirestore,
  testFirestoreConnection,
  updateUserPreferredLanguage,
} from './lib/firebase';
import type { AdBannerRecord, AnalyticsEventType } from './lib/analyticsHelpers';
import { TRANSLATIONS, type Language } from './lib/i18n';

function FormReadyApp() {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = window.localStorage.getItem('formready_lang');
    return saved === 'HI' ? 'HI' : 'EN';
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = window.localStorage.getItem('formready_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [activeSection, setActiveSection] = useState<AppSection>('photo');
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [activeAds, setActiveAds] = useState<AdBannerRecord[]>([]);

  const syncedVisitUidRef = useRef<string | null>(null);
  const t = TRANSLATIONS[language];

  // Sync dark class onto <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('formready_theme', theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem('formready_lang', language);
  }, [language]);

  // Boot Firestore connection check & public active ads listener
  useEffect(() => {
    testFirestoreConnection();

    const unsubAds = subscribeActiveAds(
      (ads) => setActiveAds(ads),
      () => {
        // Keep public studio clean if ads query fails
      },
    );

    return () => unsubAds();
  }, []);

  // Auth Readiness Gate & User Session Sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const adminFlag = await checkIsUserAdmin(currentUser);
        setIsAdmin(adminFlag);

        if (syncedVisitUidRef.current !== currentUser.uid) {
          syncedVisitUidRef.current = currentUser.uid;
          syncUserSessionToFirestore(currentUser, language).catch(() => {});
          logWebAnalyticsEvent({
            eventType: 'app_open',
            toolName: 'FormReady Web Studio',
            incrementUserExport: false,
          }).catch(() => {});
        }
      } else {
        setIsAdmin(false);
        syncedVisitUidRef.current = null;
      }
      setAuthReady(true);
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    if (activeSection === 'admin') {
      setActiveSection('photo');
    }
  };

  const handleLanguageChange = (nextLang: Language) => {
    setLanguage(nextLang);
    if (user) {
      updateUserPreferredLanguage(user, nextLang).catch(() => {});
    }
  };

  const handleExportRecorded = (params: {
    eventType: AnalyticsEventType;
    toolName: string;
    examPreset?: string;
    outputSizeKb?: number;
  }) => {
    if (!user) return;
    logWebAnalyticsEvent({
      ...params,
      incrementUserExport: true,
    }).catch(() => {});
  };

  const toolItems: Array<{
    id: Exclude<AppSection, 'admin'>;
    label: string;
    shortLabel: string;
    icon: typeof Camera;
  }> = [
    {
      id: 'photo',
      label: t.tools.photo.title,
      shortLabel: language === 'HI' ? 'फोटो रीसाइज़र' : 'Photo Resizer',
      icon: Camera,
    },
    {
      id: 'signature',
      label: t.tools.signature.title,
      shortLabel: language === 'HI' ? 'हस्ताक्षर' : 'Signature',
      icon: PenTool,
    },
    {
      id: 'pdf',
      label: t.tools.pdf.title,
      shortLabel: language === 'HI' ? 'PDF कम्प्रेसर' : 'Image to PDF',
      icon: FileText,
    },
    {
      id: 'idmerge',
      label: t.tools.idmerge.title,
      shortLabel: language === 'HI' ? 'ID मर्जर' : 'ID Merger',
      icon: CreditCard,
    },
    {
      id: 'printsheet',
      label: t.tools.printsheet.title,
      shortLabel: language === 'HI' ? 'प्रिंट शीट' : 'Print Sheet',
      icon: Grid,
    },
    {
      id: 'calculators',
      label: t.tools.calculators.title,
      shortLabel: language === 'HI' ? 'आयु व CGPA' : 'Calculators',
      icon: Calculator,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Header
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        user={user}
        isAdmin={isAdmin}
        authLoading={authLoading || !authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        language={language}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {authError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {authError}
          </div>
        )}

        {activeSection === 'admin' ? (
          isAdmin && user ? (
            <AdminDashboard adminEmail={user.email || ''} />
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center max-w-lg mx-auto space-y-4">
              <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
              <h1 className="text-xl font-bold font-display">
                Admin Access Required
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Sign in with an authorized administrator account to view FormReady Studio analytics and manage ad slots.
              </p>
              <button
                type="button"
                onClick={() => setActiveSection('photo')}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
              >
                Return to Student Studio
              </button>
            </div>
          )
        ) : (
          <>
            {/* Top Dynamic Ad Slot (renders nothing if no active ad) */}
            <AdSlotBanner
              ads={activeAds}
              slot="top_banner"
              sponsoredLabel={t.common.sponsored}
            />

            {/* Hero Intro + Workspace Mode Controls (Language & Theme outside header) */}
            <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-2">
              <div className="max-w-2xl space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-display text-balance">
                  {t.heroTitle}
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.heroSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {/* Language Switcher */}
                <div
                  role="group"
                  aria-label={t.languageLabel}
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <Languages className="w-4 h-4 text-slate-400 ml-2 mr-1" />
                  <button
                    type="button"
                    onClick={() => handleLanguageChange('EN')}
                    className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      language === 'EN'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLanguageChange('HI')}
                    className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      language === 'HI'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    हिंदी
                  </button>
                </div>

                {/* Light / Dark Theme Toggle */}
                <button
                  type="button"
                  onClick={() =>
                    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
                  }
                  aria-label="Toggle Light or Dark theme"
                  className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {theme === 'light' ? (
                    <>
                      <Moon className="w-4 h-4 text-slate-500" />
                      <span>{t.themeDark}</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-4 h-4 text-amber-400" />
                      <span>{t.themeLight}</span>
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Interactive 6-Tool Switcher Strip */}
            <nav
              aria-label="Document preparation tools"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
            >
              {toolItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`min-h-[48px] flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                    />
                    <span className="text-xs font-semibold truncate">
                      {item.shortLabel}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Active Tool Workspace */}
            <section aria-live="polite">
              {activeSection === 'photo' && (
                <PhotoResizerTool
                  language={language}
                  onExportRecorded={handleExportRecorded}
                />
              )}
              {activeSection === 'signature' && (
                <SignatureCleanerTool
                  language={language}
                  onExportRecorded={handleExportRecorded}
                />
              )}
              {activeSection === 'pdf' && (
                <PdfCompressorTool
                  language={language}
                  onExportRecorded={handleExportRecorded}
                />
              )}
              {activeSection === 'idmerge' && (
                <IdMergerTool
                  language={language}
                  onExportRecorded={handleExportRecorded}
                />
              )}
              {activeSection === 'printsheet' && (
                <PrintSheetTool
                  language={language}
                  onExportRecorded={handleExportRecorded}
                />
              )}
              {activeSection === 'calculators' && (
                <CalculatorsTool language={language} />
              )}
            </section>

            {/* Mid Dynamic Ad Slot (renders nothing if no active ad) */}
            <AdSlotBanner
              ads={activeAds}
              slot="mid_banner"
              sponsoredLabel={t.common.sponsored}
            />

            {/* Bottom Dynamic Ad Slot (renders nothing if no active ad) */}
            <AdSlotBanner
              ads={activeAds}
              slot="bottom_banner"
              sponsoredLabel={t.common.sponsored}
            />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>FormReady Studio · Student Document Preparation Suite</span>
          <span>
            {language === 'HI'
              ? 'सभी फोटो व PDF सीधे आपके ब्राउज़र में प्रोसेस होते हैं।'
              : 'Photos, signatures, and PDFs are processed locally in your browser.'}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FormReadyApp />
    </ErrorBoundary>
  );
}
