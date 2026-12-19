import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Layers,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { EMPTY_ROUTINE, PATIENT_CASES, PRODUCT_MAP, PRODUCTS } from '../data/catalog';
import { UI_TEXT } from '../data/translations';
import { evaluateFormulationRules, runSevenDaySimulation } from '../engine/formulationEngine';
import {
  AmSlotKey,
  CaseId,
  Language,
  PhysiologyMetrics,
  PmSlotKey,
  Product,
  ProductCategory,
  ProgressState,
  RoutineSlots,
  RuleSeverity,
  SimulationOutcome,
  SlotKey,
} from '../types';
import { PhysiologyChart } from './PhysiologyChart';
import { ProductIcon } from './ProductIcon';

interface CaseClinicProps {
  lang: Language;
  activeCaseId: CaseId;
  onSelectCase: (id: CaseId) => void;
  progress: ProgressState;
  onRecordCaseResult: (caseId: CaseId, score: number) => void;
}

type ShelfFilter = 'all' | ProductCategory;

const AM_SLOTS: { key: AmSlotKey; labelKey: string }[] = [
  { key: 'am_cleanse', labelKey: 'slotAmCleanse' },
  { key: 'am_treat', labelKey: 'slotAmTreat' },
  { key: 'am_hydrate', labelKey: 'slotAmHydrate' },
  { key: 'am_spf', labelKey: 'slotAmSpf' },
];

const PM_SLOTS: { key: PmSlotKey; labelKey: string }[] = [
  { key: 'pm_precleanse', labelKey: 'slotPmPrecleanse' },
  { key: 'pm_cleanse', labelKey: 'slotPmCleanse' },
  { key: 'pm_active', labelKey: 'slotPmActive' },
  { key: 'pm_seal', labelKey: 'slotPmSeal' },
];

function getSeverityStyle(severity: RuleSeverity): {
  bg: string;
  border: string;
  text: string;
  labelKey: string;
} {
  switch (severity) {
    case 'clash':
      return {
        bg: 'bg-[#FFF1F2]',
        border: 'border-[#FECDD3]',
        text: 'text-[#BE123C]',
        labelKey: 'severityClash',
      };
    case 'order':
      return {
        bg: 'bg-[#FFFBEB]',
        border: 'border-[#FDE68A]',
        text: 'text-[#B45309]',
        labelKey: 'severityOrder',
      };
    case 'warning':
      return {
        bg: 'bg-[#FFFBEB]',
        border: 'border-[#FDE68A]',
        text: 'text-[#92400E]',
        labelKey: 'severityWarning',
      };
    case 'synergy':
      return {
        bg: 'bg-[#ECFDF5]',
        border: 'border-[#A7F3D0]',
        text: 'text-[#047857]',
        labelKey: 'severitySynergy',
      };
  }
}

function SeverityIcon({ severity }: { severity: RuleSeverity }) {
  if (severity === 'clash') return <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />;
  if (severity === 'order') return <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />;
  if (severity === 'warning') return <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />;
  return <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />;
}

export function CaseClinic({
  lang,
  activeCaseId,
  onSelectCase,
  progress,
  onRecordCaseResult,
}: CaseClinicProps) {
  const t = UI_TEXT[lang];
  const isRtl = lang === 'fa';

  const activeCase = useMemo(
    () => PATIENT_CASES.find((c) => c.id === activeCaseId) ?? PATIENT_CASES[0],
    [activeCaseId],
  );

  const [filter, setFilter] = useState<ShelfFilter>('all');
  const [slots, setSlots] = useState<RoutineSlots>({ ...EMPTY_ROUTINE });
  const [spfReapply, setSpfReapply] = useState<boolean>(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [draggedProductId, setDraggedProductId] = useState<string | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<SlotKey | null>(null);
  const [simulation, setSimulation] = useState<SimulationOutcome | null>(null);
  const [activeDay, setActiveDay] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement>(null);

  // Reset routine workspace when changing patient case
  const handleCaseSwitch = (id: CaseId) => {
    onSelectCase(id);
    setSlots({ ...EMPTY_ROUTINE });
    setSpfReapply(false);
    setSelectedProductId(null);
    setSimulation(null);
    setActiveDay(1);
    setIsPlaying(false);
  };

  // Auto-playback timer across Days 1 -> 7
  useEffect(() => {
    if (!isPlaying || !simulation) return;
    const timer = window.setInterval(() => {
      setActiveDay((prev) => {
        if (prev >= 7) {
          setIsPlaying(false);
          return 7;
        }
        return prev + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [isPlaying, simulation]);

  const filteredProducts = useMemo(() => {
    if (filter === 'all') return PRODUCTS;
    return PRODUCTS.filter((p) => p.category === filter);
  }, [filter]);

  const assignedCount = useMemo(
    () => Object.values(slots).filter(Boolean).length,
    [slots],
  );

  const hasAmSpf = useMemo(() => {
    const amIds = [slots.am_cleanse, slots.am_treat, slots.am_hydrate, slots.am_spf];
    return amIds.some((id) => id === 'broad_spectrum_spf');
  }, [slots]);

  const liveRules = useMemo(
    () => evaluateFormulationRules(activeCase, slots, spfReapply),
    [activeCase, slots, spfReapply],
  );

  const assignProductToSlot = (slotKey: SlotKey, productId: string) => {
    setSlots((prev) => ({ ...prev, [slotKey]: productId }));
    setSelectedProductId(null);
    // Automatically enable hint clarity if user removes/adds SPF
    if (productId === 'broad_spectrum_spf' && slotKey.startsWith('am_')) {
      // keep user choice for reapply
    }
  };

  const clearSlot = (slotKey: SlotKey) => {
    setSlots((prev) => {
      const next = { ...prev, [slotKey]: null };
      if (![next.am_cleanse, next.am_treat, next.am_hydrate, next.am_spf].includes('broad_spectrum_spf')) {
        setSpfReapply(false);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    setSlots({ ...EMPTY_ROUTINE });
    setSpfReapply(false);
    setSelectedProductId(null);
    setSimulation(null);
    setActiveDay(1);
    setIsPlaying(false);
  };

  const handleLoadReference = () => {
    setSlots({ ...activeCase.referenceRoutine });
    setSpfReapply(activeCase.referenceSpfReapply);
    setSelectedProductId(null);
  };

  const handleRunSimulation = () => {
    if (assignedCount === 0) return;
    const outcome = runSevenDaySimulation(activeCase, slots, spfReapply);
    setSimulation(outcome);
    setActiveDay(1);
    setIsPlaying(true);
    onRecordCaseResult(activeCase.id, outcome.score);
    // Smoothly bring the physiology stage into view on mobile/shorter screens
    window.setTimeout(() => {
      stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const currentMetrics: PhysiologyMetrics = simulation
    ? simulation.days.find((d) => d.day === activeDay) ?? simulation.days[0]
    : activeCase.baseline;

  const selectedProduct: Product | null = selectedProductId ? PRODUCT_MAP[selectedProductId] : null;

  const metricRows: Array<{
    key: keyof PhysiologyMetrics;
    label: string;
    higherIsBetter: boolean;
    barColor: string;
  }> = [
    { key: 'barrierIntegrity', label: t.metricBarrier, higherIsBetter: true, barColor: 'bg-[#0F766E]' },
    { key: 'hydrationIndex', label: t.metricHydration, higherIsBetter: true, barColor: 'bg-[#0369A1]' },
    { key: 'irritationLoad', label: t.metricIrritation, higherIsBetter: false, barColor: 'bg-[#BE123C]' },
    { key: 'congestionRisk', label: t.metricCongestion, higherIsBetter: false, barColor: 'bg-[#B45309]' },
    { key: 'uvDamage', label: t.metricUv, higherIsBetter: false, barColor: 'bg-[#475569]' },
  ];

  const getMetricStatus = (val: number, higherIsBetter: boolean): { text: string; tone: string } => {
    if (higherIsBetter) {
      if (val >= 70) return { text: t.statusOptimal, tone: 'text-[#047857]' };
      if (val >= 45) return { text: t.statusModerate, tone: 'text-[#B45309]' };
      return { text: t.statusCritical, tone: 'text-[#BE123C]' };
    }
    if (val <= 30) return { text: t.statusOptimal, tone: 'text-[#047857]' };
    if (val <= 58) return { text: t.statusModerate, tone: 'text-[#B45309]' };
    if (val <= 78) return { text: t.statusElevated, tone: 'text-[#B45309]' };
    return { text: t.statusCritical, tone: 'text-[#BE123C]' };
  };

  const filterTabs: { key: ShelfFilter; label: string }[] = [
    { key: 'all', label: t.filterAll },
    { key: 'cleanse', label: t.filterCleanse },
    { key: 'hydrate', label: t.filterHydrate },
    { key: 'active', label: t.filterActive },
    { key: 'seal', label: t.filterSeal },
  ];

  const renderSlot = (slotKey: SlotKey, label: string, index: number) => {
    const prodId = slots[slotKey];
    const prod = prodId ? PRODUCT_MAP[prodId] : null;
    const isDropTarget = dragOverSlot === slotKey;
    const isClickArmed = Boolean(selectedProductId);

    return (
      <div
        key={slotKey}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOverSlot(slotKey);
        }}
        onDragLeave={() => setDragOverSlot(null)}
        onDrop={(e) => {
          e.preventDefault();
          const droppedId = e.dataTransfer.getData('text/plain') || draggedProductId;
          setDragOverSlot(null);
          setDraggedProductId(null);
          if (droppedId && PRODUCT_MAP[droppedId]) {
            assignProductToSlot(slotKey, droppedId);
          }
        }}
        onClick={() => {
          if (selectedProductId) {
            assignProductToSlot(slotKey, selectedProductId);
          }
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && selectedProductId) {
            e.preventDefault();
            assignProductToSlot(slotKey, selectedProductId);
          }
        }}
        className={`relative rounded-lg border p-3 transition-colors min-h-[84px] flex flex-col justify-between cursor-pointer ${
          isDropTarget
            ? 'border-[#0F766E] bg-[#0F766E]/8'
            : prod
              ? 'border-[#CBD5D0] bg-white'
              : isClickArmed
                ? 'border-dashed border-[#0F766E]/70 bg-[#0F766E]/5 hover:bg-[#0F766E]/10'
                : 'border-dashed border-[#CFD7D3] bg-[#F4F6F5] hover:border-[#94A39D]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs text-[#52606D]">
          <span className="truncate font-medium">
            <span className="ltr-num text-[#64748B] me-1">{index + 1}.</span>
            {label}
          </span>
          {prod && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                clearSlot(slotKey);
              }}
              aria-label={`${t.removeSlot}: ${prod.name[lang]}`}
              className="p-0.5 text-[#64748B] hover:text-[#BE123C] transition-colors cursor-pointer rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {prod ? (
          <div className="mt-2 flex items-start gap-2.5">
            <div className="text-[#0F766E] mt-0.5 shrink-0">
              <ProductIcon kind={prod.icon} className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#1E293B] leading-snug line-clamp-2">
                {prod.name[lang]}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#52606D]">
                <span className="ltr-num">{prod.phNote}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {prod.isRinseOff ? t.rinseOff : `${t.viscosityLabel} ${prod.viscosity}/5`}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3 text-xs text-[#64748B]">
            {isClickArmed ? (lang === 'fa' ? 'برای قرار دادن کلیک کنید' : 'Click to place here') : t.emptySlot}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Quiet Context */}
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E293B] headline-balance">
          {t.clinicTitle}
        </h1>
        <p className="text-sm sm:text-[15px] text-[#52606D] max-w-3xl leading-relaxed">
          {t.clinicSubtitle}
        </p>
      </div>

      {/* 5-Case Selector Bar */}
      <section aria-label={t.casesLabel} className="space-y-2.5">
        <div className="text-xs font-medium text-[#52606D]">{t.casesLabel}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {PATIENT_CASES.map((c, idx) => {
            const isActive = c.id === activeCase.id;
            const best = progress.caseScores[c.id];
            const isCompleted = progress.completedCases.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleCaseSwitch(c.id)}
                className={`text-start rounded-lg border px-3.5 py-3 transition-colors cursor-pointer flex flex-col gap-1.5 ${
                  isActive
                    ? 'bg-white border-[#0F766E] shadow-xs'
                    : 'bg-[#FBFBFB] border-[#DCE2DF] hover:border-[#9FB1AB]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#52606D]">
                  <span className="ltr-num font-medium">0{idx + 1}</span>
                  {isCompleted && (
                    <span className="inline-flex items-center gap-1 text-[#047857] font-medium">
                      <Award className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="ltr-num">{best}</span>
                    </span>
                  )}
                </div>
                <div className={`text-sm font-semibold leading-snug ${isActive ? 'text-[#0F766E]' : 'text-[#1E293B]'}`}>
                  {c.title[lang]}
                </div>
                <div className="text-xs text-[#52606D] truncate">{c.skinType[lang]}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Patient Profile Strip */}
      <section className="rounded-xl border border-[#DCE2DF] bg-white p-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#52606D]">
              <span className="font-semibold text-[#1E293B]">{activeCase.patientName[lang]}</span>
              <span aria-hidden="true">·</span>
              <span>
                <span className="ltr-num">{activeCase.age}</span> {t.ageUnit}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeCase.skinType[lang]}</span>
              {progress.caseScores[activeCase.id] !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#047857] font-medium">
                    {t.bestScore}: <span className="ltr-num">{progress.caseScores[activeCase.id]}/100</span>
                  </span>
                </>
              )}
            </div>
            <p className="text-sm text-[#1E293B] leading-relaxed">{activeCase.concernSummary[lang]}</p>
            <p className="text-xs text-[#52606D] leading-relaxed">{activeCase.clinicalNotes[lang]}</p>
          </div>
          <div className="shrink-0 lg:max-w-xs text-xs text-[#0F766E] bg-[#F0F7F5] border border-[#CFE2DC] rounded-lg px-3.5 py-2.5 leading-relaxed">
            {activeCase.goalHint[lang]}
          </div>
        </div>
      </section>

      {/* Main Two-Zone Clinical Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Column A: Pharmacy Formulation Shelf */}
        <section className="lg:col-span-5 rounded-xl border border-[#DCE2DF] bg-white p-5 space-y-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1E293B]">{t.shelfTitle}</h2>
              <span className="text-xs text-[#52606D] ltr-num">
                {filteredProducts.length} / {PRODUCTS.length}
              </span>
            </div>
            <p className="text-xs text-[#52606D] leading-relaxed">{t.shelfHint}</p>
          </div>

          {/* Category segmented filter */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFF2F0] rounded-lg">
            {filterTabs.map((ft) => (
              <button
                key={ft.key}
                type="button"
                onClick={() => setFilter(ft.key)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === ft.key
                    ? 'bg-white text-[#1E293B] shadow-xs'
                    : 'text-[#52606D] hover:text-[#1E293B]'
                }`}
              >
                {ft.label}
              </button>
            ))}
          </div>

          {/* Active click-to-assign selection helper */}
          {selectedProduct && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#0F766E]/40 bg-[#F0F7F5] px-3 py-2 text-xs">
              <span className="text-[#1E293B] truncate">
                {t.selectedPrefix} <strong>{selectedProduct.name[lang]}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedProductId(null)}
                className="text-[#0F766E] font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.cancelSelection}
              </button>
            </div>
          )}

          {/* Product grid (12 formulations) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5">
            {filteredProducts.map((prod) => {
              const isSelected = selectedProductId === prod.id;
              return (
                <div
                  key={prod.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', prod.id);
                    setDraggedProductId(prod.id);
                  }}
                  onDragEnd={() => {
                    setDraggedProductId(null);
                    setDragOverSlot(null);
                  }}
                  onClick={() => setSelectedProductId(isSelected ? null : prod.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedProductId(isSelected ? null : prod.id);
                    }
                  }}
                  aria-pressed={isSelected}
                  className={`rounded-lg border p-3.5 text-start transition-colors cursor-grab active:cursor-grabbing flex flex-col gap-2 ${
                    isSelected
                      ? 'border-[#0F766E] bg-[#F0F7F5]'
                      : 'border-[#E2E8E5] bg-[#FCFDFC] hover:border-[#9FB1AB] hover:bg-white'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className={`mt-0.5 shrink-0 ${isSelected ? 'text-[#0F766E]' : 'text-[#4D7C72]'}`}>
                      <ProductIcon kind={prod.icon} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold text-[#1E293B] leading-snug">
                        {prod.name[lang]}
                      </div>
                      <div className="text-[11px] text-[#52606D] mt-0.5">
                        {prod.role[lang]}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#475569] leading-relaxed">
                    {prod.keyActives[lang]}
                  </p>

                  {/* Unboxed quiet metadata separated by middots */}
                  <div className="mt-auto pt-2 border-t border-[#EDF1EF] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#52606D]">
                    <span>{prod.texture[lang]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="ltr-num">{prod.phNote}</span>
                    {!prod.isRinseOff && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="ltr-num">V{prod.viscosity}</span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Column B: Routine Composer, Live Pharmacist Warnings & Physiology Stage */}
        <div className="lg:col-span-7 space-y-6">
          {/* AM / PM Routine Composer */}
          <section className="rounded-xl border border-[#DCE2DF] bg-white p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#1E293B]">{t.routineTitle}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadReference}
                  className="px-3 py-1.5 text-xs font-medium text-[#0F766E] border border-[#CFE2DC] bg-[#F0F7F5] rounded-lg hover:bg-[#E2F0EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.loadReference}
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="px-3 py-1.5 text-xs font-medium text-[#52606D] border border-[#DCE2DF] bg-white rounded-lg hover:text-[#1E293B] hover:border-[#B6C2BE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.clearAll}
                </button>
              </div>
            </div>

            {/* AM Slots */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#334155]">
                <Sun className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
                <span>{t.amHeading}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                {AM_SLOTS.map((s, idx) => renderSlot(s.key, t[s.labelKey], idx))}
              </div>
            </div>

            {/* AM SPF Reapplication Toggle */}
            <div
              className={`rounded-lg border px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                hasAmSpf ? 'border-[#DCE2DF] bg-[#F8FAF9]' : 'border-[#E6EAE8] bg-[#F5F6F5] opacity-75'
              }`}
            >
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[#1E293B]">{t.spfReapplyTitle}</div>
                <div className="text-[11px] text-[#52606D]">
                  {!hasAmSpf ? t.spfReapplyDisabled : spfReapply ? t.spfReapplyOn : t.spfReapplyOff}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={spfReapply && hasAmSpf}
                disabled={!hasAmSpf}
                onClick={() => setSpfReapply((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  spfReapply && hasAmSpf ? 'bg-[#0F766E]' : 'bg-[#CBD5D0]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                    spfReapply && hasAmSpf
                      ? isRtl
                        ? '-translate-x-6'
                        : 'translate-x-6'
                      : isRtl
                        ? '-translate-x-1'
                        : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* PM Slots */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#334155]">
                <Sparkles className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>{t.pmHeading}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                {PM_SLOTS.map((s, idx) => renderSlot(s.key, t[s.labelKey], idx))}
              </div>
            </div>

            {/* Live Pre-Simulation Warnings */}
            <div className="pt-4 border-t border-[#E6ECE9] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-[#1E293B]">{t.warningsTitle}</h3>
                <button
                  type="button"
                  disabled={assignedCount === 0}
                  onClick={handleRunSimulation}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-lg hover:bg-[#115E59] disabled:bg-[#B0C0BB] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {simulation ? t.updateSimBtn : t.simulateBtn}
                </button>
              </div>

              {liveRules.length === 0 ? (
                <p className="text-xs text-[#52606D] leading-relaxed">{t.warningsEmpty}</p>
              ) : (
                <div className="space-y-2">
                  {liveRules.map((rule) => {
                    const st = getSeverityStyle(rule.severity);
                    return (
                      <div
                        key={rule.id}
                        className={`rounded-lg border px-3.5 py-2.5 ${st.bg} ${st.border} space-y-1`}
                      >
                        <div className={`flex flex-wrap items-center gap-2 text-xs font-semibold ${st.text}`}>
                          <SeverityIcon severity={rule.severity} />
                          <span>{t[st.labelKey]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#1E293B]">{rule.title[lang]}</span>
                        </div>
                        <p className="text-xs text-[#334155] leading-relaxed">{rule.explanation[lang]}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Skin Physiology Stage (Metrics + Animated Scrubber + SVG Chart + Score) */}
          <section
            ref={stageRef}
            className="rounded-xl border border-[#DCE2DF] bg-white p-5 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-base font-semibold text-[#1E293B]">{t.physiologyTitle}</h2>
                <div className="text-xs text-[#52606D]">
                  {simulation ? (
                    <>
                      <span>{t.simulatedTag}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>
                        {t.dayLabel} <span className="ltr-num text-[#1E293B] font-semibold">{activeDay}</span> / <span className="ltr-num">7</span>
                      </span>
                    </>
                  ) : (
                    <span>{t.baselineTag}</span>
                  )}
                </div>
              </div>

              {simulation && (
                <div className="text-end">
                  <div className="text-[11px] text-[#52606D]">{t.scoreHeading}</div>
                  <div className="flex items-baseline justify-end gap-1.5">
                    <span className="ltr-num text-3xl font-semibold text-[#0F766E]">{simulation.score}</span>
                    <span className="text-xs text-[#52606D]">{t.outOfHundred}</span>
                  </div>
                </div>
              )}
            </div>

            {/* 5 Physiology Metric Progress Bars */}
            <div className="space-y-3.5">
              {metricRows.map((m) => {
                const val = currentMetrics[m.key];
                const baseVal = activeCase.baseline[m.key];
                const delta = simulation ? val - baseVal : 0;
                const status = getMetricStatus(val, m.higherIsBetter);

                return (
                  <div key={m.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#1E293B]">{m.label}</span>
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-medium ${status.tone}`}>{status.text}</span>
                        {simulation && delta !== 0 && (
                          <span
                            className={`ltr-num text-[11px] ${
                              (m.higherIsBetter ? delta > 0 : delta < 0) ? 'text-[#047857]' : 'text-[#BE123C]'
                            }`}
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                        <span className="ltr-num font-semibold text-[#1E293B] w-7 text-end">{val}</span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EFF2F0] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ease-out ${m.barColor}`}
                        style={{ width: `${val}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {simulation ? (
              <div className="pt-4 border-t border-[#E6ECE9] space-y-5">
                {/* Score Clinical Summary */}
                <div className="rounded-lg border border-[#DCE2DF] bg-[#F8FAF9] px-4 py-3 space-y-1">
                  <div className="text-xs font-semibold text-[#1E293B]">{simulation.gradeLabel[lang]}</div>
                  <p className="text-xs text-[#475569] leading-relaxed">{simulation.summary[lang]}</p>
                </div>

                {/* Animated Day 1-7 Playback Controls & Scrubber */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-[#1E293B]">{t.chartHeading}</h3>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (activeDay >= 7) setActiveDay(1);
                          setIsPlaying((p) => !p);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0F766E] rounded-lg hover:bg-[#115E59] transition-colors cursor-pointer"
                      >
                        {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{isPlaying ? t.pause : t.play}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveDay((d) => Math.max(1, d - 1));
                        }}
                        disabled={activeDay <= 1}
                        aria-label={t.prevDay}
                        className="p-1.5 rounded-lg border border-[#DCE2DF] text-[#334155] hover:bg-[#EFF2F0] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveDay((d) => Math.min(7, d + 1));
                        }}
                        disabled={activeDay >= 7}
                        aria-label={t.nextDay}
                        className="p-1.5 rounded-lg border border-[#DCE2DF] text-[#334155] hover:bg-[#EFF2F0] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveDay(1);
                        }}
                        aria-label={t.resetDay}
                        className="p-1.5 rounded-lg border border-[#DCE2DF] text-[#334155] hover:bg-[#EFF2F0] cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Interactive Day 1-7 Scrubber */}
                  <div className="space-y-1.5">
                    <div dir="ltr" className="flex items-center gap-3">
                      <span className="ltr-num text-xs text-[#52606D] w-6">D1</span>
                      <input
                        type="range"
                        min={1}
                        max={7}
                        step={1}
                        value={activeDay}
                        onChange={(e) => {
                          setIsPlaying(false);
                          setActiveDay(Number(e.target.value));
                        }}
                        aria-label={t.chartHint}
                        className="clinical-scrubber flex-1"
                      />
                      <span className="ltr-num text-xs text-[#52606D] w-6 text-end">D7</span>
                    </div>
                    <p className="text-[11px] text-[#52606D]">{t.chartHint}</p>
                  </div>

                  {/* Interactive 7-Day SVG Line Chart */}
                  <PhysiologyChart
                    days={simulation.days}
                    activeDay={activeDay}
                    onSelectDay={(d) => {
                      setIsPlaying(false);
                      setActiveDay(d);
                    }}
                    lang={lang}
                    dayLabel={t.dayLabel}
                    toggleHint={t.seriesToggleHint}
                  />
                </div>
              </div>
            ) : (
              <div className="pt-4 border-t border-[#E6ECE9] space-y-1">
                <div className="text-xs font-semibold text-[#1E293B]">{t.runPromptTitle}</div>
                <p className="text-xs text-[#52606D] leading-relaxed">{t.runPromptBody}</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
