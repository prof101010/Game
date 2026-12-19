import { PRODUCT_MAP } from '../data/catalog';
import {
  ActiveFamily,
  AmSlotKey,
  DaySnapshot,
  FormulationRuleResult,
  LocalizedText,
  PatientCase,
  PhysiologyMetrics,
  PmSlotKey,
  Product,
  RoutineSlots,
  SimulationOutcome,
} from '../types';

const AM_ORDER: AmSlotKey[] = ['am_cleanse', 'am_treat', 'am_hydrate', 'am_spf'];
const PM_ORDER: PmSlotKey[] = ['pm_precleanse', 'pm_cleanse', 'pm_active', 'pm_seal'];

function clamp(value: number, min = 0, max = 100): number {
  return Math.round(Math.max(min, Math.min(max, value)));
}

function getProducts(slots: RoutineSlots, keys: (AmSlotKey | PmSlotKey)[]): Array<{ key: AmSlotKey | PmSlotKey; product: Product }> {
  const result: Array<{ key: AmSlotKey | PmSlotKey; product: Product }> = [];
  for (const key of keys) {
    const id = slots[key];
    if (id && PRODUCT_MAP[id]) {
      result.push({ key, product: PRODUCT_MAP[id] });
    }
  }
  return result;
}

export function evaluateFormulationRules(
  patientCase: PatientCase,
  slots: RoutineSlots,
  spfReapply: boolean,
): FormulationRuleResult[] {
  const rules: FormulationRuleResult[] = [];

  const amItems = getProducts(slots, AM_ORDER);
  const pmItems = getProducts(slots, PM_ORDER);
  const allItems = [...amItems, ...pmItems];

  if (allItems.length === 0) {
    return rules;
  }

  const amFamilies = new Set<ActiveFamily>(amItems.map((i) => i.product.activeFamily));
  const pmFamilies = new Set<ActiveFamily>(pmItems.map((i) => i.product.activeFamily));
  const allFamilies = new Set<ActiveFamily>(allItems.map((i) => i.product.activeFamily));

  // 1. Clash: Retinol + AHA/BHA in same PM routine
  const pmHasRetinol = pmFamilies.has('retinol');
  const pmHasAcid = pmFamilies.has('aha') || pmFamilies.has('bha');
  if (pmHasRetinol && pmHasAcid) {
    rules.push({
      id: 'clash_retinol_acid',
      severity: 'clash',
      title: {
        fa: 'تداخل شدید: رتینول + اسید لایه‌بردار در شب',
        en: 'Major clash: Retinol + AHA/BHA in same PM routine',
      },
      explanation: {
        fa: 'مصرف همزمان رتینول و AHA/BHA در یک شب pH پوست را به‌هم می‌زند و ریسک سوزش، پوسته‌پوسته شدن و تخریب سد دفاعی را به‌شدت بالا می‌برد.',
        en: 'Layering retinol with AHA/BHA in one evening compounds irritation, disrupts barrier lipids, and spikes erythema.',
      },
      scoreDelta: -26,
    });
  }

  // 2. Clash: Retinol or AHA used in AM
  const amStrongExfoliants = amItems.filter(
    (i) => i.product.activeFamily === 'retinol' || i.product.activeFamily === 'aha',
  );
  if (amStrongExfoliants.length > 0) {
    rules.push({
      id: 'clash_am_retinoid_aha',
      severity: 'clash',
      title: {
        fa: 'استفاده نامناسب در صبح: رتینول یا AHA',
        en: 'Misplaced AM active: Retinol or AHA',
      },
      explanation: {
        fa: 'رتینول و گلیکولیک اسید (AHA 7%) حساسیت به نور را افزایش می‌دهند و باید به روتین شب منتقل شوند.',
        en: 'Retinol and glycolic acid increase UV vulnerability and are best reserved for evening slots.',
      },
      scoreDelta: -16,
    });
  }

  // 3. Layering Order Errors (AM & PM leave-on slots)
  const checkOrder = (items: Array<{ key: AmSlotKey | PmSlotKey; product: Product }>, period: 'AM' | 'PM') => {
    const leaveOns = items.filter((i) => !i.product.isRinseOff);
    for (let i = 0; i < leaveOns.length - 1; i++) {
      const current = leaveOns[i].product;
      const next = leaveOns[i + 1].product;

      // SPF placed before another leave-on product
      if (current.activeFamily === 'spf' && next.activeFamily !== 'spf') {
        rules.push({
          id: `order_spf_early_${period}`,
          severity: 'order',
          title: {
            fa: `خطای ترتیب در ${period === 'AM' ? 'صبح' : 'شب'}: ضدآفتاب قبل از محصول درمانی`,
            en: `Layering error (${period}): SPF before leave-on step`,
          },
          explanation: {
            fa: 'ضدآفتاب همیشه باید آخرین مرحله روتین صبح باشد تا لایه محافظ پیوسته روی پوست تشکیل دهد.',
            en: 'Broad-spectrum SPF must be the final AM layer so its protective UV film remains undisturbed.',
          },
          scoreDelta: -14,
        });
        break;
      }

      // Thick occlusive (viscosity >= 4) placed before watery active/serum (viscosity <= 2)
      if (current.viscosity >= 4 && next.viscosity <= 2) {
        rules.push({
          id: `order_thick_before_thin_${period}`,
          severity: 'order',
          title: {
            fa: `خطای ترتیب لایه‌بندی در ${period === 'AM' ? 'صبح' : 'شب'}`,
            en: `Layering order error (${period})`,
          },
          explanation: {
            fa: `قرار دادن «${current.name.fa}» غلیظ قبل از «${next.name.fa}» رقیق، سد نفوذ سرم آبی می‌شود. همیشه از رقیق‌ترین به غلیظ‌ترین بچینید.`,
            en: `Placing thick ${current.name.en} before watery ${next.name.en} blocks active absorption. Layer thinnest to thickest.`,
          },
          scoreDelta: -12,
        });
        break;
      }
    }
  };

  checkOrder(amItems, 'AM');
  checkOrder(pmItems, 'PM');

  // 4. Oil/Balm pre-cleanser misplaced as leave-on barrier step or after water cleanser
  if (slots.pm_cleanse === 'oil_balm_precleanser' && slots.pm_precleanse && slots.pm_precleanse !== 'oil_balm_precleanser') {
    rules.push({
      id: 'order_double_cleanse_reversed',
      severity: 'order',
      title: {
        fa: 'ترتیب معکوس دابل کلینز در شب',
        en: 'Reversed PM double cleanse',
      },
      explanation: {
        fa: 'بالم روغنی باید قبل از شوینده آبی باشد تا ضدآفتاب و سبوم را حل کرده و سپس با شوینده اصلی شسته شود.',
        en: 'Oil/balm cleanser should come before the water-based cleanser so residue rinses cleanly.',
      },
      scoreDelta: -6,
    });
  }

  // 5. Missing AM SPF
  if (!amFamilies.has('spf')) {
    rules.push({
      id: 'warning_missing_spf',
      severity: 'warning',
      title: {
        fa: 'فقدان ضدآفتاب در روتین صبح',
        en: 'Missing AM SPF 50+',
      },
      explanation: {
        fa: 'بدون ضدآفتاب طیف گسترده در صبح، تجمع آسیب UV بالا می‌رود و اثربخشی ترمیم سد دفاعی و ضدلک به‌شدت کاهش می‌یابد.',
        en: 'Without AM broad-spectrum SPF, UV damage compounds rapidly and undermines barrier recovery and pigment control.',
      },
      scoreDelta: -24,
    });
  } else if (!spfReapply) {
    const uvPenalty = patientCase.id === 'hyperpigmentation' ? -10 : -5;
    rules.push({
      id: 'warning_no_spf_reapply',
      severity: 'warning',
      title: {
        fa: 'تجدید نکردن ضدآفتاب در طول روز',
        en: 'AM SPF reapplication turned off',
      },
      explanation: {
        fa: 'یک لایه صبحگاهی در برابر تعریق و نور پیوسته کافی نیست؛ تجدید هر ۲ تا ۳ ساعت به‌ویژه برای کنترل لک ضروری است.',
        en: 'A single morning coat degrades under daylight and oil; reapplying every 2–3 hours stabilizes UV protection.',
      },
      scoreDelta: uvPenalty,
    });
  }

  // 6. Over-exfoliation / Case-specific avoidActives check
  const avoidedUsed = allItems.filter((i) => patientCase.avoidActives.includes(i.product.activeFamily));
  const uniqueAvoided = Array.from(new Set(avoidedUsed.map((i) => i.product.id))).map((id) => PRODUCT_MAP[id]);
  for (const prod of uniqueAvoided) {
    const isCriticalRecovery =
      patientCase.id === 'over_exfoliation' &&
      ['aha', 'bha', 'retinol', 'vitc'].includes(prod.activeFamily);
    rules.push({
      id: `case_avoid_${prod.id}`,
      severity: isCriticalRecovery ? 'clash' : 'warning',
      title: {
        fa: `ناسازگاری با پرونده بیمار: ${prod.name.fa}`,
        en: `Case mismatch: ${prod.name.en}`,
      },
      explanation: {
        fa:
          patientCase.id === 'oily_acne' && prod.activeFamily === 'ceramide'
            ? 'بافت غلیظ کرم سرامیدی روی پوست بسیار چرب ممکن است منافذ را سنگین کند؛ ژل‌کرم سبک گزینه بهتری است.'
            : patientCase.id === 'over_exfoliation'
              ? 'در دوره ترمیم پس از لایه‌برداری بیش از حد، تمام اسیدها، رتینول و ویتامین C اسیدی باید حداقل ۷ روز متوقف شوند.'
              : 'این ترکیب برای شرایط حساس یا خشک این بیمار پتانسیل تحریک و تضعیف سد دفاعی دارد.',
        en:
          patientCase.id === 'oily_acne' && prod.activeFamily === 'ceramide'
            ? 'Rich ceramide cream can feel occlusive on very oily skin; a breathable gel-cream fits better.'
            : patientCase.id === 'over_exfoliation'
              ? 'During post-over-exfoliation recovery, pause acids, retinol, and low-pH Vitamin C for at least 7 days.'
              : 'This formulation carries unnecessary irritation or dryness risk for this patient profile.',
      },
      scoreDelta: isCriticalRecovery ? -20 : -10,
    });
  }

  // 7. Missing moisturizer / barrier seal on dry, sensitive, or recovery cases
  const hasAnyMoisturizer = allFamilies.has('ceramide') || allFamilies.has('gel');
  if (!hasAnyMoisturizer && ['dehydrated_dry', 'sensitive_redness', 'over_exfoliation'].includes(patientCase.id)) {
    rules.push({
      id: 'warning_no_moisturizer',
      severity: 'warning',
      title: {
        fa: 'فقدان لایه مرطوب‌کننده قفل‌کننده رطوبت',
        en: 'Missing moisturizer / barrier seal',
      },
      explanation: {
        fa: 'بدون کرم سرامیدی یا مرطوب‌کننده، رطوبت آبرسان‌ها تبخیر شده و سد دفاعی ترمیم نمی‌شود.',
        en: 'Humectants need a lipid or gel-cream seal to prevent transepidermal water loss (TEWL).',
      },
      scoreDelta: -14,
    });
  }

  // 8. Sandwich / Buffer Synergy: Ceramide Cream + Retinol in PM
  if (pmFamilies.has('retinol') && pmFamilies.has('ceramide')) {
    rules.push({
      id: 'synergy_retinol_buffer',
      severity: 'synergy',
      title: {
        fa: 'پاداش بافر (ساندویچ): کرم سرامیدی + رتینول',
        en: 'Buffer bonus: Ceramide Cream + Retinol',
      },
      explanation: {
        fa: 'همراهی لیپیدهای سرامیدی با رتینول در شب، سرعت نفوذ را متعادل و اوج التهاب و خشکی را کاهش می‌دهد.',
        en: 'Pairing ceramide lipids with PM retinol cushions irritation while maintaining cell-turnover benefits.',
      },
      scoreDelta: 10,
    });
  }

  // 9. Synergy: Vitamin C + SPF 50+ in AM
  if (amFamilies.has('vitc') && amFamilies.has('spf')) {
    rules.push({
      id: 'synergy_vitc_spf',
      severity: 'synergy',
      title: {
        fa: 'هم‌افزایی آنتی‌اکسیدانی: ویتامین C + SPF 50+ در صبح',
        en: 'Photoprotection synergy: Vitamin C + SPF 50+ (AM)',
      },
      explanation: {
        fa: 'ویتامین C رادیکال‌های آزاد عبوری از فیلتر ضدآفتاب را خنثی کرده و محافظت در برابر لک و پیری نوری را تقویت می‌کند.',
        en: 'Vitamin C neutralizes free radicals bypassing UV filters and reinforces anti-pigment defense.',
      },
      scoreDelta: 9,
    });
  }

  // 10. Synergy: Niacinamide + Barrier support
  if (allFamilies.has('niacinamide') && (allFamilies.has('ceramide') || allFamilies.has('gel') || allFamilies.has('soothing'))) {
    rules.push({
      id: 'synergy_niacinamide_barrier',
      severity: 'synergy',
      title: {
        fa: 'هم‌افزایی سد دفاعی: نیاسینامید + حمایت مرطوب‌کننده',
        en: 'Barrier synergy: Niacinamide + lipid/hydration support',
      },
      explanation: {
        fa: 'نیاسینامید ساخت سرامیدهای درون‌زا را تحریک می‌کند و در کنار مرطوب‌کننده باعث پایداری سریع‌تر سد پوست می‌شود.',
        en: 'Niacinamide stimulates endogenous ceramide production and pairs cleanly with barrier moisturizers.',
      },
      scoreDelta: 7,
    });
  }

  // 11. Double-cleanse synergy (Oil/Balm in precleanse + gentle or BHA in cleanse)
  if (
    slots.pm_precleanse === 'oil_balm_precleanser' &&
    (slots.pm_cleanse === 'gentle_amino_cleanser' || slots.pm_cleanse === 'bha_cleanser')
  ) {
    rules.push({
      id: 'synergy_double_cleanse',
      severity: 'synergy',
      title: {
        fa: 'پاک‌سازی دومرحله‌ای اصولی در شب',
        en: 'Balanced PM double cleanse',
      },
      explanation: {
        fa: 'حلال روغنی ضدآفتاب را کامل پاک می‌کند و شوینده آبی بعدی بدون سایش اضافه پوست را آماده اکتیوها می‌سازد.',
        en: 'Oil pre-cleanse lifts SPF filters cleanly before the water-based second cleanse.',
      },
      scoreDelta: 5,
    });
  }

  return rules;
}

export function runSevenDaySimulation(
  patientCase: PatientCase,
  slots: RoutineSlots,
  spfReapply: boolean,
): SimulationOutcome {
  const rules = evaluateFormulationRules(patientCase, slots, spfReapply);
  const amItems = getProducts(slots, AM_ORDER);
  const pmItems = getProducts(slots, PM_ORDER);
  const allItems = [...amItems, ...pmItems];

  const amFamilies = new Set<ActiveFamily>(amItems.map((i) => i.product.activeFamily));
  const pmFamilies = new Set<ActiveFamily>(pmItems.map((i) => i.product.activeFamily));
  const allFamilies = new Set<ActiveFamily>(allItems.map((i) => i.product.activeFamily));

  const hasClashRetinolAcid = rules.some((r) => r.id === 'clash_retinol_acid');
  const hasOrderError = rules.some((r) => r.severity === 'order');
  const hasAmSpf = amFamilies.has('spf');
  const hasRetinolBuffer = pmFamilies.has('retinol') && pmFamilies.has('ceramide');
  const hasVitcSpf = amFamilies.has('vitc') && hasAmSpf;

  // Compute daily net deltas across unique routine products (diminishing return for repeats)
  const uniqueIds = Array.from(new Set(allItems.map((i) => i.product.id)));
  let barrierDelta = 0;
  let hydrationDelta = 0;
  let irritationDelta = 0;
  let congestionDelta = 0;
  let uvDelta = 0;

  for (const id of uniqueIds) {
    const prod = PRODUCT_MAP[id];
    const uses = allItems.filter((i) => i.product.id === id).length;
    const freqScale = uses > 1 ? 1.35 : 1.0;

    let effBarrier = prod.effects.barrier * freqScale;
    let effHydration = prod.effects.hydration * freqScale;
    let effIrritation = prod.effects.irritation * freqScale;
    let effCongestion = prod.effects.congestion * freqScale;
    let effUv = prod.effects.uv;

    // Patient multipliers
    if (effIrritation > 0) effIrritation *= patientCase.sensitivityFactor;
    if (effBarrier < 0) effBarrier *= patientCase.sensitivityFactor;
    if (effCongestion > 0) effCongestion *= patientCase.sebumFactor;

    // Retinol buffer reduces irritation & barrier drop
    if (prod.activeFamily === 'retinol' && hasRetinolBuffer) {
      effIrritation *= 0.45;
      effBarrier *= 0.4;
    }

    // Thick product before watery active reduces serum hydration/benefit
    if (hasOrderError && !prod.isRinseOff && prod.viscosity <= 2) {
      effHydration *= 0.5;
      effBarrier *= 0.6;
    }

    // AM SPF placed improperly loses efficiency
    if (prod.activeFamily === 'spf' && rules.some((r) => r.id.startsWith('order_spf_early'))) {
      effUv *= 0.45;
    }

    barrierDelta += effBarrier;
    hydrationDelta += effHydration;
    irritationDelta += effIrritation;
    congestionDelta += effCongestion;
    uvDelta += effUv;
  }

  // Synergies & clash physiological spikes
  if (hasClashRetinolAcid) {
    irritationDelta += 22;
    barrierDelta -= 14;
    hydrationDelta -= 8;
  }

  if (hasVitcSpf) {
    uvDelta -= 8;
  }

  // Natural daily environmental UV load
  const ambientUvLoad = 12 * patientCase.uvFactor;
  if (!hasAmSpf) {
    uvDelta += ambientUvLoad * 1.4;
  } else if (!spfReapply) {
    uvDelta += ambientUvLoad * 0.65;
  } else {
    uvDelta += ambientUvLoad * 0.15;
  }

  // If no moisturizer at all, passive TEWL slowly drops hydration
  if (!allFamilies.has('ceramide') && !allFamilies.has('gel')) {
    hydrationDelta -= 6;
    barrierDelta -= 3;
  }

  // Simulate Day 1 -> Day 7 smoothly with realistic saturation curve
  const days: DaySnapshot[] = [];
  let curBarrier = patientCase.baseline.barrierIntegrity;
  let curHydration = patientCase.baseline.hydrationIndex;
  let curIrritation = patientCase.baseline.irritationLoad;
  let curCongestion = patientCase.baseline.congestionRisk;
  let curUv = patientCase.baseline.uvDamage;

  days.push({
    day: 1,
    barrierIntegrity: clamp(curBarrier),
    hydrationIndex: clamp(curHydration),
    irritationLoad: clamp(curIrritation),
    congestionRisk: clamp(curCongestion),
    uvDamage: clamp(curUv),
  });

  for (let d = 2; d <= 7; d++) {
    // Slightly faster initial response tapering gently toward Day 7
    const stepWeight = 0.24 + (7 - d) * 0.025;
    curBarrier = curBarrier + barrierDelta * stepWeight;
    curHydration = curHydration + hydrationDelta * stepWeight;
    curIrritation = curIrritation + irritationDelta * stepWeight;
    curCongestion = curCongestion + congestionDelta * stepWeight;
    curUv = curUv + uvDelta * (hasAmSpf ? 0.2 : 0.32);

    // If barrier drops sharply (<35), secondary irritation creeps up
    if (curBarrier < 35) {
      curIrritation += 2.5;
    }

    days.push({
      day: d,
      barrierIntegrity: clamp(curBarrier),
      hydrationIndex: clamp(curHydration),
      irritationLoad: clamp(curIrritation),
      congestionRisk: clamp(curCongestion),
      uvDamage: clamp(curUv),
    });
  }

  const finalMetrics = days[days.length - 1];

  // Deterministic Clinical Accuracy Score (0–100)
  let score = 68;

  // Ideal actives alignment
  const matchedIdeals = patientCase.idealActives.filter((fam) => allFamilies.has(fam)).length;
  score += Math.round((matchedIdeals / Math.max(1, patientCase.idealActives.length)) * 22);

  // Rule deltas (capped cleanly)
  for (const rule of rules) {
    score += rule.scoreDelta;
  }

  // Reward net physiological improvement over baseline
  const barrierGain = finalMetrics.barrierIntegrity - patientCase.baseline.barrierIntegrity;
  const hydrationGain = finalMetrics.hydrationIndex - patientCase.baseline.hydrationIndex;
  const irritationDrop = patientCase.baseline.irritationLoad - finalMetrics.irritationLoad;
  const congestionDrop = patientCase.baseline.congestionRisk - finalMetrics.congestionRisk;
  const uvDrop = patientCase.baseline.uvDamage - finalMetrics.uvDamage;

  score += Math.round(
    (barrierGain * 0.14 +
      hydrationGain * 0.1 +
      irritationDrop * 0.16 +
      congestionDrop * 0.12 +
      uvDrop * 0.12),
  );

  // Gentle cleanser check bonus
  if (amFamilies.has('amino') || pmFamilies.has('amino')) {
    score += 4;
  }

  score = clamp(score, 0, 100);

  let gradeLabel: LocalizedText;
  let summary: LocalizedText;

  if (score >= 88) {
    gradeLabel = { fa: 'طراحی بالینی عالی', en: 'Optimal clinical design' };
    summary = {
      fa: 'ترکیب انتخابی شما هم‌افزایی علمی دارد، ترتیب لایه‌بندی دقیق است و طی ۷ روز سد دفاعی و شاخص‌های کلیدی بیمار به‌طور محسوسی بهبود می‌یابد.',
      en: 'Your routine demonstrates sound active synergy, accurate viscosity ordering, and meaningful 7-day physiological recovery.',
    };
  } else if (score >= 70) {
    gradeLabel = { fa: 'مناسب با جای بهبود', en: 'Solid with refinements' };
    summary = {
      fa: 'پایه روتین قابل قبول است؛ برای رسیدن به امتیاز بالاتر، هشدارهای باقی‌مانده (مانند تجدید ضدآفتاب یا تطابق بهتر بافت با نوع پوست) را اصلاح کنید.',
      en: 'A workable core routine. Resolve the remaining pharmacist notes—such as SPF reapplication or texture match—to reach optimal accuracy.',
    };
  } else if (score >= 48) {
    gradeLabel = { fa: 'نیازمند بازنگری', en: 'Needs revision' };
    summary = {
      fa: 'برخی تداخل‌ها، خطاهای لایه‌بندی یا کمبود محافظت UV باعث افت شاخص‌های ۷ روزه شده است. هشدارهای قرمز و نارنجی را برطرف کنید.',
      en: 'Clashes, layering mistakes, or missing UV protection are dragging down the 7-day trajectory. Review the flagged warnings.',
    };
  } else {
    gradeLabel = { fa: 'ریسک بالای تحریک / آسیب', en: 'High irritation / UV risk' };
    summary = {
      fa: 'این چیدمان فشار شدیدی بر سد دفاعی بیمار وارد می‌کند. اکتیوهای متداخل را جدا کرده، لایه‌بندی را اصلاح و ضدآفتاب صبح را اضافه کنید.',
      en: 'This regimen heavily taxes the barrier. Separate conflicting actives, reorder thick-to-thin errors, and restore AM photoprotection.',
    };
  }

  return {
    score,
    gradeLabel,
    summary,
    days,
    rules,
    finalMetrics,
  };
}
