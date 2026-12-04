'use client';

import { useEffect, useRef, useState } from 'react';

import { describeEnemySecret } from '@/game/combat/analysis';
import { chebyshevDistance } from '@/game/isoMath';
import { planJump } from '@/game/jump';
import { describeMapFeature, windowCrossing } from '@/game/mapFeatures';
import { heightLabel, planVerticalMove } from '@/game/verticality';
import { useGameCommands, useGameState } from '@/state/gameStore';

import { HudManeuverList } from './HudManeuverList';
import {
  getGrupoManobras,
  getManobrasDoGrupo,
  MANOBRA_QUICK_GROUPS,
} from './manobrasView';

type Section = 'root' | 'manobras' | 'inspecionar';

/** Card aberto pelo botão direito sobre um tile do tabuleiro. */
export function HudContextMenu() {
  const state = useGameState();
  const commands = useGameCommands();
  const [section, setSection] = useState<Section>('root');
  const [groupId, setGroupId] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      // O botão direito abre o card; outros cliques fora dele o fecham.
      if (event.button === 2) return;
      const target = event.target;
      if (target instanceof Node && cardRef.current?.contains(target)) return;
      commands?.closeContextMenu();
    }
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [commands]);

  const contextTarget = state?.contextTarget;
  if (!contextTarget || state?.phase !== 'PLAYER_TURN') return null;

  const enemy = state.enemies.find((entry) => entry.id === contextTarget.enemyId);
  const feature = state.mapFeatures.find(
    (entry) => entry.id === contextTarget.featureId && !entry.destroyed,
  );
  const revealed = enemy ? (state.revealedSecrets[enemy.id] ?? []) : [];
  const canSpendPa = state.player.pa >= 1;
  const canUseMinorAction = (state.player.minorActionsLeft ?? 0) > 0 || canSpendPa;
  const windowExit = feature && state.playerPos
    ? windowCrossing(
        feature,
        state.playerPos,
        state.gridCols && state.gridRows
          ? { cols: state.gridCols, rows: state.gridRows }
          : undefined,
      )
    : null;
  const flipX = contextTarget.xRatio > 0.68;
  const activeGroup = groupId ? getGrupoManobras(groupId) : null;
  const tileElevation = contextTarget.elevation ?? 0;
  const verticalPlan = planVerticalMove(
    state.playerElevation ?? 0,
    tileElevation,
    { climbable: contextTarget.climbable ?? false },
  );
  const verticalAdjacent = Boolean(
    state.playerPos &&
      chebyshevDistance(state.playerPos, contextTarget.tile) === 1,
  );
  const carriedCrateId = state.carriedStructureId ?? null;
  const carriedCrate = carriedCrateId
    ? state.mapFeatures.find((entry) => entry.id === carriedCrateId && !entry.destroyed) ?? null
    : null;
  const carryingThisCrate = Boolean(feature && carriedCrateId === feature.id);
  const targetingCarriedCrate = Boolean(
    carriedCrate &&
      contextTarget.tile.col === carriedCrate.col &&
      contextTarget.tile.row === carriedCrate.row,
  );
  const adjacentToFeature = Boolean(
    feature &&
      state.playerPos &&
      chebyshevDistance(state.playerPos, feature) === 1,
  );
  const containerItems = feature?.items?.length ?? 0;
  const jumpPlan = state.playerPos
    ? planJump({
        from: state.playerPos,
        to: contextTarget.tile,
        movementTilesPerPa: state.movementTilesPerPa,
        elevationFrom: state.playerElevation ?? 0,
        elevationTo: tileElevation,
        contestEnemy: Boolean(enemy),
      })
    : null;

  function goTo(next: Section) {
    setSection(next);
    setGroupId(null);
  }

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label="Ações sobre o alvo"
      onContextMenu={(event) => event.preventDefault()}
      style={{
        left: `${contextTarget.xRatio * 100}%`,
        // Card sempre acima da base de ações, nunca sobre os botões de PA.
        bottom: '26.5vmin',
      }}
      // z-45: acima da base (z-40), abaixo do prompt de reação (z-50).
      className={`pointer-events-auto absolute z-[45] w-[min(17rem,30vw,calc(100%-2vmin))] hud-panel p-[1vmin] ${
        flipX ? '-translate-x-full' : 'translate-x-[1vmin]'
      }`}
    >
      <div className="mb-[1vmin] flex items-center justify-between gap-[1vmin] border-b border-slate-800 pb-[1vmin]">
        <div className="min-w-0">
          <p className="text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-slate-300">
            {section === 'root'
              ? 'Ações sobre o alvo'
              : activeGroup
                ? activeGroup.label
                : section === 'manobras'
                  ? 'Usar manobras'
                  : 'Inspecionar'}
          </p>
          <p className="truncate text-[length:var(--hud-sm)] text-slate-500">
            {enemy
              ? enemy.name
              : feature
                ? `${describeMapFeature(feature)} · ${feature.hp}/${feature.maxHp} PV · RD ${feature.rd}`
                : `Tile ${contextTarget.tile.col},${contextTarget.tile.row} · ${heightLabel(tileElevation)}`}
          </p>
        </div>
        <button
          type="button"
          aria-label="Fechar menu de ações"
          onClick={(event) => {
            commands?.closeContextMenu();
            event.currentTarget.blur();
          }}
          className="rounded px-1.5 text-[length:var(--hud-sm)] leading-none text-slate-500 hover:bg-slate-800 hover:text-slate-200"
        >
          ×
        </button>
      </div>

      <div className="max-h-[min(12rem,35vmin)] space-y-[0.5vmin] overflow-y-auto pr-[0.3vmin]">
        {section === 'root' && (
          <>
            <MenuButton
              icon="⚔"
              title="Atacar"
              detail="1 PA • corpo a corpo (8 dirs)"
              disabled={!enemy || !canSpendPa}
              onClick={() => {
                if (!enemy) return;
                commands?.attackEnemy(enemy.id);
                commands?.closeContextMenu();
              }}
            />
            {feature && (
              <>
                {(feature.kind === 'door' || feature.kind === 'window') && (
                  <MenuButton
                    icon={feature.open ? '▣' : '▢'}
                    title={`${feature.open ? 'Fechar' : 'Abrir'} ${feature.kind === 'door' ? 'porta' : 'janela'}`}
                    detail={`Ação menor • ${describeMapFeature(feature)} • ${feature.hp}/${feature.maxHp} PV • RD ${feature.rd}`}
                    disabled={!canUseMinorAction}
                    onClick={() => {
                      commands?.useMinorAction(feature.kind, contextTarget.tile);
                      commands?.closeContextMenu();
                    }}
                  />
                )}
                {feature.kind === 'window' && feature.open && (
                  <MenuButton
                    icon="⇹"
                    title="Escalar janela"
                    detail={windowExit ? '1 PA • sem teste • atravessa' : 'Fique ao lado da janela'}
                    disabled={!windowExit || !canSpendPa}
                    onClick={() => {
                      if (!windowExit) return;
                      commands?.climbWindow(contextTarget.tile);
                      commands?.closeContextMenu();
                    }}
                  />
                )}
                <MenuButton
                  icon="⛏"
                  title="Atacar estrutura"
                  detail={`1 PA • ${feature.hp}/${feature.maxHp} PV • RD ${feature.rd}${
                    feature.resilience ? ` • resiliência ${feature.resilience}` : ''
                  }`}
                  disabled={!canSpendPa}
                  onClick={() => {
                    commands?.attackMapFeature(feature.id);
                    commands?.closeContextMenu();
                  }}
                />
                {feature.kind === 'crate' && !carryingThisCrate && (
                  <MenuButton
                    icon="✋"
                    title="Agarrar caixote"
                    detail={
                      adjacentToFeature
                        ? '1 PA • sem dano enquanto carregado'
                        : 'Fique adjacente ao caixote'
                    }
                    disabled={
                      !adjacentToFeature || !canSpendPa || Boolean(carriedCrateId)
                    }
                    onClick={() => {
                      commands?.grabStructure(feature.id);
                      commands?.closeContextMenu();
                    }}
                  />
                )}
                {(feature.kind === 'chest' || feature.kind === 'barrel') && (
                  <MenuButton
                    icon="⌸"
                    title="Esvaziar contêiner"
                    detail={
                      containerItems > 0
                        ? `${containerItems}/${feature.capacity ?? 0} slot(s) • itens caem no chão`
                        : 'Contêiner vazio'
                    }
                    disabled={containerItems === 0}
                    onClick={() => {
                      commands?.emptyStructure(feature.id);
                      commands?.closeContextMenu();
                    }}
                  />
                )}
              </>
            )}
            {carriedCrateId && (
              <>
                <MenuButton
                  icon="↔"
                  title="Reposicionar caixote"
                  detail={
                    targetingCarriedCrate
                      ? 'Escolha um tile de destino diferente do caixote'
                      : 'Sem dano • move para o tile apontado'
                  }
                  disabled={targetingCarriedCrate}
                  onClick={() => {
                    commands?.repositionStructure(contextTarget.tile);
                    commands?.closeContextMenu();
                  }}
                />
                <MenuButton
                  icon="➶"
                  title="Arremessar caixote"
                  detail={
                    targetingCarriedCrate
                      ? 'Escolha um tile de destino diferente do caixote'
                      : '1 PA • caixote e alvo sofrem impacto'
                  }
                  disabled={!canSpendPa || targetingCarriedCrate}
                  onClick={() => {
                    commands?.throwStructure(contextTarget.tile);
                    commands?.closeContextMenu();
                  }}
                />
              </>
            )}
            <MenuButton
              icon="⇧"
              title={verticalPlan?.label ?? 'Verticalidade'}
              detail={
                verticalPlan
                  ? `${verticalPlan.paCost} PA • ${
                      verticalPlan.difficulty > 0
                        ? `DC ${verticalPlan.difficulty} (FOR + Atletismo)`
                        : 'sem teste'
                    }`
                  : 'Sem elevação acessível a partir daqui'
              }
              disabled={
                !verticalPlan ||
                !verticalAdjacent ||
                state.player.pa < verticalPlan.paCost
              }
              onClick={() => {
                if (!verticalPlan || !verticalAdjacent) return;
                commands?.verticalMove(contextTarget.tile);
                commands?.closeContextMenu();
              }}
            />
            <MenuButton
              icon="↗"
              title={enemy ? 'Pular sobre' : 'Pular até aqui'}
              detail={
                jumpPlan?.valid
                  ? `1 PA • ${jumpPlan.distance} espaço(s)${
                      enemy ? ' • disputa FOR + DES' : ''
                    }`
                  : (jumpPlan?.reason ?? 'Pulo indisponível')
              }
              disabled={!jumpPlan?.valid || state.player.pa < 1}
              onClick={() => {
                if (!jumpPlan?.valid) return;
                commands?.jumpTo(contextTarget.tile);
                commands?.closeContextMenu();
              }}
            />
            <MenuButton
              icon="◈"
              title="Usar manobras"
              detail="Ações, reações e perícias"
              onClick={() => goTo('manobras')}
            />
            <MenuButton
              icon="⌕"
              title="Inspecionar"
              detail={enemy ? 'Analisar criatura • 1 PA' : 'Sem criatura neste tile'}
              onClick={() => goTo('inspecionar')}
            />
          </>
        )}

        {section === 'manobras' && (
          <div className="space-y-1">
            {activeGroup ? (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    setGroupId(null);
                    event.currentTarget.blur();
                  }}
                  className="w-full rounded border border-slate-800 px-2 py-1 text-[length:var(--hud-sm)] font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200"
                >
                  ‹ Todas as manobras
                </button>
                <HudManeuverList
                  entries={getManobrasDoGrupo(activeGroup.id)}
                  state={state}
                  commands={commands}
                  targetEnemyId={enemy?.id}
                  compact
                  onUsed={() => commands?.closeContextMenu()}
                />
              </>
            ) : (
              <>
                {MANOBRA_QUICK_GROUPS.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    aria-haspopup="dialog"
                    onClick={(event) => {
                      setGroupId(group.id);
                      event.currentTarget.blur();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-1.5 text-left text-[length:var(--hud-sm)] outline-none transition hover:border-amber-400/60 hover:bg-amber-400/10 focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <span aria-hidden="true">{group.icon}</span>
                    <span className="flex-1">{group.label}</span>
                    <span className="font-mono text-[length:var(--hud-xs)] text-slate-500">
                      {getManobrasDoGrupo(group.id).length}
                    </span>
                  </button>
                ))}
                <BackButton onClick={() => goTo('root')} />
              </>
            )}
          </div>
        )}

        {section === 'inspecionar' && (
          <div className="space-y-2">
            {!enemy ? (
              <p className="text-[length:var(--hud-sm)] text-slate-500">
                Não há criatura neste tile para analisar.
              </p>
            ) : (
              <>
                <div>
                  <p className="mb-1 text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-slate-400">
                    Analisar criatura
                  </p>
                  <p className="text-[length:var(--hud-sm)] leading-snug text-slate-500">
                    1 PA • Natureza/Ocultismo/Religião • cada acerto revela 1 informação.
                  </p>
                  <button
                    type="button"
                    disabled={!canSpendPa}
                    onClick={(event) => {
                      commands?.analyzeEnemy(enemy.id);
                      commands?.closeContextMenu();
                      event.currentTarget.blur();
                    }}
                    className="mt-2 w-full rounded-lg border border-sky-500/60 bg-sky-500/15 px-2 py-1.5 text-[length:var(--hud-sm)] font-bold text-sky-200 hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Usar análise · 1 PA
                  </button>
                </div>

                <div className="border-t border-slate-800 pt-2">
                  <p className="mb-1 text-[length:var(--hud-sm)] font-bold uppercase tracking-wide text-slate-400">
                    Informações conhecidas
                  </p>
                  {revealed.length === 0 ? (
                    <p className="text-[length:var(--hud-sm)] text-slate-600">
                      Nenhuma informação revelada ainda.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {revealed.map((kind) => (
                        <li
                          key={kind}
                          className="rounded border border-slate-800 bg-slate-900/60 px-1.5 py-1 text-[length:var(--hud-sm)] leading-snug text-slate-300"
                        >
                          {describeEnemySecret(enemy, kind)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
            <BackButton onClick={() => goTo('root')} />
          </div>
        )}
      </div>
    </div>
  );
}

function MenuButton({
  icon,
  title,
  detail,
  disabled = false,
  onClick,
}: {
  icon: string;
  title: string;
  detail: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(event) => {
        onClick();
        event.currentTarget.blur();
      }}
      className="flex w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-2 text-left outline-none transition hover:border-slate-600 hover:bg-slate-800/70 focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span aria-hidden="true" className="text-[length:var(--hud-sm)]">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[length:var(--hud-sm)] font-bold text-slate-200">{title}</span>
        <span className="block truncate text-[length:var(--hud-xs)] text-slate-500">{detail}</span>
      </span>
      <span aria-hidden="true" className="text-slate-600">
        ›
      </span>
    </button>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        onClick();
        event.currentTarget.blur();
      }}
      className="w-full rounded-lg border border-slate-800 px-2 py-1 text-[length:var(--hud-sm)] font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200"
    >
      ‹ Voltar
    </button>
  );
}
