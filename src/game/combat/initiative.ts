import type {
  CombatEnemyState,
  InitiativeActor,
  InitiativeCard,
  InitiativeEntry,
} from '@/types/combat';

const SUITS: InitiativeCard['suit'][] = ['ESPADAS', 'COPAS', 'OUROS', 'PAUS'];
const FACE_LABELS: Record<number, string> = {
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

/** Ás é a carta mais alta (14), depois Rei (13) até 2. */
export function cardLabel(value: number): string {
  return FACE_LABELS[value] ?? String(value);
}

export function buildDeck(includeJokers = true): InitiativeCard[] {
  const cards: InitiativeCard[] = [];
  for (const suit of SUITS) {
    for (let value = 2; value <= 14; value += 1) {
      cards.push({
        id: `${suit}-${value}`,
        label: cardLabel(value),
        rank: value,
        suit,
        joker: false,
      });
    }
  }
  if (includeJokers) {
    cards.push({ id: 'JOKER-1', label: 'JOKER', rank: 15, suit: 'JOKER', joker: true });
    cards.push({ id: 'JOKER-2', label: 'JOKER', rank: 15, suit: 'JOKER', joker: true });
  }
  return cards;
}

/** Inteiro seguro em [0, max): rejeita bytes acima do último múltiplo de `max`. */
function secureIntBelow(max: number): number {
  const limit = Math.floor(256 / max) * max;
  const bytes = new Uint8Array(1);
  do {
    crypto.getRandomValues(bytes);
  } while (bytes[0] >= limit);
  return bytes[0] % max;
}

/** Fisher-Yates com RNG injetável para testes determinísticos. */
export function shuffle<T>(items: readonly T[], rng?: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = rng
      ? Math.min(index, Math.max(0, Math.floor(rng() * (index + 1))))
      : secureIntBelow(index + 1);
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

/**
 * Iniciativa agrupada: MOOK e ROOK viram um bloco cada; ELITE e LENDÁRIO
 * recebem uma carta por indivíduo. Jogadores também recebem uma carta cada.
 */
export function groupInitiativeActors(
  players: readonly { id: string; name: string }[],
  enemies: readonly CombatEnemyState[],
  allies: readonly { id: string; name: string }[] = [],
): InitiativeActor[] {
  const actors: InitiativeActor[] = players.map((player) => ({
    id: `player:${player.id}`,
    kind: 'PLAYER',
    label: player.name,
    entityIds: [player.id],
    icon: '🧙',
  }));

  for (const ally of allies) {
    actors.push({
      id: `ally:${ally.id}`,
      kind: 'ALLY',
      label: ally.name,
      entityIds: [ally.id],
      icon: '🤝',
    });
  }

  const alive = enemies.filter((enemy) => !enemy.defeated);
  const byTier = (tier: 'MOOK' | 'ROOK') =>
    alive.filter((enemy) => enemy.tier === tier);

  for (const tier of ['MOOK', 'ROOK'] as const) {
    const group = byTier(tier);
    if (group.length === 0) continue;
    actors.push({
      id: `${tier.toLowerCase()}:block`,
      kind: tier,
      label: `${tier === 'MOOK' ? 'Capangas' : 'Padrões'} (${group.length})`,
      entityIds: group.map((enemy) => enemy.id),
      icon: tier === 'MOOK' ? '👥' : '🛡️',
      spriteKey: group[0].spriteKey,
    });
  }

  for (const enemy of alive.filter((entry) => entry.tier === 'ELITE' || entry.tier === 'LENDARIO')) {
    actors.push({
      id: `${enemy.tier.toLowerCase()}:${enemy.id}`,
      kind: enemy.tier,
      label: enemy.name,
      entityIds: [enemy.id],
      icon: enemy.tier === 'ELITE' ? '⚔️' : '👑',
      spriteKey: enemy.spriteKey,
    });
  }

  return actors;
}

/** Ordena por valor de carta; Joker vem primeiro mas marca flexibilidade. */
export function orderInitiativeEntries(entries: InitiativeEntry[]): InitiativeEntry[] {
  const suitOrder: Record<InitiativeCard['suit'], number> = {
    JOKER: 0,
    ESPADAS: 1,
    COPAS: 2,
    OUROS: 3,
    PAUS: 4,
  };
  return [...entries].sort((a, b) => {
    if (b.card.rank !== a.card.rank) return b.card.rank - a.card.rank;
    if (suitOrder[a.card.suit] !== suitOrder[b.card.suit]) {
      return suitOrder[a.card.suit] - suitOrder[b.card.suit];
    }
    return a.id.localeCompare(b.id);
  });
}

export function dealInitiative(
  players: readonly { id: string; name: string }[],
  enemies: readonly CombatEnemyState[],
  rng?: () => number,
  allies: readonly { id: string; name: string }[] = [],
): InitiativeEntry[] {
  const actors = groupInitiativeActors(players, enemies, allies);
  const deck = shuffle(buildDeck(true), rng);
  const entries: InitiativeEntry[] = actors.map((actor, index) => {
    const card = deck[index % deck.length];
    return {
      id: `${actor.id}:${card.id}`,
      actor,
      card,
      flexible: card.joker,
      bonusDice: card.joker ? 1 : 0,
    };
  });
  return orderInitiativeEntries(entries);
}

export function getInitiativeBonusDice(entry: InitiativeEntry | null): number {
  return entry?.bonusDice ?? 0;
}

export function isPlayerEntry(entry: InitiativeEntry | null): boolean {
  return entry?.actor.kind === 'PLAYER';
}
