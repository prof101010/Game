import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { CaseClinic } from './components/CaseClinic';
import { InciDetective } from './components/InciDetective';
import { RoutineBuilder } from './components/RoutineBuilder';
import { UI_TEXT } from './data/translations';
import { AppMode, CaseId, Language, ProgressState, RoutineQuestionnaire } from './types';

const STORAGE_LANG_KEY = 'dermalab_lang_v1';
const STORAGE_PROGRESS_KEY = 'dermalab_progress_v1';

const DEFAULT_PROGRESS: ProgressState = {
  caseScores: {},
  completedCases: [],
  solvedInci: [],
  savedQuestionnaire: null,
};

function loadInitialLang(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === 'en' || saved === 'fa') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'fa';
}

function loadInitialProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      caseScores: parsed.caseScores ?? {},
      completedCases: Array.isArray(parsed.completedCases) ? parsed.completedCases : [],
      solvedInci: Array.isArray(parsed.solvedInci) ? parsed.solvedInci : [],
      savedQuestionnaire: parsed.savedQuestionnaire ?? null,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>(loadInitialLang);
  const [mode, setMode] = useState<AppMode>('clinic');
  const [activeCaseId, setActiveCaseId] = useState<CaseId>('oily_acne');
  const [progress, setProgress] = useState<ProgressState>(loadInitialProgress);

  const t = UI_TEXT[lang];

  // Sync <html lang="" dir=""> and document title
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.title =
      lang === 'fa'
        ? 'DermaLab — استودیوی سد دفاعی و روتین پوست'
        : 'DermaLab: Barrier & Routine Studio';
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  // Persist progress state locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  const handleRecordCaseResult = (caseId: CaseId, score: number) => {
    setProgress((prev) => {
      const prevBest = prev.caseScores[caseId] ?? 0;
      const nextBest = Math.max(prevBest, score);
      const completed = prev.completedCases.includes(caseId)
        ? prev.completedCases
        : score >= 70
          ? [...prev.completedCases, caseId]
          : prev.completedCases;
      return {
        ...prev,
        caseScores: { ...prev.caseScores, [caseId]: nextBest },
        completedCases: completed,
      };
    });
  };

  const handleSolveInci = (caseId: CaseId) => {
    setProgress((prev) => {
      if (prev.solvedInci.includes(caseId)) return prev;
      return { ...prev, solvedInci: [...prev.solvedInci, caseId] };
    });
  };

  const handleSaveQuestionnaire = (q: RoutineQuestionnaire) => {
    setProgress((prev) => ({ ...prev, savedQuestionnaire: q }));
  };

  const navItems: { key: AppMode; label: string }[] = [
    { key: 'clinic', label: t.navClinic },
    { key: 'inci', label: t.navInci },
    { key: 'builder', label: t.navBuilder },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6] text-[#1E293B]">
      {/* Strict 3-Zone Top Bar */}
      <header className="border-b border-[#DCE2DF] bg-white">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setMode('clinic')}
            className="text-lg font-semibold tracking-tight text-[#0F766E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.brand}
          </button>

          {/* Zone 2: Single-line mode navigation links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = mode === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setMode(item.key)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#0F766E] text-[#1E293B]'
                      : 'border-transparent text-[#52606D] hover:text-[#1E293B]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single language toggle action */}
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'fa' ? 'en' : 'fa'))}
            className="px-3.5 py-2 text-xs font-semibold text-[#1E293B] border border-[#DCE2DF] rounded-lg bg-[#F7F8F6] hover:bg-[#EFF2F0] hover:border-[#B6C2BE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.langToggle}
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Mobile Primary"
          className="md:hidden border-t border-[#EDF1EF] px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = mode === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setMode(item.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F766E] text-white'
                    : 'text-[#52606D] hover:bg-[#EFF2F0] hover:text-[#1E293B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Educational Disclaimer Strip */}
      <div className="border-b border-[#E6ECE9] bg-[#F1F5F3]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-start sm:items-center gap-2 text-xs text-[#475569]">
          <Info className="w-4 h-4 text-[#4D7C72] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <p className="leading-relaxed">{t.disclaimer}</p>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {mode === 'clinic' && (
          <CaseClinic
            lang={lang}
            activeCaseId={activeCaseId}
            onSelectCase={setActiveCaseId}
            progress={progress}
            onRecordCaseResult={handleRecordCaseResult}
          />
        )}
        {mode === 'inci' && (
          <InciDetective
            lang={lang}
            activeCaseId={activeCaseId}
            onSelectCase={setActiveCaseId}
            progress={progress}
            onSolveInci={handleSolveInci}
          />
        )}
        {mode === 'builder' && (
          <RoutineBuilder
            lang={lang}
            initialQuestionnaire={progress.savedQuestionnaire}
            onSaveQuestionnaire={handleSaveQuestionnaire}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#DCE2DF] bg-white mt-10">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#52606D]">
          <span>{t.brand}</span>
          <span>{t.footerNote}</span>
        </div>
      </footer>
    </div>
  );
}
