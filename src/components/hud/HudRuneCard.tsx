'use client';

import { RUNAS_DATABASE, type Runa } from '@/data/runas';
import { RUNE_CIRCLE_RGB, RUNE_CIRCLE_TEXT } from '@/data/runeCircleColors';
import { useGameCommands, useGameState } from '@/state/gameStore';

import { describeRuneEffect, describeRuneRange } from './hudView';

interface CardRow {
  runa: Runa;
  invested: number;
  maxInvest: number;
}

/** Card da runa/magia selecionada: investe PM antes de clicar no alvo. */
export function HudRuneCard() {
  const state = useGameState();
  const commands = useGameCommands();

  if (!state || !commands || !state.activeAbilityId) return null;

  const abilityId = state.activeAbilityId;
  let title: string;
  let baseCost: number;
  let runaIds: string[];

  if (abilityId.startsWith('spell:')) {
    const spell = state.availableSpells.find(
      (entry) => entry.id === abilityId.slice(6),
    );
    if (!spell) return null;
    title = spell.name;
    baseCost = spell.basePmCost;
    runaIds = [...new Set(spell.runaIds)];
  } else if (abilityId.startsWith('rune:')) {
    const runa = RUNAS_DATABASE.find((entry) => entry.id === abilityId.slice(5));
    if (!runa) return null;
    title = `Runa ${runa.nome}`;
    baseCost = runa.custo_base;
    runaIds = [runa.id];
  } else {
    return null;
  }

  const rows: CardRow[] = runaIds
    .map((id) => RUNAS_DATABASE.find((entry) => entry.id === id))
    .filter((runa): runa is Runa => Boolean(runa))
    .map((runa) => {
      const invested = state.runeInvestments[runa.id] ?? 0;
      const otherInvested = Object.entries(state.runeInvestments)
        .filter(([id]) => id !== runa.id)
        .reduce((sum, [, value]) => sum + value, 0);
      return {
        runa,
        invested,
        maxInvest: Math.max(
          0,
          Math.min(
            7 - runa.nivel,
            state.player.pm - baseCost - otherInvested,
          ),
        ),
      };
    });

  if (rows.length === 0) return null;

  const titleColor = rows.length > 0
    ? RUNE_CIRCLE_TEXT[rows[0].runa.circulo]
    : undefined;
  const investedTotal = rows.reduce((sum, row) => sum + row.invested, 0);
  const totalCost = baseCost + investedTotal;
  const maxEffectiveLevel = Math.max(
    ...rows.map((row) => Math.min(7, row.runa.nivel + row.invested)),
  );
  const magicDice = state.player.attribute + state.player.magicBonus;
  const selfCast = rows.every(
    (row) => row.runa.circulo === 'Reforço' || row.runa.nome === 'Cura',
  );
  const canInvest =
    state.phase === 'PLAYER_TURN' &&
    !state.player.magicLocked &&
    state.player.pa >= 1;

  return (
    <section
      aria-label={`Card de ${title}`}
      className="hud-panel hud-panel-arcane p-[1.2vmin]"
    >
      <div className="flex flex-wrap items-start justify-between gap-[1vmin]">
        <div>
          <h2
            className="text-[length:var(--hud-md)] font-bold"
            style={titleColor ? { color: titleColor } : undefined}
          >
            {title}
          </h2>
          <p className="mt-[0.2vmin] text-[length:var(--hud-sm)] text-slate-400">
            1 PA • {totalCost} PM ({baseCost} base
            {investedTotal > 0 ? ` + ${investedTotal} investido(s)` : ''}) • Limiar
            Arcano +{totalCost}
          </p>
        </div>
        <button
          type="button"
          onClick={() => commands.clearAbility()}
          className="rounded border border-slate-700 px-[1vmin] py-[0.4vmin] text-[length:var(--hud-sm)] font-semibold text-slate-400 hover:border-slate-500 hover:text-slate-200"
        >
          Fechar (Esc)
        </button>
      </div>

      <div className="mt-[1vmin] space-y-[0.7vmin]">
        {rows.map(({ runa, invested, maxInvest }) => {
          const effectiveLevel = Math.min(7, runa.nivel + invested);
          return (
            <div
              key={runa.id}
              className="flex flex-wrap items-center gap-[1vmin] rounded-lg border border-l-2 border-slate-800 bg-slate-950/70 px-[1vmin] py-[0.7vmin]"
              style={{ borderLeftColor: `rgb(${RUNE_CIRCLE_RGB[runa.circulo]})` }}
            >
              <span className="w-[3vmin] text-center text-[length:var(--hud-icon-sm)]" aria-hidden="true">
                {runa.simbolo}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[length:var(--hud-sm)] font-semibold text-slate-100">
                  {runa.nome} — N{runa.nivel}
                  {effectiveLevel !== runa.nivel && (
                    <span className="ml-[0.5vmin] text-indigo-300">
                      → N{effectiveLevel}
                    </span>
                  )}
                  <span
                    className="ml-[1vmin] text-[length:var(--hud-xs)] font-semibold uppercase"
                    style={{ color: RUNE_CIRCLE_TEXT[runa.circulo] }}
                  >
                    {runa.circulo}
                  </span>
                </p>
                <p className="text-[length:var(--hud-sm)] text-slate-500">
                  {describeRuneEffect(runa)} • {describeRuneRange(runa)}
                </p>
              </div>
              <div className="flex items-center gap-[0.5vmin]">
                <button
                  type="button"
                  aria-label={`Remover 1 PM de ${runa.nome}`}
                  disabled={invested <= 0 || !canInvest}
                  onClick={() =>
                    commands.setRuneInvestment(runa.id, invested - 1)
                  }
                  className="h-[3vmin] w-[3vmin] rounded border border-slate-700 text-[length:var(--hud-md)] font-bold text-slate-300 hover:border-rose-500 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  −
                </button>
                <span
                  aria-live="polite"
                  className="w-[5vmin] text-center font-mono text-[length:var(--hud-sm)] text-indigo-200"
                >
                  {invested} PM
                </span>
                <button
                  type="button"
                  aria-label={`Investir 1 PM em ${runa.nome}`}
                  disabled={invested >= maxInvest || !canInvest}
                  onClick={() =>
                    commands.setRuneInvestment(runa.id, invested + 1)
                  }
                  className="h-[3vmin] w-[3vmin] rounded border border-indigo-500/60 text-[length:var(--hud-md)] font-bold text-indigo-200 hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-[1vmin] text-[length:var(--hud-sm)] leading-snug text-slate-300">
        Cada PM investido sobe 1 nível efetivo da runa, adiciona 1 dado de
        magia ({magicDice}d6 → {magicDice + investedTotal}d6) e +1 de
        dano/cura. Mácula: DIF {3 + maxEffectiveLevel}.
      </p>
      <p className="mt-[0.5vmin] text-[length:var(--hud-sm)] font-semibold text-indigo-300">
        {selfCast
          ? 'Clique no seu próprio tile para aplicar.'
          : 'Clique em um inimigo vivo (alcance 3 tiles) para conjurar.'}{' '}
        Os PM só são gastos no clique.
      </p>
    </section>
  );
}
