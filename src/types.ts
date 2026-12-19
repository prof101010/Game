export type Language = 'fa' | 'en';

export type AppMode = 'clinic' | 'inci' | 'builder';

export type ProductCategory = 'cleanse' | 'hydrate' | 'active' | 'seal';

export type ActiveFamily =
  | 'amino'
  | 'oil'
  | 'bha'
  | 'humectant'
  | 'niacinamide'
  | 'vitc'
  | 'soothing'
  | 'retinol'
  | 'aha'
  | 'ceramide'
  | 'gel'
  | 'spf';

export type IconKind =
  | 'foam'
  | 'balm'
  | 'bha'
  | 'toner'
  | 'dropper-niacin'
  | 'dropper-vitc'
  | 'dropper-cica'
  | 'retinol'
  | 'aha'
  | 'cream-jar'
  | 'gel-jar'
  | 'sunscreen';

export interface LocalizedText {
  fa: string;
  en: string;
}

export interface Product {
  id: string;
  name: LocalizedText;
  category: ProductCategory;
  activeFamily: ActiveFamily;
  icon: IconKind;
  role: LocalizedText;
  texture: LocalizedText;
  keyActives: LocalizedText;
  phNote: string;
  /** Layering viscosity tier: 1 (watery) -> 5 (thick occlusive/SPF film). Cleansers are 0. */
  viscosity: number;
  isRinseOff: boolean;
  /** Physiological impact modifiers per daily exposure */
  effects: {
    barrier: number;
    hydration: number;
    irritation: number;
    congestion: number;
    uv: number;
  };
  /** Optional short pharmacist note shown on card hover/detail */
  note: LocalizedText;
}

export type AmSlotKey = 'am_cleanse' | 'am_treat' | 'am_hydrate' | 'am_spf';
export type PmSlotKey = 'pm_precleanse' | 'pm_cleanse' | 'pm_active' | 'pm_seal';
export type SlotKey = AmSlotKey | PmSlotKey;

export type RoutineSlots = Record<SlotKey, string | null>;

export interface PhysiologyMetrics {
  barrierIntegrity: number;
  hydrationIndex: number;
  irritationLoad: number;
  congestionRisk: number;
  uvDamage: number;
}

export interface DaySnapshot extends PhysiologyMetrics {
  day: number;
}

export type RuleSeverity = 'clash' | 'order' | 'warning' | 'synergy';

export interface FormulationRuleResult {
  id: string;
  severity: RuleSeverity;
  title: LocalizedText;
  explanation: LocalizedText;
  scoreDelta: number;
}

export interface SimulationOutcome {
  score: number;
  gradeLabel: LocalizedText;
  summary: LocalizedText;
  days: DaySnapshot[];
  rules: FormulationRuleResult[];
  finalMetrics: PhysiologyMetrics;
}

export type CaseId =
  | 'oily_acne'
  | 'dehydrated_dry'
  | 'sensitive_redness'
  | 'hyperpigmentation'
  | 'over_exfoliation';

export interface PatientCase {
  id: CaseId;
  title: LocalizedText;
  patientName: LocalizedText;
  age: number;
  skinType: LocalizedText;
  concernSummary: LocalizedText;
  clinicalNotes: LocalizedText;
  goalHint: LocalizedText;
  baseline: PhysiologyMetrics;
  referenceRoutine: RoutineSlots;
  referenceSpfReapply: boolean;
  /** Sensitivity multiplier for strong actives (AHA/BHA/Retinol/VitC) */
  sensitivityFactor: number;
  /** Sebum tendency multiplier affecting congestion from heavy occlusives */
  sebumFactor: number;
  /** UV vulnerability multiplier */
  uvFactor: number;
  idealActives: ActiveFamily[];
  avoidActives: ActiveFamily[];
}

export interface InciIngredient {
  name: string;
  roleHint?: LocalizedText;
  isOnePercentLine?: boolean;
  isHero?: boolean;
  isTrigger?: boolean;
}

export interface InciPuzzle {
  caseId: CaseId;
  productTitle: LocalizedText;
  claimNote: LocalizedText;
  ingredients: InciIngredient[];
  heroName: string;
  triggerName: string;
  heroExplanation: LocalizedText;
  triggerExplanation: LocalizedText;
}

export type SkinTypeChoice = 'oily' | 'dry' | 'combination' | 'normal';
export type ConcernChoice = 'acne' | 'dehydration' | 'redness' | 'pigmentation' | 'aging';
export type SensitivityChoice = 'low' | 'moderate' | 'high';
export type TimeBudgetChoice = 'minimal' | 'standard' | 'comprehensive';

export interface RoutineQuestionnaire {
  skinType: SkinTypeChoice;
  concern: ConcernChoice;
  sensitivity: SensitivityChoice;
  timeBudget: TimeBudgetChoice;
}

export interface BlueprintStep {
  order: number;
  slotLabel: LocalizedText;
  category: LocalizedText;
  actives: LocalizedText;
  frequency: LocalizedText;
  tip: LocalizedText;
}

export interface RoutineBlueprint {
  profileHeadline: LocalizedText;
  amSteps: BlueprintStep[];
  pmSteps: BlueprintStep[];
  weeklyPacing: LocalizedText;
  safetyNotes: LocalizedText[];
}

export interface ProgressState {
  caseScores: Partial<Record<CaseId, number>>;
  completedCases: CaseId[];
  solvedInci: CaseId[];
  savedQuestionnaire: RoutineQuestionnaire | null;
}
