import { useMemo, useState } from 'react';
import { Award, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import { INCI_PUZZLES, PATIENT_CASES } from '../data/catalog';
import { UI_TEXT } from '../data/translations';
import { CaseId, Language, ProgressState } from '../types';

interface InciDetectiveProps {
  lang: Language;
  activeCaseId: CaseId;
  onSelectCase: (id: CaseId) => void;
  progress: ProgressState;
  onSolveInci: (caseId: CaseId) => void;
}

type PickStep = 'hero' | 'trigger';

export function InciDetective({
  lang,
  activeCaseId,
  onSelectCase,
  progress,
  onSolveInci,
}: InciDetectiveProps) {
  const t = UI_TEXT[lang];

  const puzzle = useMemo(
    () => INCI_PUZZLES.find((p) => p.caseId === activeCaseId) ?? INCI_PUZZLES[0],
    [activeCaseId],
  );
  const currentCase = useMemo(
    () => PATIENT_CASES.find((c) => c.id === activeCaseId) ?? PATIENT_CASES[0],
    [activeCaseId],
  );

  const [step, setStep] = useState<PickStep>('hero');
  const [heroPick, setHeroPick] = useState<string | null>(null);
  const [triggerPick, setTriggerPick] = useState<string | null>(null);
  const [checked, setChecked] = useState<boolean>(false);

  const handleCaseSwitch = (id: CaseId) => {
    onSelectCase(id);
    setHeroPick(null);
    setTriggerPick(null);
    setStep('hero');
    setChecked(false);
  };

  const handleIngredientClick = (name: string) => {
    if (checked) return;
    if (step === 'hero') {
      setHeroPick(name);
      if (triggerPick === name) setTriggerPick(null);
      setStep('trigger');
    } else {
      setTriggerPick(name);
      if (heroPick === name) setHeroPick(null);
    }
  };

  const handleCheck = () => {
    if (!heroPick || !triggerPick) return;
    setChecked(true);
    if (heroPick === puzzle.heroName && triggerPick === puzzle.triggerName) {
      onSolveInci(puzzle.caseId);
    }
  };

  const handleReset = () => {
    setHeroPick(null);
    setTriggerPick(null);
    setStep('hero');
    setChecked(false);
  };

  const heroCorrect = checked && heroPick === puzzle.heroName;
  const triggerCorrect = checked && triggerPick === puzzle.triggerName;
  const bothCorrect = heroCorrect && triggerCorrect;
  const isSolved = progress.solvedInci.includes(puzzle.caseId);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E293B] headline-balance">
          {t.inciTitle}
        </h1>
        <p className="text-sm sm:text-[15px] text-[#52606D] max-w-3xl leading-relaxed">
          {t.inciSubtitle}
        </p>
      </div>

      {/* Case Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFF2F0] rounded-lg">
        {PATIENT_CASES.map((c, idx) => {
          const isActive = c.id === activeCaseId;
          const solved = progress.solvedInci.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => handleCaseSwitch(c.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-white text-[#1E293B] shadow-xs'
                  : 'text-[#52606D] hover:text-[#1E293B]'
              }`}
            >
              <span className="ltr-num text-[#64748B]">0{idx + 1}</span>
              <span>{c.title[lang]}</span>
              {solved && <Award className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {/* Detective Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Main INCI Bottle Label */}
        <section className="lg:col-span-7 rounded-xl border border-[#DCE2DF] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E6ECE9]">
            <div className="space-y-1">
              <div className="text-xs text-[#52606D]">
                <span>{currentCase.patientName[lang]}</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>{currentCase.skinType[lang]}</span>
              </div>
              <h2 className="text-lg font-semibold text-[#1E293B]">{puzzle.productTitle[lang]}</h2>
              <p className="text-xs text-[#475569]">
                {t.inciClaimLabel} <span className="font-medium text-[#1E293B]">{puzzle.claimNote[lang]}</span>
              </p>
            </div>
            {isSolved && (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>{t.inciBadgeSolved}</span>
              </div>
            )}
          </div>

          {/* Step Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={checked}
              onClick={() => setStep('hero')}
              className={`rounded-lg border px-3.5 py-2.5 text-start transition-colors cursor-pointer disabled:cursor-default ${
                step === 'hero' && !checked
                  ? 'border-[#0F766E] bg-[#F0F7F5]'
                  : 'border-[#DCE2DF] bg-[#F9FBFA]'
              }`}
            >
              <div className="text-xs font-semibold text-[#0F766E]">{t.inciStepHero}</div>
              <div className="mt-1 text-xs text-[#1E293B] ltr-num truncate">
                {heroPick ?? t.inciUnselected}
              </div>
            </button>
            <button
              type="button"
              disabled={checked}
              onClick={() => setStep('trigger')}
              className={`rounded-lg border px-3.5 py-2.5 text-start transition-colors cursor-pointer disabled:cursor-default ${
                step === 'trigger' && !checked
                  ? 'border-[#BE123C] bg-[#FFF1F2]'
                  : 'border-[#DCE2DF] bg-[#F9FBFA]'
              }`}
            >
              <div className="text-xs font-semibold text-[#BE123C]">{t.inciStepTrigger}</div>
              <div className="mt-1 text-xs text-[#1E293B] ltr-num truncate">
                {triggerPick ?? t.inciUnselected}
              </div>
            </button>
          </div>

          {/* Clickable INCI Ingredient Declaration */}
          <div dir="ltr" className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {puzzle.ingredients.map((ing, i) => {
                const isHeroPicked = heroPick === ing.name;
                const isTriggerPicked = triggerPick === ing.name;
                const showCorrectHero = checked && ing.isHero;
                const showCorrectTrigger = checked && ing.isTrigger;

                let stateClass =
                  'border-[#DCE2DF] bg-[#FCFDFC] text-[#1E293B] hover:border-[#0F766E] hover:bg-white';
                if (showCorrectHero) {
                  stateClass = 'border-[#047857] bg-[#ECFDF5] text-[#047857]';
                } else if (showCorrectTrigger) {
                  stateClass = 'border-[#BE123C] bg-[#FFF1F2] text-[#BE123C]';
                } else if (isHeroPicked) {
                  stateClass = 'border-[#0F766E] bg-[#0F766E] text-white';
                } else if (isTriggerPicked) {
                  stateClass = 'border-[#BE123C] bg-[#BE123C] text-white';
                }

                return (
                  <div key={ing.name} className="contents">
                    <button
                      type="button"
                      disabled={checked}
                      onClick={() => handleIngredientClick(ing.name)}
                      className={`px-3 py-2 text-xs sm:text-[13px] font-medium rounded-lg border transition-colors cursor-pointer disabled:cursor-default ltr-num ${stateClass}`}
                    >
                      <span className="opacity-55 me-1.5">{i + 1}.</span>
                      {ing.name}
                    </button>
                    {ing.isOnePercentLine && (
                      <div className="w-full flex items-center gap-2 py-1 text-[11px] text-[#52606D]">
                        <div className="h-px flex-1 bg-[#DCE2DF] border-t border-dashed border-[#B6C2BE]" />
                        <span className="ltr-num whitespace-nowrap">~1% threshold</span>
                        <div className="h-px flex-1 bg-[#DCE2DF] border-t border-dashed border-[#B6C2BE]" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <p
              dir={lang === 'fa' ? 'rtl' : 'ltr'}
              className="pt-2 text-xs text-[#52606D] leading-relaxed"
            >
              {t.inciOnePercentNote}
            </p>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-[#E6ECE9] flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!heroPick || !triggerPick || checked}
              onClick={handleCheck}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-lg hover:bg-[#115E59] disabled:bg-[#B0C0BB] disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {t.inciCheckBtn}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#52606D] border border-[#DCE2DF] rounded-lg hover:text-[#1E293B] hover:border-[#B6C2BE] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.inciResetBtn}</span>
            </button>
          </div>
        </section>

        {/* Right / Feedback Panel */}
        <section className="lg:col-span-5 rounded-xl border border-[#DCE2DF] bg-white p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#1E293B]">{currentCase.title[lang]}</h3>
            <p className="text-xs text-[#52606D] leading-relaxed">{currentCase.concernSummary[lang]}</p>
          </div>

          <div className="pt-3 border-t border-[#E6ECE9] space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#52606D]">{t.inciPickHero}</span>
              <span className="ltr-num font-semibold text-[#0F766E]">{heroPick ?? t.inciUnselected}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#52606D]">{t.inciPickTrigger}</span>
              <span className="ltr-num font-semibold text-[#BE123C]">{triggerPick ?? t.inciUnselected}</span>
            </div>
          </div>

          {checked ? (
            <div className="pt-4 border-t border-[#E6ECE9] space-y-3">
              <div
                className={`rounded-lg border px-3.5 py-3 flex items-start gap-2 text-xs font-semibold ${
                  bothCorrect
                    ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                    : heroCorrect || triggerCorrect
                      ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                      : 'border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]'
                }`}
              >
                {bothCorrect ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span className="leading-relaxed">
                  {bothCorrect
                    ? t.inciCorrectBoth
                    : heroCorrect || triggerCorrect
                      ? t.inciPartial
                      : t.inciWrongBoth}
                </span>
              </div>

              <div className="rounded-lg border border-[#A7F3D0] bg-[#F4FBF8] p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#047857]">{t.inciHeroAnswer}</span>
                  <span className="ltr-num font-semibold text-[#1E293B]">{puzzle.heroName}</span>
                </div>
                <p className="text-xs text-[#334155] leading-relaxed">{puzzle.heroExplanation[lang]}</p>
              </div>

              <div className="rounded-lg border border-[#FECDD3] bg-[#FFF7F8] p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#BE123C]">{t.inciTriggerAnswer}</span>
                  <span className="ltr-num font-semibold text-[#1E293B]">{puzzle.triggerName}</span>
                </div>
                <p className="text-xs text-[#334155] leading-relaxed">{puzzle.triggerExplanation[lang]}</p>
              </div>
            </div>
          ) : (
            <div className="pt-4 border-t border-[#E6ECE9] text-xs text-[#52606D] leading-relaxed">
              {lang === 'fa'
                ? 'راهنما: ترکیبات قبل از خط ۱٪ غلظت اصلی فرمول را می‌سازند، اما حتی مقادیر بسیار کم عطرها و آلرژن‌ها بعد از خط ۱٪ می‌توانند پوست حساس را تحریک کنند.'
                : 'Tip: Ingredients above the 1% line drive core efficacy, while fragrance allergens even below 1% can provoke reactive skin.'}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
