'use client';

import {
  getRunePmCost,
  getRunaLevels,
  getSelectedRuneLevel,
  MAX_UNLOCKED_RUNE_LEVEL,
  resolveRunaEntry,
  RUNAS_DATABASE,
  type Runa,
} from '@/data/runas';
import { RUNE_CIRCLE_RGB, RUNE_CIRCLE_TEXT } from '@/data/runeCircleColors';
import { useGameCommands, useGameState } from '@/state/gameStore';

import { describeRuneEffect, describeRuneRange } from './hudView';

interface CardRow {
  id: string;
  runa: Runa;
  level: number;
  levels: number[];
  cost: number;
}

/** Card da runa/magia selecionada: escolhe o nível (1-5) antes de conjurar. */
export function HudRuneCard() {
  const state = useGameState();
  const commands = useGameCommands();

  if (!state || !commands || !state.activeAbilityId) return null;

  const abilityId = state.activeAbilityId;
  let title: string;
  let baseIds: string[];

  if (abilityId.startsWith('spell:')) {
    const spell = state.availableSpells.find(
      (entry) => entry.id === abilityId.slice(6),
    );
    if (!spell) return null;
    title = spell.name;
    baseIds = [...new Set(spell.runaIds)];
  } else if (abilityId.startsWith('rune:')) {
    const runa = RUNAS_DATABASE.find((entry) => entry.id === abilityId.slice(5));
    if (!runa) return null;
    title = `Runa ${runa.nome}`;
    baseIds = [runa.id];
  } else {
    return null;
  }

  const rows: CardRow[] = baseIds
    .map((id) => {
      const level = getSelectedRuneLevel(id, state.runeLevels);
      const runa = resolveRunaEntry(id, level);
      if (!runa) return null;
      return {
        id,
        runa,
        level,
        levels: getRunaLevels(id).filter((value) => value <= MAX_UNLOCKED_RUNE_LEVEL),
        cost: getRunePmCost(runa),
      };
    })
    .filter((row): row is CardRow => Boolean(row));

  if (rows.length === 0) return null;

  const titleColor = RUNE_CIRCLE_TEXT[rows[0].runa.circulo];
  const totalCost = rows.reduce((sum, row) => sum + row.cost, 0);
  const pmRestante = Math.max(0, state.player.pm - totalCost);
  const magicDice = state.player.attribute + state.player.magicBonus;
  const selfCast = rows.every(
    (row) => row.runa.circulo === 'Reforço' || row.runa.nome === 'Cura',
  );
  const canChoose =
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
            1 PA • {totalCost} PM • restam {pmRestante} PM • Limiar Arcano +
            {totalCost}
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
        {rows.map((row) => {
          const otherCost = totalCost - row.cost;
          return (
            <div
              key={row.id}
              className="rounded-lg border border-l-2 border-slate-800 bg-slate-950/70 px-[1vmin] py-[0.7vmin]"
              style={{ borderLeftColor: `rgb(${RUNE_CIRCLE_RGB[row.runa.circulo]})` }}
            >
              <div className="flex flex-wrap items-center gap-[1vmin]">
                <span
                  className="w-[3vmin] text-center text-[length:var(--hud-icon-sm)]"
                  aria-hidden="true"
                >
                  {row.runa.simbolo}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[length:var(--hud-sm)] font-semibold text-slate-100">
                    {row.runa.nome} — N{row.level}
                    <span
                      className="ml-[1vmin] text-[length:var(--hud-xs)] font-semibold uppercase"
                      style={{ color: RUNE_CIRCLE_TEXT[row.runa.circulo] }}
                    >
                      {row.runa.circulo}
                    </span>
                  </p>
                  <p className="text-[length:var(--hud-sm)] text-slate-500">
                    {describeRuneEffect(row.runa)} • {describeRuneRange(row.runa)}
                  </p>
                </div>
                <span className="text-[length:var(--hud-sm)] font-mono text-indigo-200">
                  {row.cost} PM
                </span>
              </div>

              <div className="mt-[0.6vmin] flex flex-wrap gap-[0.4vmin]" role="group" aria-label={`Nível de ${row.runa.nome}`}>
                {[1, 2, 3, 4, 5, 6, 7].map((level) => {
                  const published = level <= 5 && row.levels.includes(level);
                  const locked = level > MAX_UNLOCKED_RUNE_LEVEL;
                  const affordable =
                    state.player.pm >=
                    otherCost + getRunePmCost(resolveRunaEntry(row.id, level) ?? row.runa);
                  return (
                    <button
                      key={level}
                      type="button"
                      aria-label={`Nível ${level}${locked ? ' bloqueado' : ''}`}
                      aria-pressed={row.level === level}
                      disabled={!canChoose || locked || !published || !affordable}
                      title={locked ? 'Níveis 6-7 exigem condição Severa/Extrema/Absoluta' : undefined}
                      onClick={() => commands.setRuneLevel(row.id, level)}
                      className={`h-[3vmin] min-w-[3vmin] rounded border px-[0.5vmin] text-[length:var(--hud-sm)] font-bold ${
                        row.level === level
                          ? 'border-indigo-400 bg-indigo-500/25 text-indigo-100'
                          : 'border-slate-700 text-slate-300 hover:border-indigo-500/60'
                      } disabled:cursor-not-allowed disabled:opacity-30`}
                    >
                      {locked ? '🔒' : `N${level}`}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-[1vmin] text-[length:var(--hud-sm)] leading-snug text-slate-300">
        O custo é o nível escolhido ({magicDice}d6 de magia base); trocar de nível
        troca os efeitos da runa. Níveis 6-7 ficam travados até regras de condição.
      </p>
      <p className="mt-[0.5vmin] text-[length:var(--hud-sm)] font-semibold text-indigo-300">
        {selfCast
          ? 'Clique no seu próprio tile para aplicar.'
          : 'Clique em um inimigo vivo para conjurar.'}{' '}
        Os PM só são gastos no clique.
      </p>
    </section>
  );
}
