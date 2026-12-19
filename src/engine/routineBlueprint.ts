import {
  BlueprintStep,
  Language,
  LocalizedText,
  RoutineBlueprint,
  RoutineQuestionnaire,
} from '../types';

const SKIN_LABELS: Record<RoutineQuestionnaire['skinType'], LocalizedText> = {
  oily: { fa: 'چرب', en: 'Oily' },
  dry: { fa: 'خشک', en: 'Dry' },
  combination: { fa: 'مختلط', en: 'Combination' },
  normal: { fa: 'نرمال', en: 'Normal' },
};

const CONCERN_LABELS: Record<RoutineQuestionnaire['concern'], LocalizedText> = {
  acne: { fa: 'کنترل آکنه و منافذ', en: 'Acne & congestion' },
  dehydration: { fa: 'آبرسانی و ترمیم کم‌آبی', en: 'Dehydration repair' },
  redness: { fa: 'کاهش قرمزی و حساسیت', en: 'Redness & calming' },
  pigmentation: { fa: 'لک و آسیب نوری', en: 'Hyperpigmentation & UV' },
  aging: { fa: 'بافت و پیشگیری از چروک', en: 'Texture & early lines' },
};

export function generateRoutineBlueprint(q: RoutineQuestionnaire): RoutineBlueprint {
  const isOily = q.skinType === 'oily' || q.skinType === 'combination';
  const isHighSens = q.sensitivity === 'high' || q.concern === 'redness';
  const isMinimal = q.timeBudget === 'minimal';
  const isComprehensive = q.timeBudget === 'comprehensive';

  const profileHeadline: LocalizedText = {
    fa: `پروفایل ${SKIN_LABELS[q.skinType].fa} · اولویت: ${CONCERN_LABELS[q.concern].fa}`,
    en: `${SKIN_LABELS[q.skinType].en} profile · Focus: ${CONCERN_LABELS[q.concern].en}`,
  };

  // AM Steps
  const amSteps: BlueprintStep[] = [
    {
      order: 1,
      slotLabel: { fa: 'شست‌وشو', en: 'Cleanse' },
      category:
        q.skinType === 'dry' || isHighSens
          ? { fa: 'شوینده ملایم آمینواسیدی (یا آب ولرم)', en: 'Gentle amino cleanser (or lukewarm water)' }
          : { fa: 'شوینده ژل-فوم ملایم با pH فیزیولوژیک', en: 'Low-pH gentle gel-foam cleanser' },
      actives: { fa: 'گلیسرین، سورفکتانت‌های غیرسولفاته', en: 'Glycerin, sulfate-free surfactants' },
      frequency: { fa: 'هر روز صبح', en: 'Daily AM' },
      tip: { fa: 'از آب داغ پرهیز کنید؛ با حوله نرم ضربه‌ای خشک نمایید.', en: 'Use lukewarm water and pat dry gently.' },
    },
  ];

  if (!isMinimal) {
    const amTreatActive: LocalizedText =
      q.concern === 'pigmentation' && !isHighSens
        ? { fa: 'سرم ویتامین C پایدار (10–15٪) با فرولیک اسید', en: 'Stabilized Vitamin C (10–15%) + Ferulic Acid' }
        : q.concern === 'redness' || isHighSens
          ? { fa: 'سرم سنتلا و پانتنول 5٪', en: 'Centella / Panthenol 5% soothing serum' }
          : q.concern === 'acne'
            ? { fa: 'سرم نیاسینامید 5٪ + زینک PCA', en: 'Niacinamide 5% + Zinc PCA serum' }
            : { fa: 'تونر/سرم گلیسرین و هیالورونیک اسید', en: 'Glycerin & multi-weight HA serum' };

    amSteps.push({
      order: amSteps.length + 1,
      slotLabel: { fa: 'درمان / آنتی‌اکسیدان', en: 'Treat' },
      category: { fa: 'سرم آبی سبک', en: 'Lightweight water-based serum' },
      actives: amTreatActive,
      frequency: { fa: 'هر روز صبح', en: 'Daily AM' },
      tip: {
        fa: 'روی پوست کمی نم‌دار (جز ویتامین C خالص که روی پوست خشک بهتر است).',
        en: 'Apply to slightly damp skin (pure ascorbic acid works best on dry skin).',
      },
    });
  }

  if (isComprehensive || q.skinType === 'dry' || q.concern === 'dehydration') {
    amSteps.push({
      order: amSteps.length + 1,
      slotLabel: { fa: 'مرطوب‌کننده', en: 'Moisturize' },
      category: isOily
        ? { fa: 'ژل‌کرم سبک غیرکومدون‌زا', en: 'Breathable gel-cream' }
        : { fa: 'کرم سد دفاعی سرامیدی', en: 'Ceramide barrier cream' },
      actives: isOily
        ? { fa: 'بتاگلوکان، پانتنول', en: 'Beta-glucan, Panthenol' }
        : { fa: 'سرامید 1/3/6، کلسترول، اسید چرب', en: 'Ceramides, cholesterol, fatty acids' },
      frequency: { fa: 'هر روز صبح', en: 'Daily AM' },
      tip: { fa: 'پس از جذب کامل سرم زده شود.', en: 'Wait 30–60 seconds after serum before sealing.' },
    });
  }

  amSteps.push({
    order: amSteps.length + 1,
    slotLabel: { fa: 'محافظت UV', en: 'SPF' },
    category: { fa: 'ضدآفتاب طیف گسترده SPF 50+', en: 'Broad-Spectrum SPF 50+' },
    actives: { fa: 'فیلترهای UVA/UVB پایدار (مقدار دو بند انگشت)', en: 'Modern UVA/UVB filters (two-finger amount)' },
    frequency: { fa: 'هر روز + تجدید هر ۲ تا ۳ ساعت', en: 'Daily + reapply every 2–3 hours' },
    tip: { fa: 'آخرین مرحله روتین صبح؛ مهم‌ترین عامل پیشگیری از لک و پیری نوری.', en: 'Always the final AM step; essential for pigment and barrier health.' },
  });

  // PM Steps
  const pmSteps: BlueprintStep[] = [];

  if (isComprehensive || q.skinType === 'oily') {
    pmSteps.push({
      order: pmSteps.length + 1,
      slotLabel: { fa: 'پیش‌شوینده', en: 'Pre-Cleanse' },
      category: { fa: 'بالم یا روغن پاک‌کننده امولسیون‌شونده', en: 'Emulsifying oil/balm cleanser' },
      actives: { fa: 'اسکوالان، استرهای سبک گیاهی', en: 'Squalane, lightweight esters' },
      frequency: { fa: 'شب‌های دارای ضدآفتاب مقاوم', en: 'Evenings after heavy SPF' },
      tip: { fa: 'روی پوست خشک ماساژ دهید، با کمی آب امولسیون کرده و بشویید.', en: 'Massage on dry skin, emulsify with water, rinse thoroughly.' },
    });
  }

  pmSteps.push({
    order: pmSteps.length + 1,
    slotLabel: { fa: 'شوینده اصلی', en: 'Cleanse' },
    category:
      q.concern === 'acne' && !isHighSens
        ? { fa: 'شوینده BHA 1.5٪ (۳ شب) / آمینواسیدی (سایر شب‌ها)', en: 'BHA 1.5% cleanser (3 nights) / Amino (other nights)' }
        : { fa: 'شوینده ملایم آمینواسیدی با pH حدود 5.5', en: 'Gentle pH ~5.5 amino cleanser' },
    actives:
      q.concern === 'acne' && !isHighSens
        ? { fa: 'سالیسیلیک اسید، آلانتوئین', en: 'Salicylic acid, allantoin' }
        : { fa: 'آمینو سورفکتانت، گلیسرین', en: 'Amino surfactants, glycerin' },
    frequency: { fa: 'هر شب', en: 'Daily PM' },
    tip: { fa: 'زمان تماس ملایم ۳۰ تا ۴۵ ثانیه کافی است.', en: 'A gentle 30–45 second lather is sufficient.' },
  });

  if (!isMinimal || q.concern === 'aging' || q.concern === 'acne' || q.concern === 'pigmentation') {
    const pmActive: BlueprintStep =
      isHighSens || q.concern === 'dehydration'
        ? {
            order: pmSteps.length + 1,
            slotLabel: { fa: 'سرم ترمیمی', en: 'Repair Serum' },
            category: { fa: 'سرم تسکین‌دهنده و آبرسان', en: 'Soothing & humectant serum' },
            actives: { fa: 'پانتنول 5٪، سنتلا، گلیسرین', en: 'Panthenol 5%, Centella, Glycerin' },
            frequency: { fa: 'هر شب', en: 'Daily PM' },
            tip: { fa: 'بدون هیچ اسید یا رتینوئید تا زمانی که قرمزی و کشیدگی کامل برطرف شود.', en: 'Skip strong acids and retinoids until redness fully settles.' },
          }
        : q.concern === 'aging' || q.concern === 'pigmentation'
          ? {
              order: pmSteps.length + 1,
              slotLabel: { fa: 'اکتیو شب', en: 'PM Active' },
              category: { fa: 'رتینول کپسوله 0.2–0.3٪ (بافرشده)', en: 'Encapsulated Retinol 0.2–0.3% (buffered)' },
              actives: { fa: 'رتینول پایدار + بیزابولول', en: 'Encapsulated retinol + bisabolol' },
              frequency: { fa: '۲ تا ۳ شب در هفته (افزایش تدریجی)', en: '2–3 nights per week, titrate slowly' },
              tip: { fa: 'در شب‌های غیررتینولی از سرم نیاسینامید یا سنتلا استفاده کنید.', en: 'Alternate with calming niacinamide or centella nights.' },
            }
          : {
              order: pmSteps.length + 1,
              slotLabel: { fa: 'درمان شب', en: 'PM Treatment' },
              category: { fa: 'سرم نیاسینامید 5٪', en: 'Niacinamide 5% serum' },
              actives: { fa: 'نیاسینامید، زینک PCA، پانتنول', en: 'Niacinamide, Zinc PCA, Panthenol' },
              frequency: { fa: 'هر شب', en: 'Daily PM' },
              tip: { fa: 'با اکثر اکتیوها سازگار بوده و چربی پوست را متعادل می‌کند.', en: 'Compatible with most actives and supports barrier lipids.' },
            };
    pmSteps.push(pmActive);
  }

  pmSteps.push({
    order: pmSteps.length + 1,
    slotLabel: { fa: 'قفل سد دفاعی', en: 'Barrier Seal' },
    category: isOily && !isHighSens
      ? { fa: 'ژل‌کرم مرطوب‌کننده سبک', en: 'Lightweight gel-cream' }
      : { fa: 'کرم ترمیم‌کننده سرامیدی', en: 'Ceramide barrier cream' },
    actives: isOily && !isHighSens
      ? { fa: 'بتاگلوکان، پانتنول، دایمتیکون سبک', en: 'Beta-glucan, panthenol, light dimethicone' }
      : { fa: 'سرامید 1/3/6، کلسترول، اسیدهای چرب', en: 'Ceramides 1/3/6, cholesterol, fatty acids' },
    frequency: { fa: 'هر شب', en: 'Daily PM' },
    tip: { fa: 'اگر از رتینول استفاده می‌کنید، لایه نازک قبل و بعد (روش ساندویچ) تحریک را کم می‌کند.', en: 'Sandwiching retinol with moisturizer softens irritation.' },
  });

  const weeklyPacing: LocalizedText = isHighSens
    ? {
        fa: 'هفته اول و دوم کاملاً بدون لایه‌بردار شیمیایی و رتینول؛ تمرکز روی بازسازی سد دفاعی و ضدآفتاب.',
        en: 'Weeks 1–2: zero exfoliating acids or retinoids; focus exclusively on barrier calm and daily SPF.',
      }
    : q.concern === 'aging' || q.concern === 'pigmentation'
      ? {
          fa: 'دوشنبه/پنجشنبه: رتینول شب بافرشده · سه‌شنبه/جمعه/یکشنبه: ترمیم و آبرسانی · هیچ‌گاه رتینول را با AHA/BHA در یک شب نگذارید.',
          en: '2–3 nights/wk: buffered retinol · remaining nights: hydration & barrier recovery · never stack retinol with AHA/BHA.',
        }
      : q.concern === 'acne'
        ? {
            fa: '۳ شب در هفته: شوینده BHA ملایم · سایر شب‌ها: شوینده آمینواسیدی + نیاسینامید. در صورت پوسته‌پوسته شدن یک شب استراحت بدهید.',
            en: '3 nights/wk: gentle BHA cleanse · remaining nights: amino cleanse + niacinamide. Pause BHA if tightness appears.',
          }
        : {
            fa: 'روتین پایه روزانه پایدار؛ تنها در صورت نیاز یک شب در هفته از لایه‌بردار ملایم استفاده کرده و بقیه شب‌ها را به آبرسانی اختصاص دهید.',
            en: 'Keep the base routine consistent daily; add optional mild exfoliation only once a week if the barrier feels calm.',
          };

  const safetyNotes: LocalizedText[] = [
    {
      fa: 'هر محصول جدید را به فاصله ۱۰ تا ۱۴ روز وارد روتین کنید و پیش از مصرف کامل تست پچ (پشت گوش یا بازو) انجام دهید.',
      en: 'Introduce one new product every 10–14 days and patch-test before full facial use.',
    },
    {
      fa: 'در صورت سوزش طولانی، قرمزی تشدیدشونده یا خشکی شدید، تمام اکتیوها را متوقف کرده و فقط به شوینده ملایم، سرامید و ضدآفتاب برگردید.',
      en: 'If persistent stinging or flaking occurs, pause actives and revert to gentle cleanser, ceramide cream, and SPF.',
    },
    {
      fa: 'این راهنما جنبه آموزشی دارد و در موارد آکنه کیستیک، روزاسه فعال، اگزما یا بارداری باید با متخصص پوست یا داروساز مشورت شود.',
      en: 'This blueprint is educational only; consult a dermatologist for cystic acne, active rosacea, eczema, or pregnancy safety.',
    },
  ];

  return {
    profileHeadline,
    amSteps,
    pmSteps,
    weeklyPacing,
    safetyNotes,
  };
}

export function formatBlueprintText(bp: RoutineBlueprint, lang: Language): string {
  const lines: string[] = [];
  if (lang === 'fa') {
    lines.push('DermaLab — نقشه روتین شخصی (غیرتجاری و آموزشی)');
    lines.push(bp.profileHeadline.fa);
    lines.push('');
    lines.push('--- روتین صبح (AM) ---');
    bp.amSteps.forEach((s) => {
      lines.push(`${s.order}. ${s.slotLabel.fa}: ${s.category.fa} (${s.actives.fa}) — ${s.frequency.fa}`);
      lines.push(`   نکته: ${s.tip.fa}`);
    });
    lines.push('');
    lines.push('--- روتین شب (PM) ---');
    bp.pmSteps.forEach((s) => {
      lines.push(`${s.order}. ${s.slotLabel.fa}: ${s.category.fa} (${s.actives.fa}) — ${s.frequency.fa}`);
      lines.push(`   نکته: ${s.tip.fa}`);
    });
    lines.push('');
    lines.push('--- ریتم هفتگی ---');
    lines.push(bp.weeklyPacing.fa);
    lines.push('');
    lines.push('--- نکات ایمنی داروساز ---');
    bp.safetyNotes.forEach((n, i) => lines.push(`${i + 1}. ${n.fa}`));
  } else {
    lines.push('DermaLab — Personal Category Routine Blueprint (Educational, Non-Branded)');
    lines.push(bp.profileHeadline.en);
    lines.push('');
    lines.push('--- Morning Routine (AM) ---');
    bp.amSteps.forEach((s) => {
      lines.push(`${s.order}. ${s.slotLabel.en}: ${s.category.en} (${s.actives.en}) — ${s.frequency.en}`);
      lines.push(`   Tip: ${s.tip.en}`);
    });
    lines.push('');
    lines.push('--- Evening Routine (PM) ---');
    bp.pmSteps.forEach((s) => {
      lines.push(`${s.order}. ${s.slotLabel.en}: ${s.category.en} (${s.actives.en}) — ${s.frequency.en}`);
      lines.push(`   Tip: ${s.tip.en}`);
    });
    lines.push('');
    lines.push('--- Weekly Active Pacing ---');
    lines.push(bp.weeklyPacing.en);
    lines.push('');
    lines.push('--- Pharmacist Safety Notes ---');
    bp.safetyNotes.forEach((n, i) => lines.push(`${i + 1}. ${n.en}`));
  }
  return lines.join('\n');
}
