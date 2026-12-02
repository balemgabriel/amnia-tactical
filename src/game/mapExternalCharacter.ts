import { getClassAbilityRule, formatClassAbilityCost } from '@/game/classAbilities';
import { PERFECTIONIST_IMPETUS } from '@/game/impetus';
import { spellSaveDc } from '@/game/magicRules';
import type { MagicKeyAttribute } from '@/types/game';
import {
  getPericiaAtributo,
  getPericiaNome,
  normalizeSkillId,
  PERICIAS_COMBATE,
} from '@/data/pericias';
import { RUNAS_DATABASE } from '@/data/runas';
import type {
  ExternalAttributeKey,
  ExternalCharacterSheetSchema,
  ExternalStatModifier,
  ImportedAbilitySummary,
  ImportedCharacterLoadout,
  ImportedEquipmentSummary,
  ImportedSpellRuneSummary,
  ImportedSpellSummary,
  ParsedExternalSheet,
} from '@/types/characterImport';

/** Traços do app externo que alteram estados derivados. */
const TRAIT_MODIFIERS: Record<
  string,
  { statId: string; value: number; source: string }
> = {
  'forca-acima-de-tudo': {
    statId: 'limiar',
    value: -4,
    source: 'Traço racial: Força acima de tudo',
  },
};

/** Estados derivados que o Tactical consegue representar hoje. */
const SUPPORTED_MODIFIER_STATS = new Set([
  'pv',
  'pm',
  'limiar',
  'impeto',
  'pa',
  'saveDc',
  'deslocamentoGrid',
  'deslocamentoMetros',
]);

interface CatalogEntry {
  levels: Map<number, string>;
}

/** Índice `<slug>_n<nível>` do catálogo interno, construído uma única vez. */
const RUNA_CATALOG = new Map<string, CatalogEntry>();
for (const runa of RUNAS_DATABASE) {
  const match = /^(.+)_n([1-7])$/.exec(runa.id);
  if (!match) continue;
  const slug = normalizeRuneSlug(match[1]);
  let entry = RUNA_CATALOG.get(slug);
  if (!entry) {
    entry = { levels: new Map() };
    RUNA_CATALOG.set(slug, entry);
  }
  entry.levels.set(Number(match[2]), runa.id);
}

/**
 * Converte uma ficha já validada em loadout puro para o combate.
 * Nenhuma regra de Phaser/React entra aqui: o resultado pode ser inspecionado
 * e validado antes de ser aplicado à cena.
 */
export function mapExternalSheet(
  input: ParsedExternalSheet | ExternalCharacterSheetSchema,
): ImportedCharacterLoadout {
  const sheet = 'sheet' in input ? input.sheet : input;
  const character = sheet.character;
  const warnings = new Set<string>();

  const attributes = character.attributes;
  const keyValue: number = character.keyAttribute
    ? attributes[character.keyAttribute]
    : 0;
  // O Codex só aceita INT/CAR/VON como atributo-chave de conjuração.
  const magicKeyAttribute: MagicKeyAttribute | null =
    character.keyAttribute === 'carisma' ||
    character.keyAttribute === 'inteligencia' ||
    character.keyAttribute === 'vontade'
      ? character.keyAttribute
      : null;

  const derived = computeDerivedStats(
    attributes,
    character.keyAttribute,
    keyValue,
    magicKeyAttribute,
  );
  const modifierTotals = collectModifierTotals(character.modifiers, warnings);

  for (const trait of [...character.ancestryTraits, ...character.negativeTraits]) {
    const modifier = TRAIT_MODIFIERS[trait];
    if (!modifier) continue;
    modifierTotals[modifier.statId] =
      (modifierTotals[modifier.statId] ?? 0) + modifier.value;
  }

  const maxPv = clamp(derived.pv + (modifierTotals.pv ?? 0), 1);
  const maxPm = clamp(derived.pm + (modifierTotals.pm ?? 0), 0);
  const maxPa = clamp(derived.pa + (modifierTotals.pa ?? 0), 1, 8);
  const arcaneLimit = clamp(derived.limiar + (modifierTotals.limiar ?? 0), 1, 99);
  const saveDc = clamp(derived.saveDc + (modifierTotals.saveDc ?? 0), 1, 99);
  // Regra do Tactical: Mover cobre até 1 + DES espaços por 1 PA.
  const movementTilesPerPa = clamp(1 + attributes.destreza, 1, 8);
  const suppressionRecovery = clamp(2 + keyValue, 2, 99);

  // O Tactical usa um único valor de atributo para testes físicos e mágicos.
  // FOR é a base física; o bônus mágico reconstrói o atributo-chave externo.
  const attribute = attributes.forca;
  const magicBonus =
    keyValue + (character.channelingLevel - 1) - attributes.forca;

  const runaIds: string[] = [];
  const seenRunaIds = new Set<string>();
  const spellRuneSlugs = new Set(
    character.spells.flatMap((spell) =>
      spell.runes.map((rune) => normalizeRuneSlug(rune.runeId)),
    ),
  );

  const addRuna = (
    externalRuneId: string,
    level: number,
    context: string,
  ): string | null => {
    const internalId = resolveRunaId(externalRuneId, level, warnings, context);
    if (!internalId || seenRunaIds.has(internalId)) return internalId;
    seenRunaIds.add(internalId);
    runaIds.push(internalId);
    return internalId;
  };

  const spells: ImportedSpellSummary[] = character.spells.map((spell) => {
    const runas: ImportedSpellRuneSummary[] = spell.runes.map(
      (rune): ImportedSpellRuneSummary => {
        const internalRunaId = addRuna(rune.runeId, rune.level, spell.name);
        return {
          externalRuneId: rune.runeId,
          level: rune.level,
          ...(internalRunaId ? { internalRunaId } : {}),
        };
      },
    );
    const runaIds = runas
      .map((rune) => rune.internalRunaId)
      .filter((id): id is string => Boolean(id));
    const basePmCost = Math.max(
      1,
      runaIds.reduce((sum, id) => {
        const runa = RUNAS_DATABASE.find((entry) => entry.id === id);
        return sum + (runa?.custo_base ?? 0);
      }, 0),
    );

    return { id: spell.id, name: spell.name, runes: runas, runaIds, basePmCost };
  });

  // Runas conocidas sem magia montada entram no nível mínimo; o catálogo
  // decide o nível real quando aquele nível não existe.
  for (const externalRuneId of [
    ...character.knownRunes,
    ...character.autoGrantedRunes,
  ]) {
    if (spellRuneSlugs.has(normalizeRuneSlug(externalRuneId))) continue;
    addRuna(externalRuneId, 1, 'runas conhecidas');
  }

  if (runaIds.length === 0) {
    warnings.add(
      'Nenhuma runa reconhecida: apenas ações básicas estarão disponíveis.',
    );
  }

  const equipment: ImportedEquipmentSummary[] = character.inventory.map(
    (entry) => ({
      id: entry.id,
      itemId: entry.itemId,
      // O catálogo de itens ainda não existe no Tactical; o ID é seguro.
      name: entry.itemId,
      quantity: entry.quantity,
      quality: entry.quality,
      equipped: entry.equipped,
    }),
  );
  const shieldEquipped = character.inventory.some(
    (entry) =>
      entry.equipped &&
      /escudo|shield/i.test(
        `${entry.itemId} ${entry.mods.join(' ')} ${entry.enchants.join(' ')}`,
      ),
  );
  if (shieldEquipped) {
    warnings.add(
      'Escudo equipado: a RD do escudo fica disponível na reação Levantar escudo.',
    );
  }
  if (equipment.length > 0) {
    warnings.add(
      'Itens reconhecidos pelo catálogo da loja entram equipados; os demais ficam como metadados.',
    );
  }
  if (character.modifiers.length > 0 || character.level !== undefined || character.classId || character.ancestryId) {
    warnings.add(
      'Classe, raça, nível e modificadores extras ficam como metadados até existirem regras no Tactical.',
    );
  }

  // Pool de ataque físico: atributo da perícia + nível da perícia
  // + 1d6 por especialização aplicável à arma em uso.
  const skills: Record<string, number> = {};
  for (const [skillId, value] of Object.entries(character.skills)) {
    const id = normalizeSkillId(skillId);
    skills[id] = Math.max(skills[id] ?? 0, value);
  }

  const equippedWeaponText = character.inventory
    .filter((entry) => entry.equipped && !/escudo|shield/i.test(entry.itemId))
    .map((entry) => `${entry.itemId} ${entry.mods.join(' ')} ${entry.enchants.join(' ')}`)
    .join(' ')
    .toLocaleLowerCase('pt-BR');

  const WEAPON_SKILL_PATTERNS: { skillId: string; pattern: RegExp }[] = [
    { skillId: 'precisao', pattern: /arco|besta|crossbow|bow|pistola|rifle|fuzil|gun/i },
    { skillId: 'briga', pattern: /desarmado|unarmed|luva|garra|manopla|briga/i },
    {
      skillId: 'armas-brancas',
      pattern: /espada|sword|adaga|dagger|machado|axe|lança|lanca|clava|mace|lamin/i,
    },
  ];
  const weaponSkillId = WEAPON_SKILL_PATTERNS.find((entry) =>
    entry.pattern.test(equippedWeaponText),
  )?.skillId;
  const combatSkillId =
    weaponSkillId && (skills[weaponSkillId] ?? 0) > 0
      ? weaponSkillId
      : PERICIAS_COMBATE.reduce((best, id) =>
          (skills[id] ?? 0) > (skills[best] ?? 0) ? id : best,
        );

  const atributoPericia = getPericiaAtributo(combatSkillId) ?? 'destreza';
  const combatAttributeDice = attributes[atributoPericia];
  const combatSkillDice = skills[combatSkillId] ?? 0;

  const normalizeToken = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pt-BR');
  const tokens = (value: string) =>
    normalizeToken(value).split(/[^a-z0-9]+/).filter((part) => part.length >= 4);
  const weaponTokens = tokens(equippedWeaponText);
  const combatSpecializationDice = character.specializations.filter((spec) => {
    if (normalizeSkillId(spec.skillId) !== combatSkillId) return false;
    if (weaponTokens.length === 0) return true;
    const specTokens = tokens(spec.name);
    return specTokens.some((part) =>
      weaponTokens.some((weaponPart) => weaponPart.includes(part) || part.includes(weaponPart)),
    );
  }).length;

  warnings.add(
    `Ataque físico: ${getPericiaNome(combatSkillId)} ${combatSkillDice} + ${atributoPericia} ${combatAttributeDice}` +
      `${combatSpecializationDice > 0 ? ` + ${combatSpecializationDice} de especialização` : ''}` +
      ` = ${combatAttributeDice + combatSkillDice + combatSpecializationDice}d6.`,
  );

  // A habilidade central virou ação do combate. Talentos, impulsos e perícias
  // continuam informativos, pois a wiki não define efeito tactical para eles.
  const abilities: ImportedAbilitySummary[] = [];
  const addSheetAbility = (
    id: string | null | undefined,
    source: ImportedAbilitySummary['source'],
    suffix?: string,
  ) => {
    if (!id) return;
    abilities.push({
      id: `${source}:${id}`,
      label: humanizeExternalId(id),
      source,
      description: suffix
        ? `${suffix}. Regras específicas ainda não implementadas no Tactical.`
        : 'Habilidade da ficha externa. Regras específicas ainda não implementadas no Tactical.',
    });
  };

  const classRule = getClassAbilityRule(character.classAbilityId, character.classId);
  if (character.classAbilityId) {
    abilities.push({
      id: `classe:${character.classAbilityId}`,
      label: classRule?.name ?? humanizeExternalId(character.classAbilityId),
      source: 'classe',
      description: classRule
        ? `${formatClassAbilityCost(classRule)}. ${classRule.effect}`
        : 'Habilidade central da ficha externa. Efeito específico ainda não implementado no Tactical.',
    });
  }
  addSheetAbility(character.classTalentId, 'talento');
  addSheetAbility(character.impulseId, 'impulso');
  for (const [skillId, value] of Object.entries(character.skills)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)) {
    addSheetAbility(skillId, 'pericia', `${getPericiaNome(skillId)} nível ${value}`);
  }
  if (abilities.some((ability) => ability.source !== 'classe')) {
    warnings.add(
      'Talentos, impulsos e perícias aparecem como possibilidades; a habilidade central da classe tem efeito no combate.',
    );
  }
  if (!classRule && character.classAbilityId) {
    warnings.add(
      'Habilidade central da wiki não reconhecida pelo Tactical; slot externo permanece informativo.',
    );
  }

  return {
    stats: {
      name: character.name.trim() || 'Personagem importado',
      keyAttribute: magicKeyAttribute,
      saveDc,
      pv: maxPv,
      maxPv,
      // RD base do escudo; usada apenas pela reação Levantar escudo.
      shield: shieldEquipped ? 1 : 0,
      pm: maxPm,
      maxPm,
      pa: maxPa,
      maxPa,
      arcaneHeat: 0,
      arcaneLimit,
      overloaded: false,
      magicLocked: false,
      keyAttributeValue: keyValue,
      arcanismo: skills.arcanismo ?? 0,
      // Variante do placeholder: Ímpeto do Perfeccionista (barra do beta).
      impetus: PERFECTIONIST_IMPETUS.spaces,
      maxImpetus: PERFECTIONIST_IMPETUS.spaces,
      attribute,
      forca: attributes.forca,
      carisma: attributes.carisma,
      inteligencia: attributes.inteligencia,
      vontade: attributes.vontade,
      destreza: attributes.destreza,
      attackBonus: 0,
      magicBonus,
      combatSkillId,
      combatSkillNome: getPericiaNome(combatSkillId),
      combatAttributeDice,
      combatSkillDice,
      combatSpecializationDice,
      defenseDice: Math.max(1, attributes.destreza),
      exhausted: false,
      forcaBuffDice: 0,
    },
    runaIds,
    spells,
    abilities,
    movementTilesPerPa,
    suppressionRecovery,
    skills,
    specializations: character.specializations,
    zigs: character.zigs,
    metadata: {
      sourceName: character.name,
      sheetVersion: sheet.sheetVersion,
      rulesVersion: sheet.rulesVersion,
      ...(character.level === undefined ? {} : { level: character.level }),
      ...(character.classId ? { classId: character.classId } : {}),
      ...(character.classId ? { className: character.classId } : {}),
      ...(character.classAbilityId ? { classAbilityId: character.classAbilityId } : {}),
      ...(character.ancestryId ? { ancestryId: character.ancestryId } : {}),
      ...(character.concept ? { concept: character.concept } : {}),
      ...(character.keyAttribute ? { keyAttribute: character.keyAttribute } : {}),
      channelingLevel: character.channelingLevel,
      ...(character.impulseId ? { impulseId: character.impulseId } : {}),
      xpEarned: character.xpEarned,
      equipment,
    },
    warnings: [...warnings],
  };
}

/** Resolve o slug externo (ex.: `projecao-focal`) para um ID interno com nível. */
export function resolveRunaId(
  externalRuneId: string,
  level: number,
  warnings: Set<string> = new Set(),
  context = 'ficha',
): string | null {
  const slug = normalizeRuneSlug(externalRuneId).replace(/-n[1-7]$/, '');
  const entry = RUNA_CATALOG.get(slug);
  if (!entry) {
    warnings.add(
      `Runa "${externalRuneId}" de ${context} não existe no catálogo e foi ignorada.`,
    );
    return null;
  }

  const wantedLevel = clamp(level, 1, 7);
  const exact = entry.levels.get(wantedLevel);
  if (exact) return exact;

  const nearestLevel = [...entry.levels.keys()].sort(
    (a, b) => Math.abs(a - wantedLevel) - Math.abs(b - wantedLevel) || a - b,
  )[0];
  warnings.add(
    `Runa "${externalRuneId}" nível ${wantedLevel} não existe no catálogo; usando nível ${nearestLevel}.`,
  );
  return entry.levels.get(nearestLevel) ?? null;
}

/** Fórmulas derivadas do app externo (sem modificadores). */
function computeDerivedStats(
  attributes: ExternalCharacterSheetSchema['character']['attributes'],
  keyAttribute: ExternalAttributeKey | null,
  keyValue: number,
  magicKeyAttribute: MagicKeyAttribute | null,
): Record<string, number> {
  return {
    pv: 8 + attributes.forca + attributes.vontade,
    pm: 3 + keyValue,
    limiar: 8 + attributes.vontade + attributes.inteligencia,
    impeto: attributes.vontade + attributes.carisma,
    pa: 4,
    saveDc: spellSaveDc(attributes.vontade, magicKeyAttribute),
    deslocamentoGrid: 1 + attributes.destreza,
    deslocamentoMetros: 3 + attributes.destreza,
    ...(keyAttribute ? { atributoChave: keyValue } : {}),
  };
}

function collectModifierTotals(
  modifiers: ExternalStatModifier[],
  warnings: Set<string>,
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const modifier of modifiers) {
    if (!SUPPORTED_MODIFIER_STATS.has(modifier.statId)) {
      warnings.add(
        `Modificador "${modifier.statId}" (${modifier.source || 'sem origem'}) ainda não é suportado e foi ignorado.`,
      );
      continue;
    }
    totals[modifier.statId] =
      (totals[modifier.statId] ?? 0) + modifier.value;
  }
  return totals;
}

function humanizeExternalId(value: string): string {
  const label = value
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  return label || value;
}

function normalizeRuneSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function clamp(value: number, min: number, max = Number.MAX_SAFE_INTEGER): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}
