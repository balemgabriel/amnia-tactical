'use client';

interface HudPaTrackerProps {
  pa: number;
  maxPa: number;
  /** Custo da habilidade sob hover/foco dentro do próprio HUD. */
  previewCost: number | null;
  /** Custo do caminho sob o cursor na grid, enviado por TacticalScene. */
  hoveredCost: number | null;
  /** Deslocamento por PA (1 + DES), apenas para explicação no HUD. */
  tilesPerPa: number;
}

export function HudPaTracker({
  pa,
  maxPa,
  previewCost,
  hoveredCost,
  tilesPerPa,
}: HudPaTrackerProps) {
  const preview = previewCost ?? hoveredCost;
  const previewedPa = preview === null ? pa : Math.max(0, pa - preview);
  const safeMax = Math.max(1, maxPa);

  return (
    <div className="flex min-w-[9.5rem] flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
          Pontos de Ação
        </span>
        <span className="font-mono text-sm font-bold text-amber-300">
          {pa}/{maxPa}
        </span>
      </div>

      <div
        className="flex gap-1.5"
        role="meter"
        aria-label="Pontos de Ação"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={pa}
      >
        {Array.from({ length: safeMax }).map((_, index) => {
          const filled = index < previewedPa;
          const spending = preview !== null && index >= previewedPa && index < pa;
          return (
            <span
              key={index}
              className={`h-7 w-7 rounded-md border text-center text-[11px] font-bold leading-6 transition-colors ${
                filled
                  ? 'border-amber-300/60 bg-amber-400 text-slate-950'
                  : spending
                    ? 'border-rose-400/70 bg-rose-500/20 text-rose-300'
                    : 'border-slate-700 bg-slate-800 text-slate-600'
              }`}
              aria-hidden="true"
            >
              {index + 1}
            </span>
          );
        })}
      </div>

      <p className="min-h-4 text-[10px] text-slate-500" aria-live="polite">
        {previewCost !== null
          ? `Prévia: -${previewCost} PA`
          : hoveredCost !== null
            ? `Mover até o cursor: ${hoveredCost} PA (até ${tilesPerPa} espaços/PA, sem penalidade)`
            : `Mover: 1 PA = até ${tilesPerPa} espaços • repita sem penalidade`}
      </p>
    </div>
  );
}
