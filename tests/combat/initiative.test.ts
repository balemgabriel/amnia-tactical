import { describe, expect, it } from 'vitest';

import {
  buildDeck,
  dealInitiative,
  getInitiativeBonusDice,
  groupInitiativeActors,
  isPlayerEntry,
  orderInitiativeEntries,
  shuffle,
} from '@/game/combat';
import { createEnemyState } from '@/game/combat/enemies';
import type { CombatEnemyState, InitiativeEntry } from '@/types/combat';

function enemy(id: string, tier: CombatEnemyState['tier'], defeated = false): CombatEnemyState {
  return { ...createEnemyState({ id, name: id, tier }), defeated };
}

function seededRng(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

describe('baralho e ordem', () => {
  it('tem 4 naipes de 2 a Ás, com Ás acima do Rei e dois Jokers', () => {
    const deck = buildDeck();
    expect(deck).toHaveLength(54);
    expect(deck.filter((card) => card.joker)).toHaveLength(2);
    expect(deck.filter((card) => card.rank === 14)).toHaveLength(4);
    expect(deck.find((card) => card.rank === 14)?.label).toBe('A');
    expect(deck.find((card) => card.rank === 13)?.label).toBe('K');
    expect(deck.find((card) => card.rank === 11)?.label).toBe('J');

    const aces = deck.filter((card) => card.rank === 14).map((card) => card.suit);
    expect(aces).toEqual(['ESPADAS', 'COPAS', 'OUROS', 'PAUS']);
  });

  it('ordena por rank: Ás → K → … → 2', () => {
    const entry = (id: string, rank: number): InitiativeEntry => ({
      id,
      actor: { id, kind: 'PLAYER', label: id, entityIds: [id] },
      card: { id, label: String(rank), rank, suit: 'ESPADAS', joker: false },
      flexible: false,
      bonusDice: 0,
    });

    const ordered = orderInitiativeEntries([
      entry('dois', 2),
      entry('rei', 13),
      entry('as', 14),
      entry('nove', 9),
    ]);
    expect(ordered.map((item) => item.id)).toEqual(['as', 'rei', 'nove', 'dois']);
  });

  it('shuffle é determinístico com RNG injetado e não muta a entrada', () => {
    const deck = buildDeck(false).map((card) => card.id);
    const first = shuffle(deck, seededRng(42));
    const second = shuffle(deck, seededRng(42));

    expect(first).toEqual(second);
    expect(first).not.toEqual(deck);
    expect([...first].sort()).toEqual([...deck].sort());
    expect(deck[0]).toBe('ESPADAS-2');
  });
});

describe('iniciativa agrupada', () => {
  const players = [
    { id: 'hero-1', name: 'Arcanista' },
    { id: 'hero-2', name: 'Guardiã' },
  ];
  const enemies = [
    enemy('mook-a', 'MOOK'),
    enemy('mook-b', 'MOOK'),
    enemy('mook-c', 'MOOK'),
    enemy('rook-a', 'ROOK'),
    enemy('rook-b', 'ROOK'),
    enemy('elite-a', 'ELITE'),
    enemy('elite-b', 'ELITE'),
    enemy('lendario-a', 'LENDARIO'),
    enemy('derrotado', 'ELITE', true),
  ];

  it('dá uma carta ao bloco de MOOK, uma ao bloco de ROOK e uma por elite/lendário', () => {
    const actors = groupInitiativeActors(players, enemies);

    expect(actors).toHaveLength(7);
    expect(actors.filter((actor) => actor.kind === 'PLAYER')).toHaveLength(2);
    expect(actors.filter((actor) => actor.kind === 'MOOK')).toHaveLength(1);
    expect(actors.filter((actor) => actor.kind === 'ROOK')).toHaveLength(1);
    expect(actors.filter((actor) => actor.kind === 'ELITE')).toHaveLength(2);
    expect(actors.filter((actor) => actor.kind === 'LENDARIO')).toHaveLength(1);

    const mooks = actors.find((actor) => actor.kind === 'MOOK')!;
    const rooks = actors.find((actor) => actor.kind === 'ROOK')!;
    expect(mooks.entityIds).toEqual(['mook-a', 'mook-b', 'mook-c']);
    expect(rooks.entityIds).toEqual(['rook-a', 'rook-b']);
    expect(actors.some((actor) => actor.entityIds.includes('derrotado'))).toBe(false);
  });

  it('distribui cartas e mantém um participante por ator agrupado', () => {
    const entries = dealInitiative(players, enemies, seededRng(7));

    expect(entries).toHaveLength(7);
    expect(new Set(entries.map((entry) => entry.id)).size).toBe(7);
    expect(entries.filter((entry) => isPlayerEntry(entry))).toHaveLength(2);
    expect(
      entries.find((entry) => entry.actor.kind === 'MOOK')?.actor.entityIds,
    ).toEqual(['mook-a', 'mook-b', 'mook-c']);
    expect(
      entries.find((entry) => entry.actor.kind === 'LENDARIO')?.actor.entityIds,
    ).toEqual(['lendario-a']);
  });

  it('Joker é flexível, fica no topo e concede +1d6 no turno', () => {
    // Com rng constante 0.8, o baralho embaralhado coloca um Joker na 5ª carta.
    const entries = dealInitiative(players, enemies, () => 0.8);
    const joker = entries.find((entry) => entry.card.joker);

    expect(joker).toBeDefined();
    expect(joker!.actor.kind).toBe('ELITE');
    expect(joker!.card.rank).toBe(15);
    expect(entries[0].id).toBe(joker!.id);
    expect(joker!.flexible).toBe(true);
    expect(getInitiativeBonusDice(joker!)).toBe(1);
    expect(getInitiativeBonusDice(entries.find((entry) => !entry.card.joker)!)).toBe(0);
    expect(getInitiativeBonusDice(null)).toBe(0);
    expect(isPlayerEntry(null)).toBe(false);
  });

  it('inclui aliados como cartas azuis separadas do jogador', () => {
    const actors = groupInitiativeActors(
      players,
      enemies,
      [{ id: 'ally-1', name: 'Escudeiro' }],
    );
    const ally = actors.find((actor) => actor.kind === 'ALLY');

    expect(actors).toHaveLength(8);
    expect(ally).toMatchObject({
      id: 'ally:ally-1',
      label: 'Escudeiro',
      entityIds: ['ally-1'],
    });

    const entries = dealInitiative(players, enemies, seededRng(7), [
      { id: 'ally-1', name: 'Escudeiro' },
    ]);
    expect(entries).toHaveLength(8);
    expect(entries.filter((entry) => entry.actor.kind === 'ALLY')).toHaveLength(1);
  });

  it('não cria entradas quando não há jogadores nem inimigos vivos', () => {
    const entries = dealInitiative([], [enemy('morto', 'MOOK', true)], seededRng(1));
    expect(entries).toEqual([]);
  });
});
