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
  const previewText =
    previewCost !== null
      ? `Prévia: -${previewCost} PA`
      : hoveredCost !== null
        ? `Mover até o cursor: ${hoveredCost} PA (até ${tilesPerPa} espaços/PA)`
        : `Mover: 1 PA = até ${tilesPerPa} espaços • repita sem penalidade`;

  return (
    // Largura fixa: a prévia no hover não pode redimensionar a base,
    // senão os slots ao lado “pulam” quando o texto muda.
    <div className="flex w-[min(20rem,30vmin)] max-w-full shrink-0 flex-col items-center gap-[0.5vmin]">
      <div className="flex items-baseline justify-center gap-[1.2vmin]">
        <span className="text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-slate-400">
          Pontos de Ação
        </span>
        <span className="font-mono text-[length:var(--hud-md)] font-bold text-emerald-300">
          {pa}/{maxPa}
        </span>
      </div>

      <div
        className="flex items-center gap-[1vmin] py-[0.2vmin]"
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
              className={`h-[1.3vmin] w-[1.3vmin] rotate-45 rounded-[2px] border transition-colors ${
                filled
                  ? 'border-emerald-200 bg-emerald-400 shadow-[0_0_8px_rgba(97,170,85,0.75)]'
                  : spending
                    ? 'border-rose-400 bg-rose-500/40'
                    : 'border-slate-600 bg-slate-900'
              }`}
              aria-hidden="true"
            />
          );
        })}
      </div>

      <p
        className="h-[2.2vmin] w-full truncate text-center text-[length:var(--hud-sm)] text-slate-500"
        title={previewText}
        aria-live="polite"
      >
        {previewText}
      </p>
    </div>
  );
}
