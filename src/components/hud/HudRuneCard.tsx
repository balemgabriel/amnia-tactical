'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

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
import {
  describeSpellForm,
  describeSpellReach,
  getFormPmCost,
  getSpellPmCost,
  SPELL_FORMS,
  SPELL_FORM_LABEL,
} from '@/game/spellCreation';
import { useGameCommands, useGameState } from '@/state/gameStore';

import { describeRuneEffect, describeRuneRange } from './hudView';

interface CardRow {
  id: string;
  runa: Runa;
  level: number;
  levels: number[];
  cost: number;
}

const CARD_OFFSET_KEY = 'amnia:hud-rune-card-offset';
const VISIBLE_MARGIN_PX = 48;

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  baseLeft: number;
  baseTop: number;
  width: number;
  height: number;
}

function clampAxis(value: number, min: number, max: number) {
  return min > max ? (min + max) / 2 : Math.max(min, Math.min(max, value));
}

function clampOffset(current: DragState, x: number, y: number) {
  return {
    x: clampAxis(
      x,
      VISIBLE_MARGIN_PX - current.width - current.baseLeft,
      window.innerWidth - VISIBLE_MARGIN_PX - current.baseLeft,
    ),
    y: clampAxis(
      y,
      VISIBLE_MARGIN_PX - current.height - current.baseTop,
      window.innerHeight - VISIBLE_MARGIN_PX - current.baseTop,
    ),
  };
}

/**
 * Card da runa/magia selecionada: escolhe o nível (1-5) antes de conjurar.
 * O cabeçalho arrasta o card para qualquer lugar da tela; a posição é lembrada
 * em localStorage para liberar a visão do tabuleiro nas próximas conjurações.
 */
export function HudRuneCard() {
  const state = useGameState();
  const commands = useGameCommands();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [positionLoaded, setPositionLoaded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CARD_OFFSET_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (
        parsed &&
        typeof parsed.x === 'number' &&
        Number.isFinite(parsed.x) &&
        typeof parsed.y === 'number' &&
        Number.isFinite(parsed.y)
      ) {
        setOffset({ x: parsed.x, y: parsed.y });
      }
    } catch {
      // Preferência não crítica: mantém a posição padrão.
    }
    setPositionLoaded(true);
  }, []);

  useEffect(() => {
    if (!positionLoaded) return;
    try {
      window.localStorage.setItem(CARD_OFFSET_KEY, JSON.stringify(offset));
    } catch {
      // Preferência não crítica: segue sem persistir.
    }
  }, [offset, positionLoaded]);

  useEffect(() => {
    function handleResize() {
      const card = cardRef.current;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const snapshot: DragState = {
        pointerId: -1,
        startX: 0,
        startY: 0,
        originX: 0,
        originY: 0,
        baseLeft: rect.left,
        baseTop: rect.top,
        width: rect.width,
        height: rect.height,
      };
      // `rect` já inclui o offset atual; subtraia-o para obter a base.
      setOffset((current) =>
        clampOffset(
          { ...snapshot, baseLeft: rect.left - current.x, baseTop: rect.top - current.y },
          current.x,
          current.y,
        ),
      );
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
      baseLeft: rect.left - offset.x,
      baseTop: rect.top - offset.y,
      width: rect.width,
      height: rect.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function moveDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    event.preventDefault();
    setOffset(
      clampOffset(
        current,
        current.originX + event.clientX - current.startX,
        current.originY + event.clientY - current.startY,
      ),
    );
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  const dragHandlers = {
    onPointerDown: startDrag,
    onPointerMove: moveDrag,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
  };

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
  const draft = state.spellDraft ?? {
    form: 'toque' as const,
    size: null,
    sizeCap: Math.max(1, state.player.keyAttributeValue),
  };
  const runeCost = rows.reduce((sum, row) => sum + row.cost, 0);
  const formCost = getFormPmCost(draft.form);
  const totalCost = getSpellPmCost(runeCost, draft.form);
  const pmRestante = Math.max(0, state.player.pm - totalCost);
  const magicDice = state.player.attribute + state.player.magicBonus;
  const selfCast = rows.every(
    (row) => row.runa.circulo === 'Reforço' || row.runa.nome === 'Cura',
  );
  const canPlan = state.phase === 'PLAYER_TURN' && !state.player.magicLocked;
  const canChoose = canPlan && state.player.pa >= 1;

  return (
    <section
      ref={cardRef}
      aria-label={`Card de ${title}`}
      className={`hud-panel hud-panel-arcane pointer-events-auto max-h-[70vh] w-full max-w-[min(30rem,calc(100vw-2rem))] overflow-y-auto p-[0.9vmin] ${dragging ? 'z-50 select-none' : ''}`}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: dragging ? 'none' : undefined,
      }}
    >
      <div
        {...dragHandlers}
        title="Arraste pelo cabeçalho para mover o card"
        className="flex flex-wrap items-start justify-between gap-[0.7vmin] cursor-grab touch-none active:cursor-grabbing"
      >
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
        <div className="flex items-center gap-[0.4vmin]">
          <button
            type="button"
            onClick={() => setOffset({ x: 0, y: 0 })}
            title="Voltar à posição padrão"
            aria-label="Voltar à posição padrão do card"
            className="rounded border border-slate-700 px-[0.5vmin] py-[0.4vmin] text-[length:var(--hud-sm)] font-semibold text-slate-400 hover:border-slate-500 hover:text-slate-200"
          >
            ↺
          </button>
          <button
            type="button"
            onClick={() => commands.clearAbility()}
            className="rounded border border-slate-700 px-[1vmin] py-[0.4vmin] text-[length:var(--hud-sm)] font-semibold text-slate-400 hover:border-slate-500 hover:text-slate-200"
          >
            Fechar (Esc)
          </button>
        </div>
      </div>

      <div className="mt-[0.7vmin] space-y-[0.5vmin]">
        {rows.map((row) => {
          const otherCost = totalCost - row.cost;
          return (
            <div
              key={row.id}
              className="rounded-lg border border-l-2 border-slate-800 bg-slate-950/70 px-[0.8vmin] py-[0.5vmin]"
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

              <div className="mt-[0.4vmin] flex flex-wrap gap-[0.3vmin]" role="group" aria-label={`Nível de ${row.runa.nome}`}>
                {[1, 2, 3, 4, 5, 6, 7].map((level) => {
                  const published = level <= 5 && row.levels.includes(level);
                  const locked = level > MAX_UNLOCKED_RUNE_LEVEL;
                  const affordable =
                    state.player.pm >=
                    otherCost +
                      formCost +
                      getRunePmCost(resolveRunaEntry(row.id, level) ?? row.runa);
                  return (
                    <button
                      key={level}
                      type="button"
                      aria-label={`Nível ${level}${locked ? ' bloqueado' : ''}`}
                      aria-pressed={row.level === level}
                      disabled={!canChoose || locked || !published || !affordable}
                      title={locked ? 'Níveis 6-7 exigem condição Severa/Extrema/Absoluta' : undefined}
                      onClick={() => commands.setRuneLevel(row.id, level)}
                      className={`h-[2.4vmin] min-w-[2.4vmin] rounded border px-[0.4vmin] text-[length:var(--hud-xs)] font-bold ${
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

      <div className="mt-[0.7vmin] rounded-lg border border-slate-800 bg-slate-950/70 px-[0.8vmin] py-[0.5vmin]">
        <div className="flex flex-wrap items-center justify-between gap-[0.4vmin]">
          <p className="text-[length:var(--hud-sm)] font-semibold text-slate-200">
            Forma de ataque
          </p>
          <p className="text-[length:var(--hud-xs)] text-slate-500">
            Custos fixos por forma; o tamanho não muda o PM.
          </p>
        </div>
        <div
          className="mt-[0.4vmin] flex flex-wrap gap-[0.3vmin]"
          role="group"
          aria-label="Forma de ataque"
        >
          {SPELL_FORMS.map((form) => {
            const selected = draft.form === form;
            return (
              <button
                key={form}
                type="button"
                aria-pressed={selected}
                title={describeSpellForm(form)}
                disabled={!canPlan}
                onClick={() => commands.setSpellForm(form)}
                className={`rounded border px-[0.5vmin] py-[0.25vmin] text-[length:var(--hud-xs)] font-semibold ${
                  selected
                    ? 'border-indigo-400 bg-indigo-500/25 text-indigo-100'
                    : 'border-slate-700 text-slate-300 hover:border-indigo-500/60'
                } disabled:cursor-not-allowed disabled:opacity-30`}
              >
                {SPELL_FORM_LABEL[form]}{' '}
                <span className="font-mono text-[length:var(--hud-xs)] text-indigo-200">
                  +{getFormPmCost(form)}
                </span>
              </button>
            );
          })}
        </div>

        {draft.form !== 'toque' ? (
          <div className="mt-[0.4vmin] flex flex-wrap items-center gap-[0.4vmin]">
            <span className="text-[length:var(--hud-xs)] text-slate-300">
              Tamanho/alcance: {draft.size ?? 1} / {draft.sizeCap} espaços
            </span>
            <div className="flex items-center gap-[0.25vmin]" role="group" aria-label="Tamanho da magia">
              <button
                type="button"
                aria-label="Diminuir tamanho"
                disabled={!canPlan || (draft.size ?? 1) <= 1}
                onClick={() => commands.setSpellSize((draft.size ?? 1) - 1)}
                className="h-[2.2vmin] min-w-[2.2vmin] rounded border border-slate-700 text-[length:var(--hud-xs)] font-bold text-slate-200 hover:border-indigo-500/60 disabled:cursor-not-allowed disabled:opacity-30"
              >
                −
              </button>
              <button
                type="button"
                aria-label="Aumentar tamanho"
                disabled={!canPlan || (draft.size ?? 1) >= draft.sizeCap}
                onClick={() => commands.setSpellSize((draft.size ?? 1) + 1)}
                className="h-[2.2vmin] min-w-[2.2vmin] rounded border border-slate-700 text-[length:var(--hud-xs)] font-bold text-slate-200 hover:border-indigo-500/60 disabled:cursor-not-allowed disabled:opacity-30"
              >
                +
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-[0.6vmin] text-[length:var(--hud-xs)] text-slate-500">
            Toque não possui tamanho/alcance.
          </p>
        )}

        <button
          type="button"
          disabled={!canPlan}
          onClick={() => commands.createSpell()}
          className="mt-[0.6vmin] rounded border border-indigo-500/70 bg-indigo-500/15 px-[0.8vmin] py-[0.35vmin] text-[length:var(--hud-sm)] font-semibold text-indigo-100 hover:bg-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-30"
        >
          Salvar magia
        </button>
      </div>

      <p className="mt-[0.6vmin] text-[length:var(--hud-xs)] leading-snug text-slate-400">
        {runeCost} PM de runas + {formCost} PM de forma = {totalCost} PM •{' '}
        {magicDice}d6 de magia base.
      </p>
      <p className="mt-[0.3vmin] text-[length:var(--hud-xs)] font-semibold text-indigo-300">
        {selfCast
          ? 'Clique no seu próprio tile para aplicar.'
          : `Clique em um inimigo no alcance: ${describeSpellReach(draft.form, draft.size)}.`}{' '}
        Os PM só são gastos no clique.
      </p>
    </section>
  );
}
