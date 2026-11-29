'use client';

import type { AcaoManobra } from '@/data/actionsManobras';
import type { GameCommands, GameUIState } from '@/types/game';

import { applyAcaoManobra, custoManobra, podeUsarManobra } from './manobrasView';

interface HudManeuverListProps {
  entries: AcaoManobra[];
  state: GameUIState | null;
  commands: GameCommands | null;
  targetEnemyId?: string | null;
  /** Fecha o popup depois de usar uma manobra (usado pelo botão direito). */
  onUsed?: () => void;
  compact?: boolean;
}

/** Lista reutilizável: mesma manobra, mesma regra, na base e no clique direito. */
export function HudManeuverList({
  entries,
  state,
  commands,
  targetEnemyId,
  onUsed,
  compact = false,
}: HudManeuverListProps) {
  if (entries.length === 0) {
    return <p className="text-[length:var(--hud-sm)] text-slate-500">Nenhuma manobra nesta categoria.</p>;
  }

  return (
    <ul className="space-y-1">
      {entries.map((entry) => {
        const usable = podeUsarManobra(entry, state);
        const cost = custoManobra(entry);
        return (
          <li
            key={entry.id}
            className="rounded border border-slate-800 bg-slate-950/60 px-2 py-1.5"
          >
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-[length:var(--hud-sm)] font-semibold text-slate-200">{entry.nome}</span>
              <span className="shrink-0 font-mono text-[length:var(--hud-xs)] text-slate-500">
                {entry.custo}
              </span>
            </div>
            {entry.teste && (
              <p className="text-[length:var(--hud-sm)] leading-snug text-slate-500">Teste: {entry.teste}</p>
            )}
            {!compact && (
              <p className="text-[length:var(--hud-sm)] leading-snug text-slate-400">{entry.efeito}</p>
            )}
            {usable ? (
              <button
                type="button"
                onClick={(event) => {
                  applyAcaoManobra(entry, commands, state, targetEnemyId ?? undefined);
                  event.currentTarget.blur();
                  onUsed?.();
                }}
                className="mt-1 rounded border border-emerald-500/50 bg-emerald-500/10 px-1.5 py-0.5 text-[length:var(--hud-xs)] font-bold text-emerald-300 hover:bg-emerald-500/20"
              >
                Usar
              </button>
            ) : (
              <p className="mt-1 text-[length:var(--hud-xs)] font-semibold uppercase text-slate-600">
                {state?.phase !== 'PLAYER_TURN'
                  ? 'Só no seu turno'
                  : cost !== null &&
                      (entry.categoria === 'Descanso'
                        ? (state?.player.pd ?? 0) < cost
                        : (state?.player.pa ?? 0) < cost)
                    ? entry.categoria === 'Descanso'
                      ? 'PD insuficiente'
                      : 'PA insuficiente'
                    : entry.implementada
                      ? 'Disponível no prompt de reação'
                      : 'Possibilidade — regra não implementada'}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
