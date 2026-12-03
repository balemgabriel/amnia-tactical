'use client';

import { describeEnemySecret } from '@/game/combat/analysis';
import {
  getEnemyConditionTags,
  type EnemyConditionTone,
} from '@/game/statusIcons';
import { useGameCommands, useGameState } from '@/state/gameStore';
import type { EnemyTier, WeakPoint } from '@/types/combat';

import { HudMeter } from './HudMeter';
import { HudTooltip } from './HudTooltip';

const TIER_LABELS: Record<EnemyTier, string> = {
  MOOK: 'Capanga',
  ROOK: 'Padrão',
  ELITE: 'Elite',
  LENDARIO: 'Lendário',
};

const CONDITION_TONE_CLASSES: Record<EnemyConditionTone, string> = {
  amber: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  sky: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  violet: 'border-violet-500/40 bg-violet-500/10 text-violet-300',
  orange: 'border-orange-500/40 bg-orange-500/10 text-orange-300',
};

const WEAK_POINT_LABELS: Record<WeakPoint, string> = {
  head: 'Cabeça',
  wings: 'Asas',
  tail: 'Cauda',
};

/** Contatos inimigos: o relógio é a fonte da verdade, não PV. */
export function HudEnemiesPanel() {
  const state = useGameState();
  const commands = useGameCommands();
  const enemies = state?.enemies ?? [];

  return (
    <section
      aria-label="Inimigos"
      className="hud-panel p-3"
    >
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-slate-400">
          Contatos
        </h2>
        <span className="text-[length:var(--hud-sm)] text-slate-600">
          {enemies.filter((enemy) => !enemy.defeated).length} ativos
        </span>
      </div>

      <div className="space-y-2">
        {enemies.length === 0 && (
          <p className="text-[length:var(--hud-sm)] text-slate-600">Carregando inimigos…</p>
        )}
        {enemies.map((enemy) => {
          const alive = !enemy.defeated;
          const revealed = new Set(state?.revealedSecrets?.[enemy.id] ?? []);
          const weakPoints = Object.entries(enemy.flags.weakPoints ?? {}).filter(
            ([, value]) => typeof value === 'number' && value > 0,
          ) as [WeakPoint, number][];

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
                  className={`truncate text-[length:var(--hud-sm)] font-semibold ${
                    alive ? 'text-rose-300' : 'text-slate-500 line-through'
                  }`}
                >
                  {enemy.name}
                  <span className="ml-1 text-[length:var(--hud-xs)] font-normal text-slate-500">
                    {TIER_LABELS[enemy.tier]}
                  </span>
                </p>
                <span className="shrink-0 font-mono text-[length:var(--hud-sm)] text-slate-500">
                  {enemy.pa}/{enemy.maxPa} PA
                </span>
              </div>

              <div className="mt-1">
                <HudMeter
                  compact
                  label="Relógio"
                  value={enemy.clockSegments}
                  max={enemy.maxClockSegments}
                  tone="rose"
                  note={`${enemy.maxClockSegments - enemy.clockSegments} segmento(s) restante(s) • pilha ${enemy.dicePool}d6`}
                />
              </div>

              <div className="mt-1.5 flex flex-wrap gap-1">
                {revealed.has('RESISTANCE') && enemy.flags.resilience && (
                  <HudTooltip
                    label="Resilience"
                    details={[describeEnemySecret(enemy, 'RESISTANCE')]}
                    side="right"
                  >
                    <span className="cursor-help rounded border border-amber-500/40 bg-amber-500/10 px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold text-amber-300">
                      RES
                    </span>
                  </HudTooltip>
                )}
                {revealed.has('RESISTANCE') && (enemy.flags.innateArmor ?? 0) > 0 && (
                  <span className="rounded border border-slate-600 bg-slate-800 px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold text-slate-300">
                    Armadura {enemy.flags.innateArmor}
                  </span>
                )}
                {revealed.has('RESISTANCE') && enemy.flags.soulShield && (
                  <span className="rounded border border-sky-500/40 bg-sky-500/10 px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold text-sky-300">
                    Soul Shield
                  </span>
                )}
                {revealed.has('WEAKNESS') && enemy.flags.bluntWeakness && (
                  <span className="rounded border border-orange-500/40 bg-orange-500/10 px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold text-orange-300">
                    Contundente ×2
                  </span>
                )}
                {revealed.has('SPECIAL_ATTACK') && (
                  <HudTooltip
                    label="Ataque especial"
                    details={[describeEnemySecret(enemy, 'SPECIAL_ATTACK')]}
                    side="right"
                  >
                    <span className="cursor-help rounded border border-rose-500/40 bg-rose-500/10 px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold text-rose-300">
                      Esp
                    </span>
                  </HudTooltip>
                )}
                {enemy.reactionsPerPlayer > 0 && (
                  <span className="rounded border border-fuchsia-500/40 bg-fuchsia-500/10 px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold text-fuchsia-300">
                    {enemy.reactionsPerPlayer} reação/jogador
                  </span>
                )}
                {revealed.has('SPECIAL_ATTACK') && enemy.activatedPhases.length > 0 && (
                  <span className="rounded border border-rose-500/40 bg-rose-500/10 px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold text-rose-300">
                    Fases {enemy.activatedPhases.length}/{enemy.phases.length}
                  </span>
                )}
                {enemy.burningTurns > 0 && (
                  <span className="rounded border border-orange-500/40 bg-orange-500/10 px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold text-orange-300">
                    🔥 {enemy.burningTurns}t
                  </span>
                )}
                {enemy.numbedPA > 0 && (
                  <span className="rounded border border-sky-500/40 bg-sky-500/10 px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold text-sky-300">
                    ❄️ -{enemy.numbedPA} PA
                  </span>
                )}
                {!enemy.defeated &&
                  getEnemyConditionTags(enemy).map((condition) => (
                    <span
                      key={condition.id}
                      title={condition.hint}
                      className={`rounded border px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold ${CONDITION_TONE_CLASSES[condition.tone]}`}
                    >
                      {condition.icon} {condition.label}
                    </span>
                  ))}
              </div>

              {revealed.has('WEAKNESS') && weakPoints.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  <span className="text-[length:var(--hud-xs)] uppercase tracking-wide text-slate-500">
                    Called shot
                  </span>
                  {weakPoints.map(([point, bonus]) => (
                    <button
                      key={point}
                      type="button"
                      disabled={!alive || state?.phase !== 'PLAYER_TURN'}
                      onClick={() =>
                        commands?.selectWeakPoint(
                          state?.calledShot === point ? null : point,
                        )
                      }
                      aria-pressed={state?.calledShot === point}
                      className={`rounded border px-1 py-0.5 text-[length:var(--hud-xs)] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-40 ${
                        state?.calledShot === point
                          ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                          : 'border-slate-700 bg-slate-800 text-slate-300'
                      }`}
                    >
                      {WEAK_POINT_LABELS[point]} +{bonus}d6
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
