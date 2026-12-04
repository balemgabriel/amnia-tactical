'use client';

import type Phaser from 'phaser';
import { useEffect, useRef } from 'react';

import { useGameStore } from '@/state/gameStore';
import type { ImportedCharacterLoadout } from '@/types/characterImport';
import type { GameCommands } from '@/types/game';
import type { AmniaMapData } from '@/types/map';

/** Mantido como alias para compatibilidade com imports antigos. */
export type GameController = GameCommands;

/**
 * Ponte React ↔ Phaser. Ela não conhece componentes do HUD:
 * apenas publica snapshots no store e registra os comandos da cena.
 */
export function PhaserGame({
  initialLoadout = null,
  trainingMode = false,
  stealthMode = false,
  customMap = null,
}: {
  /** Ficha escolhida no menu; aplicada a cada montagem da cena (StrictMode seguro). */
  initialLoadout?: ImportedCharacterLoadout | null;
  /** Área de treino: obstáculos de escalada e dummies que não atacam e revivem. */
  trainingMode?: boolean;
  /** Área isolada de stealth: sentinelas inertes, cones e ruído. */
  stealthMode?: boolean;
  /** Mapa vindo do editor; substitui o layout de playtest. */
  customMap?: AmniaMapData | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { publishState, registerCommands } = useGameStore();
  const publishStateRef = useRef(publishState);
  const registerCommandsRef = useRef(registerCommands);

  publishStateRef.current = publishState;
  registerCommandsRef.current = registerCommands;

  useEffect(() => {
    let isCancelled = false;
    let game: Phaser.Game | null = null;

    async function initPhaser() {
      const phaserModule = await import('phaser');
      // Phaser 3.80 publica exports nomeados no bundle ESM; alguns bundlers
      // entregam um `default` via interop. Suporta os dois sem mudar regras.
      const PhaserLib =
        (phaserModule as { default?: typeof import('phaser') }).default ??
        phaserModule;
      const { BootScene } = await import('@/game/BootScene');
      const { TacticalScene } = await import('@/game/TacticalScene');

      if (isCancelled || !containerRef.current) return;

      const bootScene = new BootScene();
      const tacticalScene = new TacticalScene((nextState) => {
        publishStateRef.current(nextState);
      });
      // A cena ainda não tem `tweens`/`add`; modo e loadout entram antes do create().
      tacticalScene.setTrainingMode(trainingMode);
      tacticalScene.setStealthMode(stealthMode);
      tacticalScene.setCustomMap(customMap);
      tacticalScene.setInitialLoadout(initialLoadout);

      game = new PhaserLib.Game({
        type: PhaserLib.AUTO,
        parent: containerRef.current,
        width: 860,
        height: 540,
        backgroundColor: '#0e0b08',
        pixelArt: true,
        scale: {
          mode: PhaserLib.Scale.FIT,
          autoCenter: PhaserLib.Scale.CENTER_BOTH,
        },
        scene: [bootScene, tacticalScene],
      });

      const commands: GameCommands = {
        setActionMode: (mode) => tacticalScene.setActionMode(mode),
        verticalMove: (tile) => tacticalScene.verticalMove(tile),
        jumpTo: (tile) => tacticalScene.jumpTo(tile),
        selectRuna: (runaId) => tacticalScene.selectRuna(runaId),
        selectAbility: (abilityId) => tacticalScene.selectAbility(abilityId),
        setRuneLevel: (runaId, level) => tacticalScene.setRuneLevel(runaId, level),
        setSpellForm: (form) => tacticalScene.setSpellForm(form),
        setSpellSize: (size) => tacticalScene.setSpellSize(size),
        createSpell: () => tacticalScene.createSpell(),
        clearAbility: () => tacticalScene.clearAbility(),
        endTurn: () => tacticalScene.endPlayerTurn(),
        suppress: () => tacticalScene.suppress(),
        selectWeakPoint: (point) => tacticalScene.selectWeakPoint(point),
        resolveReaction: (type) => tacticalScene.resolveReaction(type),
        attackEnemy: (enemyId) => tacticalScene.attackEnemy(enemyId),
        analyzeEnemy: (enemyId) => tacticalScene.analyzeEnemy(enemyId),
        rerollFailedDice: () => tacticalScene.rerollFailedDice(),
        confirmDiceRoll: () => tacticalScene.confirmDiceRoll(),
        useClassAbility: () => tacticalScene.useClassAbility(),
        useManeuver: (maneuverId, targetEnemyId) =>
          tacticalScene.useManeuver(maneuverId, targetEnemyId),
        useMinorAction: (actionId, tile) => tacticalScene.useMinorAction(actionId, tile),
        climbWindow: (tile) => tacticalScene.climbWindow(tile),
        attackMapFeature: (featureId) => tacticalScene.attackMapFeature(featureId),
        grabStructure: (featureId) => tacticalScene.grabStructure(featureId),
        repositionStructure: (tile) => tacticalScene.repositionStructure(tile),
        throwStructure: (tile) => tacticalScene.throwStructure(tile),
        emptyStructure: (featureId) => tacticalScene.emptyStructure(featureId),
        setStealthNoise: (level) => tacticalScene.setStealthNoise(level),
        testStealth: () => tacticalScene.testStealth(),
        rotateStealthSentinel: (enemyId) => tacticalScene.rotateStealthSentinel(enemyId),
        useRestAction: (restId) => tacticalScene.useRestAction(restId),
        closeContextMenu: () => tacticalScene.closeContextMenu(),
        resetBattle: () => tacticalScene.resetBattle(),
        applyImportedCharacter: (loadout) =>
          tacticalScene.applyImportedCharacter(loadout),
        selectPartyMember: (id) => tacticalScene.selectPartyMember(id),
      };
      registerCommandsRef.current(commands);
    }

    initPhaser();

    return () => {
      isCancelled = true;
      game?.destroy(true);
      game = null;
    };
  }, [initialLoadout, trainingMode, stealthMode, customMap]);

  return (
    <div
      ref={containerRef}
      className="hud-board absolute inset-0 h-full w-full overflow-hidden bg-slate-950"
    />
  );
}
