import { useMemo, useState } from 'react';
import { Check, Copy, Download, ShieldAlert, Sparkles, Sun } from 'lucide-react';
import { UI_TEXT } from '../data/translations';
import { formatBlueprintText, generateRoutineBlueprint } from '../engine/routineBlueprint';
import {
  ConcernChoice,
  Language,
  RoutineQuestionnaire,
  SensitivityChoice,
  SkinTypeChoice,
  TimeBudgetChoice,
} from '../types';

interface RoutineBuilderProps {
  lang: Language;
  initialQuestionnaire: RoutineQuestionnaire | null;
  onSaveQuestionnaire: (q: RoutineQuestionnaire) => void;
}

const DEFAULT_Q: RoutineQuestionnaire = {
  skinType: 'combination',
  concern: 'dehydration',
  sensitivity: 'moderate',
  timeBudget: 'standard',
};

export function RoutineBuilder({
  lang,
  initialQuestionnaire,
  onSaveQuestionnaire,
}: RoutineBuilderProps) {
  const t = UI_TEXT[lang];
  const [q, setQ] = useState<RoutineQuestionnaire>(initialQuestionnaire ?? DEFAULT_Q);
  const [copied, setCopied] = useState(false);

  const update = <K extends keyof RoutineQuestionnaire>(key: K, value: RoutineQuestionnaire[K]) => {
    setQ((prev) => {
      const next = { ...prev, [key]: value };
      onSaveQuestionnaire(next);
      return next;
    });
  };

  const blueprint = useMemo(() => generateRoutineBlueprint(q), [q]);
  const summaryText = useMemo(() => formatBlueprintText(blueprint, lang), [blueprint, lang]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy method if clipboard API is restricted in iframe
      const textarea = document.createElement('textarea');
      textarea.value = summaryText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dermalab-routine-${lang}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const skinOptions: { value: SkinTypeChoice; label: string }[] = [
    { value: 'oily', label: t.skinOily },
    { value: 'dry', label: t.skinDry },
    { value: 'combination', label: t.skinCombination },
    { value: 'normal', label: t.skinNormal },
  ];

  const concernOptions: { value: ConcernChoice; label: string }[] = [
    { value: 'acne', label: t.concernAcne },
    { value: 'dehydration', label: t.concernDehydration },
    { value: 'redness', label: t.concernRedness },
    { value: 'pigmentation', label: t.concernPigmentation },
    { value: 'aging', label: t.concernAging },
  ];

  const sensitivityOptions: { value: SensitivityChoice; label: string }[] = [
    { value: 'low', label: t.sensLow },
    { value: 'moderate', label: t.sensModerate },
    { value: 'high', label: t.sensHigh },
  ];

  const timeOptions: { value: TimeBudgetChoice; label: string }[] = [
    { value: 'minimal', label: t.timeMinimal },
    { value: 'standard', label: t.timeStandard },
    { value: 'comprehensive', label: t.timeComprehensive },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E293B] headline-balance">
          {t.builderTitle}
        </h1>
        <p className="text-sm sm:text-[15px] text-[#52606D] max-w-3xl leading-relaxed">
          {t.builderSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Questionnaire Panel */}
        <section className="lg:col-span-5 rounded-xl border border-[#DCE2DF] bg-white p-6 space-y-6">
          {/* Skin Type */}
          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-[#1E293B]">{t.qSkinType}</div>
            <div className="grid grid-cols-2 gap-2">
              {skinOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('skinType', opt.value)}
                  className={`px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    q.skinType === opt.value
                      ? 'border-[#0F766E] bg-[#F0F7F5] text-[#0F766E]'
                      : 'border-[#DCE2DF] bg-[#FCFDFC] text-[#334155] hover:border-[#9FB1AB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Concern */}
          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-[#1E293B]">{t.qConcern}</div>
            <div className="grid grid-cols-1 gap-2">
              {concernOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('concern', opt.value)}
                  className={`px-3.5 py-2.5 text-xs font-medium rounded-lg border text-start transition-colors cursor-pointer ${
                    q.concern === opt.value
                      ? 'border-[#0F766E] bg-[#F0F7F5] text-[#0F766E]'
                      : 'border-[#DCE2DF] bg-[#FCFDFC] text-[#334155] hover:border-[#9FB1AB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sensitivity */}
          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-[#1E293B]">{t.qSensitivity}</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {sensitivityOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('sensitivity', opt.value)}
                  className={`px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    q.sensitivity === opt.value
                      ? 'border-[#0F766E] bg-[#F0F7F5] text-[#0F766E]'
                      : 'border-[#DCE2DF] bg-[#FCFDFC] text-[#334155] hover:border-[#9FB1AB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time Budget */}
          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-[#1E293B]">{t.qTimeBudget}</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {timeOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('timeBudget', opt.value)}
                  className={`px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    q.timeBudget === opt.value
                      ? 'border-[#0F766E] bg-[#F0F7F5] text-[#0F766E]'
                      : 'border-[#DCE2DF] bg-[#FCFDFC] text-[#334155] hover:border-[#9FB1AB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Generated Blueprint Panel */}
        <section className="lg:col-span-7 rounded-xl border border-[#DCE2DF] bg-white p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-[#E6ECE9]">
            <div className="space-y-1">
              <div className="text-xs text-[#0F766E] font-medium">{t.blueprintHeading}</div>
              <h2 className="text-lg font-semibold text-[#1E293B]">
                {blueprint.profileHeadline[lang]}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#DCE2DF] rounded-lg text-[#1E293B] hover:bg-[#F3F6F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t.copied : t.copySummary}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.downloadTxt}</span>
              </button>
            </div>
          </div>

          {/* AM Routine */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1E293B]">
              <Sun className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
              <span>{t.blueprintAm}</span>
            </div>
            <div className="divide-y divide-[#EDF1EF] border border-[#E4EAE7] rounded-lg">
              {blueprint.amSteps.map((s) => (
                <div key={`am-${s.order}`} className="p-4 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1E293B]">
                      <span className="ltr-num text-[#0F766E] me-1.5">0{s.order}</span>
                      {s.slotLabel[lang]} · {s.category[lang]}
                    </span>
                    <span className="text-[#52606D]">{s.frequency[lang]}</span>
                  </div>
                  <div className="text-xs text-[#334155] font-medium">{s.actives[lang]}</div>
                  <p className="text-xs text-[#52606D] leading-relaxed">{s.tip[lang]}</p>
                </div>
              ))}
            </div>
          </div>

          {/* PM Routine */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1E293B]">
              <Sparkles className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
              <span>{t.blueprintPm}</span>
            </div>
            <div className="divide-y divide-[#EDF1EF] border border-[#E4EAE7] rounded-lg">
              {blueprint.pmSteps.map((s) => (
                <div key={`pm-${s.order}`} className="p-4 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1E293B]">
                      <span className="ltr-num text-[#0F766E] me-1.5">0{s.order}</span>
                      {s.slotLabel[lang]} · {s.category[lang]}
                    </span>
                    <span className="text-[#52606D]">{s.frequency[lang]}</span>
                  </div>
                  <div className="text-xs text-[#334155] font-medium">{s.actives[lang]}</div>
                  <p className="text-xs text-[#52606D] leading-relaxed">{s.tip[lang]}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly Pacing */}
          <div className="rounded-lg border border-[#CFE2DC] bg-[#F0F7F5] p-4 space-y-1">
            <div className="text-xs font-semibold text-[#0F766E]">{t.blueprintWeekly}</div>
            <p className="text-xs text-[#1E293B] leading-relaxed">{blueprint.weeklyPacing[lang]}</p>
          </div>

          {/* Safety Notes */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1E293B]">
              <ShieldAlert className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
              <span>{t.blueprintSafety}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-[#475569] leading-relaxed list-disc ps-5">
              {blueprint.safetyNotes.map((n, i) => (
                <li key={i}>{n[lang]}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
