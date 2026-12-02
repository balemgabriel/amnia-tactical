import { PERFECTIONIST_IMPETUS } from '@/game/impetus';
import type { ImportedCharacterLoadout } from '@/types/characterImport';
import type { PlayerStats } from '@/types/game';

/** Loadout inicial do playtest puxado diretamente do RUNAS_DATABASE. */
export const PLAYTEST_RUNA_IDS = [
  'elemento_fogo_n2',
  'elemento_gelo_n2',
  'reforco_forca_n2',
  'miscelaneas_cura_n2',
] as const;

export const DEFAULT_PLAYER_STATS: PlayerStats = {
  name: 'Arcanista',
  // Placeholder com Vontade-chave: SAVE DC já inclui o +1 do atributo-chave.
  keyAttribute: 'vontade',
  saveDc: 3,
  pv: 20,
  maxPv: 20,
  pm: 12,
  maxPm: 12,
  pa: 4,
  maxPa: 4,
  arcaneHeat: 0,
  arcaneLimit: 7,
  overloaded: false,
  magicLocked: false,
  keyAttributeValue: 1,
  arcanismo: 0,
  impetus: PERFECTIONIST_IMPETUS.spaces,
  maxImpetus: PERFECTIONIST_IMPETUS.spaces,
  attribute: 4,
  forca: 4,
  carisma: 3,
  inteligencia: 3,
  // VON 1 + Vontade-chave (+1) + base = SAVE DC 3, coerente com `saveDc`.
  vontade: 1,
  destreza: 2,
  attackBonus: 2,
  magicBonus: 3,
  combatSkillId: 'armas-brancas',
  combatSkillNome: 'Armas Brancas',
  combatAttributeDice: 4,
  combatSkillDice: 0,
  combatSpecializationDice: 0,
  defenseDice: 5,
  exhausted: false,
  forcaBuffDice: 0,
};

/** Cópia fresca do loadout padrão; nunca compartilha objetos com a cena. */
export function createDefaultLoadout(): ImportedCharacterLoadout {
  const stats: PlayerStats = {
    ...DEFAULT_PLAYER_STATS,
    restBonuses: {},
    runeBonusDice: {},
  };
  return {
    stats,
    runaIds: [...PLAYTEST_RUNA_IDS],
    spells: [],
    abilities: [],
    movementTilesPerPa: Math.max(1, stats.destreza + 1),
    suppressionRecovery: 2 + stats.magicBonus,
    skills: { 'armas-brancas': stats.combatSkillDice },
    specializations: [],
    metadata: {
      sourceName: 'Playtest padrão',
      sheetVersion: 0,
      rulesVersion: 'tactical',
      channelingLevel: 1,
      xpEarned: 0,
      equipment: [],
    },
    warnings: [],
  };
}
