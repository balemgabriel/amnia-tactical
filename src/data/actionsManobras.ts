/**
 * Catálogo estático das possibilidades publicadas em
 * https://amnia-rpg-v2.vercel.app/codex#/regras-acoes-manobras
 *
 * Isto é dados puros: nenhuma regra de combate é executada aqui.
 * `implementada` diferencia o que o Tactical já sabe fazer do que é apenas
 * referência de regra para futuras implementações.
 */

export type AcaoComando = 'MOVE' | 'BASIC_ATTACK' | 'SUPPRESS';

export type AcaoCategoria =
  | 'Ações'
  | 'Reações'
  | 'Defensivas e utilitárias'
  | 'Interação e perícias'
  | 'Ofensivas'
  | 'Modificadores de ataque'
  | 'Manobras de save'
  | 'Agarrão'
  | 'Descanso'
  | 'Já no Tactical';

export interface AcaoManobra {
  id: string;
  nome: string;
  categoria: AcaoCategoria;
  custo: string;
  teste?: string;
  efeito: string;
  implementada: boolean;
  comando?: AcaoComando;
}

const codex = (
  id: string,
  nome: string,
  categoria: AcaoCategoria,
  custo: string,
  efeito: string,
  teste?: string,
): AcaoManobra => ({
  id,
  nome,
  categoria,
  custo,
  efeito,
  ...(teste ? { teste } : {}),
  implementada: false,
});

export const ACOES_MANOBRAS: AcaoManobra[] = [
  // Já implementadas no Tactical (inclui as equivalências diretas do Codex).
  {
    id: 'tactical-mover',
    nome: 'Mover',
    categoria: 'Já no Tactical',
    custo: '1 PA',
    efeito: '1 PA move até 1 + DES espaços no grid. A ação pode ser repetida sem penalidade.',
    implementada: true,
    comando: 'MOVE',
  },
  {
    id: 'tactical-ataque-basico',
    nome: 'Ataque básico',
    categoria: 'Já no Tactical',
    custo: '1 PA',
    efeito: 'Ataque corpo a corpo adjacente com repetição penalizada.',
    implementada: true,
    comando: 'BASIC_ATTACK',
  },
  {
    id: 'tactical-supressao',
    nome: 'Supressão',
    categoria: 'Já no Tactical',
    custo: '1 PA',
    efeito: 'Recupera o Limiar em 2 + atributo-chave e bloqueia magias até o próximo turno.',
    implementada: true,
    comando: 'SUPPRESS',
  },
  {
    id: 'tactical-reacao',
    nome: 'Reação (uma por turno)',
    categoria: 'Já no Tactical',
    custo: '1 reação grátis / turno',
    efeito:
      'Ao ser atacado, sofrer projétil mágico ou ver um inimigo se mover ao seu alcance, escolha Aparar, Contra-Ataque, Pivô, Levantar escudo, Proteger, Duelo de magia ou Ataque de oportunidade conforme a situação.',
    implementada: true,
  },

  // Ações do Codex.
  { ...codex(
    'acoes-menores',
    'Ações menores',
    'Ações',
    '2 grátis / turno',
    'Sacar, guardar item, abrir porta. Ações extras custam 1 PA.',
  ), implementada: true },
  {
    ...codex(
      'movimento-codex',
      'Movimento (Codex)',
      'Ações',
      '1 PA',
      'Deslocamento em grid = 1 + DES; no Teatro da Mente = 3 + DES metros.',
    ),
    implementada: true,
    comando: 'MOVE',
  },
  {
    ...codex(
      'supressao-codex',
      'Supressão (Codex)',
      'Ações',
      '1 PA',
      'Recupera Limiar em 2 + atributo-chave; não lança magias neste turno.',
    ),
    implementada: true,
    comando: 'SUPPRESS',
  },

  // Reações (fora da vez, uma por turno). No Tactical são grátis, uma por turno.
  {
    ...codex('aparar', 'Aparar', 'Reações', '1 PA', 'Cancela sucessos inimigos 1 a 1 e concede 1 RD no ataque.', '(DES ou FOR) + Briga/Armas Brancas vs. ataque'),
    implementada: true,
  },
  {
    ...codex('ataque-oportunidade', 'Ataque de oportunidade', 'Reações', '1 PA', 'Um ataque normal quando o inimigo vira as costas ou faz ação vulnerável.'),
    implementada: true,
  },
  {
    ...codex('contra-ataque', 'Contra-ataque', 'Reações', '1 PA', 'Se o teste for maior, causa dano igual à Margem de Sucesso.', 'Seu ataque vs. ataque inimigo'),
    implementada: true,
  },
  {
    ...codex('pivo', 'Pivô', 'Reações', '1 PA', 'Move-se lateralmente; o atacante sofre -1d6 neste ataque.'),
    implementada: true,
  },
  {
    ...codex('duelo-magia', 'Duelo de magia', 'Reações', '1 PA', 'Se vencer, anula a magia inimiga e acerta o conjurador.', 'Sua magia vs. magia inimiga'),
    implementada: true,
  },
  {
    ...codex('proteger', 'Proteger', 'Reações', '1 PA', 'Intercepta ataque contra aliado adjacente e divide o dano.'),
    implementada: true,
  },
  {
    ...codex('levantar-escudo', 'Levantar escudo', 'Reações', '1 PA', 'Dobra a RD do escudo contra este ataque.'),
    implementada: true,
  },

  // Manobras defensivas e utilitárias (efeitos em game/combat/maneuvers.ts).
  {
    ...codex('recuar', 'Recuar', 'Defensivas e utilitárias', '1 PA', '1 PA: -1d6 em ataques de oportunidade contra você até o próximo turno. +1 PA (máxima): imune a ataques de oportunidade.'),
    implementada: true,
  },
  {
    ...codex('desvio', 'Desvio', 'Defensivas e utilitárias', '1 PA', '1 PA: -1d6 no próximo ataque contra você. +1 PA (máxima): -1d6 em todos os ataques contra você até o próximo turno.'),
    implementada: true,
  },
  {
    ...codex('esconder', 'Esconder', 'Defensivas e utilitárias', '1 PA', '1 PA: fica oculto (+2 de dificuldade nos ataques inimigos) até atacar.'),
    implementada: true,
  },
  {
    ...codex('procurar', 'Procurar', 'Defensivas e utilitárias', '1 PA', '1 PA: revela uma informação da criatura mais próxima.', 'Investigação + PER vs. Furtividade + DES'),
    implementada: true,
  },
  {
    ...codex('finta', 'Finta', 'Defensivas e utilitárias', '1 PA', '1 PA: +1d6 e +1 de dano no próximo ataque contra o alvo.', 'Subterfúgio + CAR vs. Introspecção + INT'),
    implementada: true,
  },
  {
    ...codex('intimidar', 'Intimidar', 'Defensivas e utilitárias', '1 PA', '1 PA: alvo intimidado sofre -1d6 em testes enquanto estiver na sua linha de visão.', 'Intimidação + FOR vs. CAR + VON'),
    implementada: true,
  },
  {
    ...codex('provocar', 'Provocar', 'Defensivas e utilitárias', '1 PA', '1 PA: alvo foca você e sofre -1d6 contra os outros. +1 PA (máxima): dura 1 turno extra.', 'Intimidação + CAR vs. VON + INT'),
    implementada: true,
  },

  // Interação e perícias.
  {
    ...codex('analisar-criatura', 'Analisar criatura', 'Interação e perícias', '1 PA', 'Cada sucesso revela uma informação: defesa, habilidade ou atributo.', 'Natureza/Ocultismo/Religião, DC 4'),
    implementada: true,
  },
  { ...codex('acalmar-animal', 'Acalmar animal', 'Interação e perícias', '1 PA', 'MoS 2+ prejudica; MoS 4+ encanta.', 'Animais + CAR vs. INT + VON'), implementada: true },
  { ...codex('investigar', 'Investigar', 'Interação e perícias', '1 PA', 'Encontra compartimentos, mecanismos ou objetos escondidos.', 'Investigação + INT, DC 3-5'), implementada: true },
  { ...codex('medicina', 'Medicina', 'Interação e perícias', '1 PA', 'Cura temporária, estabiliza sangramento ou ferimento grave.', 'Medicina + INT'), implementada: true },
  { ...codex('saltar', 'Saltar', 'Interação e perícias', '1 PA', 'Cada sucesso acima de 4 adiciona 1 metro ao salto.', 'FOR + Atletismo'), implementada: true },
  { ...codex('preparar-acao', 'Preparar ação', 'Interação e perícias', '1 PA', 'Gasta o PA agora e executa a ação como reação quando o gatilho ocorrer.'), implementada: true },

  // Manobras ofensivas.
  { ...codex('desarmar', 'Desarmar', 'Ofensivas', '1 PA + ataque', 'O item cai; ajustes de tamanho e número de mãos modificam o teste.', 'Atletismo/Briga vs. Atletismo/Briga/Subterfúgio'), implementada: true },
  { ...codex('agarrar', 'Agarrar', 'Ofensivas', '1 PA', 'Alvo fica agarrado e com deslocamento zero.', 'Briga + FOR vs. ataque do alvo'), implementada: true },
  { ...codex('escapar', 'Escapar', 'Ofensivas', '1 PA', 'Tenta romper o agarrão.', 'Briga + FOR vs. agarrador'), implementada: true },
  { ...codex('empurrar', 'Empurrar', 'Ofensivas', '1 PA + ataque', 'MoS 2+ desequilibra; MoS 4+ derruba.', 'FOR + Atletismo vs. ataque do alvo'), implementada: true },
  { ...codex('investida', 'Investida', 'Ofensivas', '1 PA + ataque', 'Requer 2 espaços/3m de movimento: +1d6 no ataque e -1d6 na defesa.'), implementada: true },
  { ...codex('atropelar', 'Atropelar', 'Ofensivas', '1 PA + ataque', 'Tenta agarrar e derrubar no mesmo teste.', 'FOR + Atletismo vs. ataque do alvo'), implementada: true },

  // Modificadores (acumuláveis, 1 PA cada).
  { ...codex('ataque-pesado', 'Ataque pesado', 'Modificadores de ataque', '1 PA', '+1 de dano no próximo ataque corpo a corpo (acumula por uso).'), implementada: true },
  { ...codex('estender', 'Estender', 'Modificadores de ataque', '1 PA', '+1 de alcance corpo a corpo e -1 de dano final; 1 uso por turno.'), implementada: true },
  { ...codex('varrer', 'Varrer', 'Modificadores de ataque', '1 PA', 'Cone de alcance 1 (3 quadrados à frente); -1 de dano por alvo extra.'), implementada: true },
  { ...codex('mirar', 'Mirar', 'Modificadores de ataque', '1 PA', '+1d6 no próximo ataque à distância; máximo 2 usos por turno.'), implementada: true },

  // Manobras de save (o alvo resiste contra o SAVE DC do jogador, 1 + VON).
  { ...codex('expor', 'Expor', 'Manobras de save', '1 PA', 'Alvo recebe +1d6 em ataques contra ele até seu próximo turno.'), implementada: true },
  { ...codex('atingir-tendoes', 'Atingir tendões', 'Manobras de save', '1 PA', 'Alvo fica lento: mover custa +1 PA.'), implementada: true },
  { ...codex('impedir', 'Impedir', 'Manobras de save', '1 PA', 'Alvo fica impedido (-1d6 em ataques).'), implementada: true },
  { ...codex('derrubar', 'Derrubar', 'Manobras de save', '1 PA', 'Alvo cai e fica prostrado.'), implementada: true },

  // Agarrão (exige estar agarrando).
  { ...codex('escudo-humano', 'Escudo humano', 'Agarrão', '2 PA + reação', 'O alvo agarrado recebe o ataque no seu lugar quando outro inimigo ataca.'), implementada: true },
  { ...codex('restringir', 'Restringir', 'Agarrão', '2 PA', 'Alvo sofre -1d6 em ataques e ataques contra ele ganham +1d6.'), implementada: true },
  { ...codex('colidir', 'Colidir', 'Agarrão', '1 PA', 'Dano = FOR + 2, ignorando RD.', 'FOR + Atletismo vs. ataque do alvo'), implementada: true },
  { ...codex('arremessar', 'Arremessar', 'Agarrão', '1 PA', 'Escolha um destino a até 1 + FOR espaços; o impacto fere o alvo e pode derrubar quem estiver lá.', 'FOR + Atletismo vs. ataque do alvo'), implementada: true },

  // Descanso (fora de combate; PD em vez de PA).
  { ...codex('descanso-estudar', 'Estudar', 'Descanso', '1 PD', '+1 em uma perícia até o próximo descanso.'), implementada: true },
  { ...codex('descanso-aquecimento', 'Aquecimento', 'Descanso', '1 PD', '+1 em testes físicos.'), implementada: true },
  { ...codex('descanso-descansar', 'Descansar', 'Descanso', '1 PD', 'Recupera 6 PV.'), implementada: true },
  { ...codex('descanso-meditacao', 'Meditação', 'Descanso', '1 PD', '+5 na defesa mental até o próximo descanso.'), implementada: true },
  { ...codex('descanso-ritual', 'Preparar ritual', 'Descanso', '1 PD', 'Vantagem em um tipo de ocultismo ou religião.'), implementada: true },
  { ...codex('descanso-curar', 'Curar ferimentos', 'Descanso', '2 PD', 'Teste de Medicina + INT, DC 2: cura 4 PV + 2 por sucesso extra.'), implementada: true },
  { ...codex('descanso-afiar', 'Afiar arma', 'Descanso', '2 PD', '+1 de dano base da arma corpo a corpo.'), implementada: true },
  { ...codex('descanso-limpar', 'Limpar arma', 'Descanso', '2 PD', '+2 na rolagem da arma.'), implementada: true },
  { ...codex('descanso-refeicao', 'Preparar refeição', 'Descanso', '2 PD', 'Reduz estresse e dá vantagem física por uma cena.'), implementada: true },
  { ...codex('descanso-bebida', 'Preparar bebida', 'Descanso', '2 PD', 'Recupera metade do Ímpeto.'), implementada: true },
  { ...codex('descanso-pesquisa', 'Pesquisa', 'Descanso', '2 PD', '+2 dados em testes de um conhecimento.'), implementada: true },
  { ...codex('descanso-meditacao-limpa', 'Meditação (limpar)', 'Descanso', '2 PD', 'Remove uma condição mental ou Mácula Arcana.'), implementada: true },
];

export const ACOES_CATEGORIAS: AcaoCategoria[] = [
  'Já no Tactical',
  'Ações',
  'Reações',
  'Defensivas e utilitárias',
  'Interação e perícias',
  'Ofensivas',
  'Modificadores de ataque',
  'Manobras de save',
  'Agarrão',
  'Descanso',
];

/** Catálogo usado em combate: manobras de Descanso (PD) ficam fora. */
export const ACOES_MANOBRAS_COMBATE: AcaoManobra[] = ACOES_MANOBRAS.filter(
  (entry) => entry.categoria !== 'Descanso',
);

export const ACOES_CATEGORIAS_COMBATE: AcaoCategoria[] = ACOES_CATEGORIAS.filter(
  (categoria) => categoria !== 'Descanso',
);
