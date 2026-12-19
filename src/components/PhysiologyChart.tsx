import { useState } from 'react';
import { DaySnapshot, Language } from '../types';

export type MetricKey =
  | 'barrierIntegrity'
  | 'hydrationIndex'
  | 'irritationLoad'
  | 'congestionRisk'
  | 'uvDamage';

interface SeriesMeta {
  key: MetricKey;
  color: string;
  dash?: string;
  label: { fa: string; en: string };
}

export const METRIC_SERIES: SeriesMeta[] = [
  {
    key: 'barrierIntegrity',
    color: '#0F766E',
    label: { fa: 'سد دفاعی', en: 'Barrier' },
  },
  {
    key: 'hydrationIndex',
    color: '#0369A1',
    label: { fa: 'آبرسانی', en: 'Hydration' },
  },
  {
    key: 'irritationLoad',
    color: '#BE123C',
    dash: '5 3',
    label: { fa: 'التهاب', en: 'Irritation' },
  },
  {
    key: 'congestionRisk',
    color: '#B45309',
    dash: '2 3',
    label: { fa: 'ریسک آکنه', en: 'Congestion' },
  },
  {
    key: 'uvDamage',
    color: '#475569',
    dash: '7 3',
    label: { fa: 'آسیب UV', en: 'UV Damage' },
  },
];

interface PhysiologyChartProps {
  days: DaySnapshot[];
  activeDay: number;
  onSelectDay: (day: number) => void;
  lang: Language;
  dayLabel: string;
  toggleHint: string;
}

export function PhysiologyChart({
  days,
  activeDay,
  onSelectDay,
  lang,
  dayLabel,
  toggleHint,
}: PhysiologyChartProps) {
  const [hidden, setHidden] = useState<Partial<Record<MetricKey, boolean>>>({});
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const toggleSeries = (key: MetricKey) => {
    setHidden((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Fixed internal viewBox geometry (rendered LTR for consistent math)
  const width = 680;
  const height = 270;
  const padLeft = 40;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const getX = (day: number) => padLeft + ((day - 1) / 6) * chartW;
  const getY = (val: number) => padTop + (1 - Math.max(0, Math.min(100, val)) / 100) * chartH;

  const displayDay = hoveredDay ?? activeDay;
  const displaySnapshot = days.find((d) => d.day === displayDay) ?? days[0];

  const yTicks = [0, 25, 50, 75, 100];

  return (
    <div className="space-y-3">
      {/* Series legend toggles */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {METRIC_SERIES.map((s) => {
          const isHidden = Boolean(hidden[s.key]);
          const val = displaySnapshot ? displaySnapshot[s.key] : 0;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => toggleSeries(s.key)}
              aria-pressed={!isHidden}
              className={`inline-flex items-center gap-2 text-xs transition-opacity whitespace-nowrap shrink-0 cursor-pointer py-1 ${
                isHidden ? 'opacity-40 line-through' : 'opacity-100'
              }`}
            >
              <svg width="16" height="6" viewBox="0 0 16 6" aria-hidden="true">
                <line
                  x1="0"
                  y1="3"
                  x2="16"
                  y2="3"
                  stroke={s.color}
                  strokeWidth="2.2"
                  strokeDasharray={s.dash}
                  strokeLinecap="round"
                />
              </svg>
              <span className="text-[#1E293B] font-medium">{s.label[lang]}</span>
              <span className="ltr-num text-[#52606D]">{val}</span>
            </button>
          );
        })}
      </div>

      {/* SVG coordinate chart */}
      <div dir="ltr" className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={lang === 'fa' ? 'نمودار ۷ روزه شاخص‌های پوست' : '7-day skin physiology chart'}
          onMouseLeave={() => setHoveredDay(null)}
        >
          {/* Horizontal grid & y-axis labels */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E4E9E6"
                  strokeWidth={tick === 0 ? 1.2 : 1}
                  strokeDasharray={tick === 0 ? undefined : '2 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Vertical active/hover day hairline */}
          <line
            x1={getX(displayDay)}
            y1={padTop}
            x2={getX(displayDay)}
            y2={height - padBottom}
            stroke="#0F766E"
            strokeWidth={1.2}
            strokeDasharray="3 3"
            opacity={0.55}
          />

          {/* Plot full faint track + crisp active-up-to-day path */}
          {METRIC_SERIES.map((s) => {
            if (hidden[s.key]) return null;
            const fullPath = days
              .map((d, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(d.day)} ${getY(d[s.key])}`)
              .join(' ');
            const activeSlice = days.filter((d) => d.day <= activeDay);
            const activePath = activeSlice
              .map((d, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(d.day)} ${getY(d[s.key])}`)
              .join(' ');

            return (
              <g key={s.key}>
                <path
                  d={fullPath}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={1.4}
                  strokeDasharray={s.dash}
                  opacity={0.22}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {activeSlice.length > 1 && (
                  <path
                    d={activePath}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={2.4}
                    strokeDasharray={s.dash}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {displaySnapshot && (
                  <circle
                    cx={getX(displayDay)}
                    cy={getY(displaySnapshot[s.key])}
                    r={4.2}
                    fill={s.color}
                    stroke="#FFFFFF"
                    strokeWidth={1.8}
                  />
                )}
              </g>
            );
          })}

          {/* Interactive day columns & X-axis labels */}
          {days.map((d) => {
            const x = getX(d.day);
            const colW = chartW / 6;
            const isActive = d.day === activeDay;
            return (
              <g key={d.day}>
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  fill={isActive ? '#0F766E' : '#52606D'}
                  fontWeight={isActive ? 600 : 400}
                  fontSize="11.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  D{d.day}
                </text>
                <rect
                  x={x - colW / 2}
                  y={padTop}
                  width={colW}
                  height={chartH + 28}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredDay(d.day)}
                  onClick={() => onSelectDay(d.day)}
                />
              </g>
            );
          })}
        </svg>

        {/* Quiet corner readout */}
        <div
          dir={lang === 'fa' ? 'rtl' : 'ltr'}
          className="mt-1 flex items-center justify-between text-xs text-[#52606D]"
        >
          <span>{toggleHint}</span>
          <span className="font-medium text-[#1E293B]">
            {dayLabel} <span className="ltr-num">{displayDay}</span> / <span className="ltr-num">7</span>
          </span>
        </div>
      </div>
    </div>
  );
}
