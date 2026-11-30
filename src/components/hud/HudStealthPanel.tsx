'use client';

import {
  facingLabel,
  noiseRadius,
  STEALTH_PERCEPTION,
  STEALTH_VISION,
} from '@/game/stealthRules';
import { useGameCommands, useGameState } from '@/state/gameStore';

const ALERT_LABELS: Record<string, string> = {
  UNSEEN: 'não vê',
  SUSPICIOUS: 'desconfiada',
  ALERT: 'alerta',
};

const ALERT_COLORS: Record<string, string> = {
  UNSEEN: 'text-sky-300 border-sky-500/50',
  SUSPICIOUS: 'text-amber-300 border-amber-500/50',
  ALERT: 'text-red-300 border-red-500/60',
};

/** Painel da área isolada de furtividade; não aparece na arena/treino normais. */
export function HudStealthPanel() {
  const state = useGameState();
  const commands = useGameCommands();
  if (!state?.stealth || !state.stealthArea) return null;

  const area = state.stealthArea;
  const canAct = state.phase === 'PLAYER_TURN';

  return (
    <aside
      aria-label="Painel de testes de furtividade"
      className="pointer-events-auto absolute bottom-[26.5vmin] left-[1vmin] z-30 flex max-h-[calc(100%-30vmin)] w-[min(15rem,22vw,calc(100%-2vmin))] flex-col overflow-hidden hud-glass"
    >
      <div className="flex items-center justify-between border-b border-slate-700/60 px-2 py-1">
        <p className="text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-cyan-200">
          🥷 Stealth · área de testes
        </p>
        <span className="font-mono text-[length:var(--hud-xs)] text-slate-500">
          {area.stealthDice}d6
        </span>
      </div>

      <div className="space-y-2 overflow-y-auto p-2">
        <p className="text-[length:var(--hud-xs)] leading-snug text-slate-400">
          Pool = DES + Furtividade + equipamento. Cones usam a linha de visão das
          paredes; sentinelas não atacam.
        </p>

        <div>
          <p className="mb-1 text-[length:var(--hud-xs)] uppercase tracking-wide text-slate-500">
            Ruído (raio {area.noiseRadius} tiles)
          </p>
          <div className="flex gap-1">
            {[0, 1, 2, 3].map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={area.noise === level}
                onClick={(event) => {
                  commands?.setStealthNoise(level);
                  event.currentTarget.blur();
                }}
                className={`flex-1 rounded border px-1 py-1 font-mono text-[length:var(--hud-xs)] ${
                  area.noise === level
                    ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:border-slate-500'
                }`}
              >
                {level} · {noiseRadius(level)}t
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={!canAct}
          onClick={(event) => {
            commands?.testStealth();
            event.currentTarget.blur();
          }}
          className="w-full rounded-lg border border-cyan-500/60 bg-cyan-500/15 px-2 py-1.5 text-[length:var(--hud-sm)] font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Testar furtividade ({area.stealthDice}d6)
        </button>

        <div className="space-y-1 border-t border-slate-800 pt-2">
          {area.sentinels.map((sentinel) => (
            <div
              key={sentinel.enemyId}
              className="rounded border border-slate-800 bg-slate-950/50 p-1.5"
            >
              <div className="flex items-center justify-between gap-1">
                <p className="truncate text-[length:var(--hud-xs)] font-bold text-slate-200">
                  {sentinel.name}
                </p>
                <span
                  className={`rounded border px-1 font-mono text-[length:var(--hud-xs)] ${ALERT_COLORS[sentinel.alert]}`}
                >
                  {ALERT_LABELS[sentinel.alert]}
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[length:var(--hud-xs)] text-slate-500">
                {sentinel.tier} · PER {sentinel.perception} · {sentinel.coneDegrees}°/
                {sentinel.rangeTiles}t · facing {facingLabel(sentinel.facing)}
              </p>
              <button
                type="button"
                onClick={(event) => {
                  commands?.rotateStealthSentinel(sentinel.enemyId);
                  event.currentTarget.blur();
                }}
                className="mt-1 w-full rounded border border-slate-700 px-1 py-0.5 text-[length:var(--hud-xs)] text-slate-400 hover:border-cyan-400/60 hover:text-cyan-200"
              >
                Girar cone 45°
              </button>
            </div>
          ))}
        </div>

        <p className="text-[length:var(--hud-xs)] leading-snug text-slate-600">
          Referência: PER {STEALTH_PERCEPTION.MOOK}/{STEALTH_PERCEPTION.ROOK}/
          {STEALTH_PERCEPTION.ELITE}/{STEALTH_PERCEPTION.LENDARIO} (MOOK/ROOK/ELITE/LENDÁRIO); cones{' '}
          {STEALTH_VISION.MOOK.coneDegrees}°/{STEALTH_VISION.ROOK.coneDegrees}°/
          {STEALTH_VISION.ELITE.coneDegrees}°.
        </p>
      </div>
    </aside>
  );
}
