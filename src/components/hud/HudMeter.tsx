'use client';

interface HudMeterProps {
  label: string;
  value: number;
  max: number;
  tone: 'emerald' | 'purple' | 'amber' | 'rose' | 'sky';
  shield?: number;
  compact?: boolean;
  note?: string;
}

const BAR_CLASSES: Record<HudMeterProps['tone'], string> = {
  emerald: 'hud-fill hud-fill-emerald',
  purple: 'hud-fill hud-fill-purple',
  amber: 'hud-fill hud-fill-amber',
  rose: 'hud-fill hud-fill-rose',
  sky: 'hud-fill hud-fill-sky',
};

export function HudMeter({
  label,
  value,
  max,
  tone,
  shield = 0,
  compact = false,
  note,
}: HudMeterProps) {
  const safeMax = Math.max(1, max);
  const ratio = Math.min(100, Math.max(0, (value / safeMax) * 100));

  return (
    <div className="space-y-[0.7vmin]">
      <div className="flex items-baseline justify-between gap-[0.8vmin] text-[length:var(--hud-sm)]">
        <span className="font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </span>
        <span className="font-mono text-slate-200">
          {value}/{max}
          {shield > 0 && (
            <span className="ml-1 text-sky-300">+{shield} escudo</span>
          )}
        </span>
      </div>
      <div
        className={`hud-track relative w-full overflow-hidden ${
          compact ? 'h-[1vmin]' : 'h-[1.2vmin]'
        }`}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={value}
      >
        <div
          className={`h-full transition-[width] duration-200 ${BAR_CLASSES[tone]}`}
          style={{ width: `${ratio}%` }}
        />
      </div>
      {note && <p className="text-[length:var(--hud-sm)] text-slate-500">{note}</p>}
    </div>
  );
}
