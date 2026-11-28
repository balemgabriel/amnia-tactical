'use client';

import { useGameState } from '@/state/gameStore';

import { HudMeter } from './HudMeter';
import { HudTooltip } from './HudTooltip';

/** Contatos inimigos compactos — substitui a lista antiga da sidebar. */
export function HudEnemiesPanel() {
  const state = useGameState();
  const enemies = state?.enemies ?? [];

  return (
    <section
      aria-label="Inimigos"
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 shadow-lg backdrop-blur"
    >
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
          Contatos
        </h2>
        <span className="text-[10px] text-slate-600">
          {enemies.filter((enemy) => enemy.pv > 0).length} ativos
        </span>
      </div>

      <div className="space-y-2">
        {enemies.length === 0 && (
          <p className="text-[11px] text-slate-600">Carregando inimigos…</p>
        )}
        {enemies.map((enemy) => {
          const alive = enemy.pv > 0;
          return (
            <div
              key={enemy.id}
              className={`rounded-lg border p-2 ${
                alive
                  ? 'border-slate-800 bg-slate-950/60'
                  : 'border-slate-900 bg-slate-950/30 opacity-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`truncate text-xs font-semibold ${
                    alive ? 'text-rose-300' : 'text-slate-500 line-through'
                  }`}
                >
                  {enemy.name}
                  <span className="ml-1 text-[9px] font-normal text-slate-500">
                    {enemy.tier === 'ELITE' ? 'Elite' : 'Capanga'}
                  </span>
                </p>
                <span className="shrink-0 font-mono text-[10px] text-slate-500">
                  {enemy.maxPa} PA
                </span>
              </div>

              <div className="mt-1">
                <HudMeter
                  compact
                  label="PV"
                  value={enemy.pv}
                  max={enemy.maxPv}
                  tone="rose"
                />
              </div>

              {(enemy.rd > 0 || enemy.burningTurns > 0 || enemy.numbedPA > 0) && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {enemy.rd > 0 && (
                    <HudTooltip
                      label={`RD ${enemy.rd}`}
                      details={['Redução de Dano: subtraia da MoS efetiva.']}
                      side="right"
                    >
                      <span className="cursor-help rounded border border-slate-700 bg-slate-800 px-1 py-0.5 text-[9px] font-semibold text-slate-300">
                        RD {enemy.rd}
                      </span>
                    </HudTooltip>
                  )}
                  {enemy.burningTurns > 0 && (
                    <span className="rounded border border-orange-500/40 bg-orange-500/10 px-1 py-0.5 text-[9px] font-semibold text-orange-300">
                      🔥 {enemy.burningTurns}t
                    </span>
                  )}
                  {enemy.numbedPA > 0 && (
                    <span className="rounded border border-sky-500/40 bg-sky-500/10 px-1 py-0.5 text-[9px] font-semibold text-sky-300">
                      ❄️ -{enemy.numbedPA} PA
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
