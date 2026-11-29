/**
 * Habilidades centrais das classes do Codex Amnia v2.
 *
 * A ficha externa escolhe exatamente uma habilidade central da classe; aqui
 * cada id é convertido em uma ação do combate. A wiki já usa Ímpeto como
 * recurso destas habilidades. Os dois textos que ainda citavam SP foram
 * convertidos para Ímpeto (1 SP = 1 Ímpeto), mantendo a barra única do HUD.
 */

export type ClassAbilityEffectKind =
  | 'attackDice'
  | 'magicDice'
  | 'damage'
  | 'defenseDice'
  | 'saveDc'
  | 'gainPA'
  | 'gainPM'
  | 'healPV'
  | 'gainImpetus'
  | 'areaDamage'
  | 'areaNumb'
  | 'markEnemy'
  | 'damageTaken';

export interface ClassAbilityEffect {
  kind: ClassAbilityEffectKind;
  amount: number;
  /** Alcance em espaços do grid para efeitos de área. */
  radius?: number;
}

export interface ClassAbilityRule {
  id: string;
  name: string;
  classId: string;
  className: string;
  paCost: number;
  impetusCost: number;
  pmCost?: number;
  range: string;
  effect: string;
  /** Limite de uso. "cena" é tratado como "combate" no Tactical. */
  usesPer: 'combat' | 'round' | 'scene' | null;
  effects: ClassAbilityEffect[];
  note?: string;
}

function rule(
  id: string,
  name: string,
  classId: string,
  className: string,
  paCost: number,
  impetusCost: number,
  range: string,
  effect: string,
  usesPer: ClassAbilityRule['usesPer'],
  effects: ClassAbilityEffect[],
  note?: string,
): ClassAbilityRule {
  return { id, name, classId, className, paCost, impetusCost, range, effect, usesPer, effects, note };
}

/** Tabela completa das habilidades centrais disponíveis na wiki. */
export const CLASS_ABILITY_RULES: Record<string, ClassAbilityRule> = {
  // Artesão
  'gambiarra-genial': rule(
    'gambiarra-genial', 'Gambiarra Genial', 'artesao', 'Artesão', 1, 1,
    'Próprio', 'Teste de Ofícios: +1d6 em ataques físicos neste turno (arma improvisada).',
    null, [{ kind: 'attackDice', amount: 1 }],
  ),
  'tatuagem-runica': rule(
    'tatuagem-runica', 'Tatuagem Rúnica', 'artesao', 'Artesão', 0, 3,
    'Aliado / objeto', 'Ativa a runa inscrita: +1d6 de defesa neste turno.',
    null, [{ kind: 'defenseDice', amount: 1 }],
    'Em descanso curto custaria 1 Ímpeto; em combate, 3.',
  ),
  'temperar-o-aco': rule(
    'temperar-o-aco', 'Temperar o Aço', 'artesao', 'Artesão', 0, 2,
    'Arma / armadura', 'Ajuste rápido: +2 de dano em ataques neste turno.',
    'scene', [{ kind: 'damage', amount: 2 }],
  ),

  // Bardo
  'tema-de-batalha': rule(
    'tema-de-batalha', 'Tema de Batalha', 'bardo', 'Bardo', 1, 1,
    'Próprio / aliado', 'Toca o tema: +2d6 em ataques físicos neste turno.',
    null, [{ kind: 'attackDice', amount: 2 }],
  ),
  'canto-da-ruina': rule(
    'canto-da-ruina', 'Canto da Ruína', 'bardo', 'Bardo', 0, 2,
    '3 espaços', 'Melodia dissonante: inimigos próximos perdem 1 PA na próxima rodada.',
    null, [{ kind: 'areaNumb', amount: 1, radius: 3 }],
  ),
  'maestro-do-caos': rule(
    'maestro-do-caos', 'Maestro do Caos', 'bardo', 'Bardo', 1, 1,
    '6m', 'Acelerar: aliado próximo recebe +1 PA neste turno.',
    'round', [{ kind: 'gainPA', amount: 1 }],
  ),

  // Bárbaro
  'furia-primal': rule(
    'furia-primal', 'Fúria Primal', 'barbaro', 'Bárbaro', 0, 2,
    'Próprio', 'Fúria: +2 de dano, mas +1 de dano recebido. Encerra se 1 turno sem atacar.',
    null, [{ kind: 'damage', amount: 2 }, { kind: 'damageTaken', amount: 1 }],
  ),
  'furia-arcana': rule(
    'furia-arcana', 'Fúria Arcana', 'barbaro', 'Bárbaro', 0, 2,
    'Próprio', 'Fúria arcana: d12 define o efeito (dados, dano, PM ou defesa).',
    null, [
      { kind: 'attackDice', amount: 2 },
      { kind: 'defenseDice', amount: 2 },
    ],
    'Resultado do d12 resolvido pela cena; os efeitos são aplicados como bônus temporário.',
  ),
  'furia-animal': rule(
    'furia-animal', 'Fúria Animal', 'barbaro', 'Bárbaro', 0, 2,
    'Próprio', 'Espírito animal: +2d6 de defesa e +1 de dano em ataques.',
    null, [{ kind: 'defenseDice', amount: 2 }, { kind: 'damage', amount: 1 }],
  ),

  // Caçador
  'atirador-de-elite': rule(
    'atirador-de-elite', 'Atirador de Elite', 'cacador', 'Caçador', 0, 1,
    'Alvo visível', 'Marca o inimigo mais próximo: +1d6 contra ele.',
    'scene', [{ kind: 'markEnemy', amount: 1 }],
  ),
  'plano-perfeito': rule(
    'plano-perfeito', 'Plano Perfeito', 'cacador', 'Caçador', 0, 2,
    'Próprio', 'Abordagem planejada: +1d6 de ataque e +1d6 de defesa.',
    'scene', [{ kind: 'attackDice', amount: 1 }, { kind: 'defenseDice', amount: 1 }],
  ),
  'jogo-da-caca': rule(
    'jogo-da-caca', 'Jogo da Caça', 'cacador', 'Caçador', 0, 2,
    'Alvo visível', 'Obsessão: +2d6 contra o inimigo mais próximo.',
    null, [{ kind: 'markEnemy', amount: 2 }],
  ),

  // Druida
  'voz-da-natureza': rule(
    'voz-da-natureza', 'Voz da Natureza', 'druida', 'Druida', 0, 1,
    '3 espaços', 'Vegetação desperta: SAVE +1 e inimigos próximos perdem 1 PA.',
    null, [{ kind: 'saveDc', amount: 1 }, { kind: 'areaNumb', amount: 1, radius: 3 }],
  ),
  'transformacao-bestial': rule(
    'transformacao-bestial', 'Transformação Bestial', 'druida', 'Druida', 0, 1,
    'Próprio', 'Transformação parcial: +1d6 de ataque e +1d6 de defesa.',
    null, [{ kind: 'attackDice', amount: 1 }, { kind: 'defenseDice', amount: 1 }],
  ),
  'sentido-do-caminho': rule(
    'sentido-do-caminho', 'Sentido do Caminho', 'druida', 'Druida', 0, 2,
    'Próprio', 'Recurso encontrado: +1 PA e +1d6 de defesa neste turno.',
    'round', [{ kind: 'gainPA', amount: 1 }, { kind: 'defenseDice', amount: 1 }],
  ),

  // Feiticeiro
  'fissura-arcana': rule(
    'fissura-arcana', 'Fissura Arcana', 'feiticeiro', 'Feiticeiro', 0, 2,
    'Próprio', 'Fissura: +2 de dano e +1 no SAVE DC neste turno.',
    null, [{ kind: 'damage', amount: 2 }, { kind: 'saveDc', amount: 1 }],
  ),
  'mente-sobre-materia': rule(
    'mente-sobre-materia', 'Mente sobre Matéria', 'feiticeiro', 'Feiticeiro', 1, 2,
    'Próprio', 'Materializa a runa: +3 PM para a conjuração neste turno.',
    null, [{ kind: 'gainPM', amount: 3 }],
  ),
  'tecer-o-acaso': rule(
    'tecer-o-acaso', 'Tecer o Acaso', 'feiticeiro', 'Feiticeiro', 0, 1,
    'Próprio', 'Acaso: +1d6 em magias e +1 no SAVE DC neste turno.',
    null, [{ kind: 'magicDice', amount: 1 }, { kind: 'saveDc', amount: 1 }],
  ),

  // Ginete
  'danca-dos-cascos': rule(
    'danca-dos-cascos', 'Dança dos Cascos', 'ginete', 'Ginete', 0, 1,
    'Investida', 'Investida montada: +1 PA e +1d6 no ataque final.',
    null, [{ kind: 'gainPA', amount: 1 }, { kind: 'attackDice', amount: 1 }],
  ),
  'olho-do-general': rule(
    'olho-do-general', 'Olho do General', 'ginete', 'Ginete', 1, 1,
    '6m', 'Expor fraqueza: +1d6 contra o inimigo mais próximo.',
    'round', [{ kind: 'markEnemy', amount: 1 }],
  ),
  'juramento-do-cavaleiro': rule(
    'juramento-do-cavaleiro', 'Juramento do Cavaleiro', 'ginete', 'Ginete', 0, 1,
    'Próprio', 'Juramento ativo: +2d6 em rolagens relacionadas.',
    'scene', [{ kind: 'attackDice', amount: 2 }, { kind: 'defenseDice', amount: 2 }],
    'Quebrar o juramento voluntariamente custaria 2 Ímpeto (SP convertido).',
  ),

  // Guerreiro
  'surto-de-acao': rule(
    'surto-de-acao', 'Surto de Ação', 'guerreiro', 'Guerreiro', 0, 1,
    'Próprio', 'Recebe +2 PA imediatamente.',
    'combat', [{ kind: 'gainPA', amount: 2 }],
  ),
  'tecnica-especial': rule(
    'tecnica-especial', 'Técnica Especial', 'guerreiro', 'Guerreiro', 0, 1,
    'Próprio', 'Técnica característica: +1d6 em magias e +1 de dano.',
    null, [{ kind: 'magicDice', amount: 1 }, { kind: 'damage', amount: 1 }],
  ),
  'manobra-marcial-exclusiva': rule(
    'manobra-marcial-exclusiva', 'Manobra Marcial Exclusiva', 'guerreiro', 'Guerreiro', 1, 1,
    '1 espaço', 'Golpe Heroico: +2 segmentos nos inimigos próximos e +1d6 de defesa.',
    null, [{ kind: 'areaDamage', amount: 2, radius: 1 }, { kind: 'defenseDice', amount: 1 }],
  ),

  // Ladino
  'golpe-furtivo': rule(
    'golpe-furtivo', 'Golpe Furtivo', 'ladino', 'Ladino', 0, 1,
    'Alvo exposto', '+1 de dano contra alvo exposto ou surpreso.',
    null, [{ kind: 'damage', amount: 1 }],
  ),
  'ladrao-arcano': rule(
    'ladrao-arcano', 'Ladrão Arcano', 'ladino', 'Ladino', 0, 2,
    'Pergaminho', 'Escreve a magia entendida: +3 PM para usar com custo reduzido.',
    'scene', [{ kind: 'gainPM', amount: 3 }],
  ),
  'cobrador': rule(
    'cobrador', 'Cobrador', 'ladino', 'Ladino', 0, 2,
    '2 espaços', 'Efeito mental: +2 no SAVE DC e inimigos próximos perdem 1 PA.',
    null, [{ kind: 'saveDc', amount: 2 }, { kind: 'areaNumb', amount: 1, radius: 2 }],
  ),

  // Lutador
  'acao-gloriosa': rule(
    'acao-gloriosa', 'Ação Gloriosa', 'lutador', 'Lutador', 0, 1,
    'Próprio', 'Ação gloriosa: +2d6 de ataque e -2d6 de defesa neste turno.',
    null, [{ kind: 'attackDice', amount: 2 }, { kind: 'defenseDice', amount: -2 }],
  ),
  'arte-marcial': rule(
    'arte-marcial', 'Arte Marcial', 'lutador', 'Lutador', 1, 1,
    'Adjacente', 'Contra-ataque após defesa: +2 de dano neste turno.',
    null, [{ kind: 'damage', amount: 2 }],
  ),
  'brigador-de-rua': rule(
    'brigador-de-rua', 'Brigador de Rua', 'lutador', 'Lutador', 1, 1,
    '1 espaço', 'Golpe sujo: +1 de dano e inimigos próximos perdem 1 PA.',
    null, [{ kind: 'damage', amount: 1 }, { kind: 'areaNumb', amount: 1, radius: 1 }],
  ),

  // Mago
  'potencia-arcana': rule(
    'potencia-arcana', 'Potência Arcana', 'mago', 'Mago', 0, 1,
    'Próprio', 'Potência: +1d6 em magias e +1 de dano neste turno.',
    null, [{ kind: 'magicDice', amount: 1 }, { kind: 'damage', amount: 1 }],
  ),
  'dominio-elemental': rule(
    'dominio-elemental', 'Domínio Elemental', 'mago', 'Mago', 0, 1,
    'Elemento próximo', 'Elemento dócil: +2 PM para a próxima conjuração.',
    null, [{ kind: 'gainPM', amount: 2 }],
  ),
  'veu-do-ilusionista': rule(
    'veu-do-ilusionista', 'Véu do Ilusionista', 'mago', 'Mago', 0, 1,
    'Próprio', 'Véu: +2d6 em magias de ilusão (resolvido como +2d6 em magias).',
    null, [{ kind: 'magicDice', amount: 2 }],
  ),
  'emissao-controlada': rule(
    'emissao-controlada', 'Emissão Controlada', 'mago', 'Mago', 0, 2,
    '3 espaços', 'Emissão moldada: +1 segmento nos inimigos próximos.',
    null, [{ kind: 'areaDamage', amount: 1, radius: 3 }],
  ),
  'invocacao-vinculada': rule(
    'invocacao-vinculada', 'Invocação Vinculada', 'mago', 'Mago', 0, 2,
    'Próprio', 'Invocação: +6 PM reservados para familiares e itens.',
    null, [{ kind: 'gainPM', amount: 6 }],
  ),
  'eco-de-mana': rule(
    'eco-de-mana', 'Eco de Mana', 'mago', 'Mago', 0, 2,
    '2 espaços', 'Eco atinge um segundo alvo: +2 segmentos nos inimigos próximos.',
    null, [{ kind: 'areaDamage', amount: 2, radius: 2 }],
    'A wiki cobrava 2 SP; convertido para 2 Ímpeto.',
  ),
};

/** Aceita o id cru da ficha ou o prefixo usado em `sheetAbilities`. */
export function getClassAbilityRule(
  abilityId: string | null | undefined,
  classId?: string | null,
): ClassAbilityRule | null {
  // A classe já vem no id da habilidade; `classId` fica disponível para
  // verificações futuras sem alterar a regra da habilidade escolhida.
  void classId;
  if (!abilityId) return null;
  const clean = abilityId.startsWith('classe:') ? abilityId.slice(7) : abilityId;
  return CLASS_ABILITY_RULES[clean] ?? null;
}

export function formatClassAbilityCost(rule: ClassAbilityRule): string {
  const costs: string[] = [];
  if (rule.paCost > 0) costs.push(`${rule.paCost} PA`);
  if (rule.impetusCost > 0) costs.push(`${rule.impetusCost} Ímpeto`);
  if (rule.pmCost) costs.push(`${rule.pmCost} PM`);
  return costs.length > 0 ? costs.join(' + ') : 'Sem custo';
}
