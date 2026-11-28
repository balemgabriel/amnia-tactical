import type { Runa, TipoMacula } from '@/data/runas';

export type TurnPhase =
  | 'PLAYER_TURN'
  | 'ANIMATING'
  | 'ENEMY_TURN'
  | 'REACTION_PROMPT'
  | 'VICTORY'
  | 'DEFEAT';

export type ActionMode =
  | 'MOVE'
  | 'BASIC_ATTACK'
  | 'RUNA'
  | 'COMPLEX_ATTACK';

export type EnemyTier = 'CAPANGA' | 'ELITE';

export type DesperatePenalty =
  | 'TAKE_DAMAGE'
  | 'EXHAUSTED'
  | 'ADVANCE_CLOCK';

export type MoSTier = 'FAIL' | 'PARTIAL' | 'BASIC' | 'CRITICAL';

export interface GridPos {
  col: number;
  row: number;
}

export interface PlayerStats {
  name: string;
  pv: number;
  maxPv: number;
  pm: number;
  maxPm: number;
  pa: number;
  maxPa: number;
  arcaneThreshold: number;
  attribute: number;
  attackBonus: number;
  magicBonus: number;
  defenseDice: number;
  exhausted: boolean;
  forcaBuffDice: number;
}

export interface EnemyStats {
  id: string;
  name: string;
  tier: EnemyTier;
  pv: number;
  maxPv: number;
  pa: number;
  maxPa: number;
  difficulty: number;
  attackDice: number;
  burningTurns: number;
  numbedPA: number;
}

export interface DiceRollResult {
  rolls: number[];
  diceCount: number;
  repeatPenalty: number;
  exhaustedPenalty: number;
  successes: number;
  difficulty: number;
  mos: number;
  tier: MoSTier;
}

export interface PendingReaction {
  attackerId: string;
  attackerName: string;
  attackerRoll: DiceRollResult;
  potentialDamage: number;
  canStandardReaction: boolean;
}

export interface CombatLogEntry {
  id: number;
  message: string;
  roll?: DiceRollResult;
  macula?: TipoMacula;
  tone: 'info' | 'player' | 'enemy' | 'arcane' | 'reaction' | 'error';
}

export interface GameUIState {
  phase: TurnPhase;
  turnNumber: number;
  actionMode: ActionMode;
  actionCounts: Record<ActionMode, number>;
  availableRunas: Runa[];
  selectedRunaId: string;
  player: PlayerStats;
  enemies: EnemyStats[];
  enemyClock: number;
  enemyClockMax: number;
  pendingReaction: PendingReaction | null;
  hoveredTile: GridPos | null;
  hoveredCost: number | null;
  logs: CombatLogEntry[];
}

===FILE: src/data/runas.ts===
export type CirculoRuna =
  | 'Reforço'
  | 'Elemento'
  | 'Alteração'
  | 'Projeção'
  | 'Ilusão'
  | 'Multiplicação'
  | 'Miscelâneas';

export type TipoMacula =
  | 'SOBRECARGA_CORPORAL'
  | 'DESCARGA_ELEMENTAL'
  | 'DISTORCAO_MATERIA'
  | 'RUPTURA_ASTRAL'
  | 'DELIRIO_SENSORIAL'
  | 'ECO_FRACTAL'
  | 'ENTROPIA_ARCANA';

export const CIRCULO_MACULA: Record<CirculoRuna, TipoMacula> = {
  Reforço: 'SOBRECARGA_CORPORAL',
  Elemento: 'DESCARGA_ELEMENTAL',
  Alteração: 'DISTORCAO_MATERIA',
  Projeção: 'RUPTURA_ASTRAL',
  Ilusão: 'DELIRIO_SENSORIAL',
  Multiplicação: 'ECO_FRACTAL',
  Miscelâneas: 'ENTROPIA_ARCANA',
};

export type EfeitoMagia =
  | { tipo: 'DANO'; valor: number; elemento?: string; escala?: string }
  | { tipo: 'CURA'; valorBase: number; escala?: string }
  | {
      tipo: 'BONUS_ATRIBUTO';
      atributo: string;
      valor: number;
      unidade: 'DADOS' | 'SUCESSOS_AUTO' | 'FIXO' | 'RE_ROLAGEM';
    }
  | {
      tipo: 'PENALIDADE';
      alvo: 'ALVO' | 'CONJURADOR';
      atributo: string;
      valor: number;
      unidade: 'DADOS' | 'PA' | 'ESPACOS' | 'FIXO';
    }
  | { tipo: 'REDUCAO_DANO'; valor: number; categoria: string }
  | { tipo: 'SAVE_DC'; atributo: string; valor: number; condicaoFalha?: string }
  | { tipo: 'CONDICAO'; nome: string; duracao?: string }
  | { tipo: 'AREA'; raio: number; unidade: 'METROS' }
  | { tipo: 'ALCANCE'; distancia: number; unidade: 'METROS' }
  | {
      tipo: 'MODIFICADOR_RUNA';
      alvo: string;
      deltaNivel?: number;
      deltaCusto?: number;
      deltaPA?: number;
      deltaComplexidade?: number;
    }
  | {
      tipo: 'CRIACAO_OBJETO';
      porte: string;
      bonusDano?: number;
      penalidadeDados?: number;
    }
  | { tipo: 'TRANSMUTACAO'; propriedade: string; magnitude?: string }
  | { tipo: 'CUSTO_SACRIFICIO'; pv?: number; impeto?: number; item?: string }
  | { tipo: 'UTILIDADE'; categoria: string; detalhe: string };

export interface Runa {
  id: string;
  nome: string;
  circulo: CirculoRuna;
  macula: TipoMacula;
  nivel: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  simbolo: string;
  lendaria: boolean;
  custo_base: number;
  requisito?: string;
  descricao: string;
  efeitos: EfeitoMagia[];
}

export const RUNAS_DATABASE: Runa[] = [
  {"id":"reforco_forca_n1","nome":"Força","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Aumenta levemente sua FOR, permite re-rolar 2 dados em testes relacionados a FOR. Levanta +10kg, Quebra portas de madeira facilmente.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"FOR","valor":2,"unidade":"RE_ROLAGEM"},{"tipo":"UTILIDADE","categoria":"CARGA","detalhe":"Levanta +10kg e quebra portas de madeira"}]},
  {"id":"reforco_forca_n2","nome":"Força","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Aumenta moderadamente sua FOR. Adiciona +1 em testes de força. Levanta +20kg, Quebra cadeados e trancas facilmente.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"FOR","valor":1,"unidade":"DADOS"},{"tipo":"UTILIDADE","categoria":"CARGA","detalhe":"Levanta +20kg e quebra cadeados e trancas"}]},
  {"id":"reforco_forca_n3","nome":"Força","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Reforça seus músculos, aumentando em +1 o SAVE DC para ações e manobras que envolvem força com Agarrar. Levanta +35kg, quebra tijolos e vigas de madeira facilmente.","efeitos":[{"tipo":"SAVE_DC","atributo":"FOR","valor":1,"condicaoFalha":"Agarrar/manobras"},{"tipo":"UTILIDADE","categoria":"CARGA","detalhe":"Levanta +35kg e quebra tijolos e vigas"}]},
  {"id":"reforco_forca_n4","nome":"Força","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Sua força se torna explosiva, Aumenta em +1 o dano de ataques físicos. Levanta +50kg, consegue quebrar grades e correntes de ferro pesadas com dificuldade.","efeitos":[{"tipo":"DANO","valor":1,"elemento":"FISICO","escala":"BONUS_ATAQUE_FISICO"},{"tipo":"UTILIDADE","categoria":"CARGA","detalhe":"Levanta +50kg e quebra grades/correntes de ferro"}]},
  {"id":"reforco_forca_n5","nome":"Força","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Você fica forte ao ponto de conseguir quebrar rocha e dobrar metal com facilidade. Levanta +100kg.","efeitos":[{"tipo":"UTILIDADE","categoria":"CARGA","detalhe":"Levanta +100kg, quebra rocha e dobra metal"}]},
  {"id":"reforco_forca_n6","nome":"Força","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Sua força se torna absurda, adiciona +2 dados para teste de Força, e causa +1 de dano em ataques físicos. Levanta +500kg, Derruba portões de ferro e muralhas com facilidade.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"FOR","valor":2,"unidade":"DADOS"},{"tipo":"DANO","valor":1,"elemento":"FISICO","escala":"BONUS_ATAQUE_FISICO"},{"tipo":"UTILIDADE","categoria":"CARGA","detalhe":"Levanta +500kg e derruba portões/muralhas"}]},
  {"id":"reforco_forca_n7","nome":"Força","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Sua força se torna mítica. Adiciona 2 sucessos automáticos a uma rolagem e +2 de dano em ataques físicos. Levanta 1 tonelada+, você é capaz de levantar e bater de frente com dragões e animais colossais.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"FOR","valor":2,"unidade":"SUCESSOS_AUTO"},{"tipo":"DANO","valor":2,"elemento":"FISICO","escala":"BONUS_ATAQUE_FISICO"},{"tipo":"UTILIDADE","categoria":"CARGA","detalhe":"Levanta 1 tonelada+"}]},
  {"id":"reforco_velocidade_n1","nome":"Velocidade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Aumenta levemente sua DEX, permitindo re-rolar 2 dados em testes que envolvem DEX. Consegue reagir mais rapidamente a estimulos como se você tivesse reflexos de um felino.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"DEX","valor":2,"unidade":"RE_ROLAGEM"}]},
  {"id":"reforco_velocidade_n2","nome":"Velocidade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Melhora seus reflexos, adicionando +1 para testes de Defesa. Seus reflexos ficam rápidos ao ponto de perceber uma flecha vindo na sua direção.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"DEFESA","valor":1,"unidade":"DADOS"}]},
  {"id":"reforco_velocidade_n3","nome":"Velocidade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Aumenta sua velocidade consideravelmente, permitindo você realizar uma ação simples não relacionada a combate como ação livre. Permite você pegar cobertura enquanto vê uma flecha vindo em sua direção.","efeitos":[{"tipo":"UTILIDADE","categoria":"ACAO_LIVRE","detalhe":"Ação simples fora de combate como ação livre / cobertura"}]},
  {"id":"reforco_velocidade_n4","nome":"Velocidade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Aumenta muito sua velocidade, permitindo com que você faça uma ação de múltiplos turnos em um turno a menos, e consiga canalizar magias gestuais por -1PA. Permite desviar de projeteis a distância.","efeitos":[{"tipo":"MODIFICADOR_RUNA","alvo":"MAGIA_GESTUAL","deltaPA":-1},{"tipo":"UTILIDADE","categoria":"ACELERACAO","detalhe":"Ação de múltiplos turnos em -1 turno; desvia projéteis"}]},
  {"id":"reforco_velocidade_n5","nome":"Velocidade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Seu corpo se move antes que você pense, você consegue realizar uma ação de até 1PA com 1 sucesso automático. Permite combater e reagir a múltiplos oponentes simultaneamente.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"ACAO_1PA","valor":1,"unidade":"SUCESSOS_AUTO"}]},
  {"id":"reforco_velocidade_n6","nome":"Velocidade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Seus movimentos são difíceis de ver, você recebe 2 sucessos automáticos para teste físicos. Seu corpo consegue reagir a ataques e ações que você nem percebeu ainda.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"TESTE_FISICO","valor":2,"unidade":"SUCESSOS_AUTO"}]},
  {"id":"reforco_velocidade_n7","nome":"Velocidade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Seu movimento se torna um borrão, concedendo 2 sucessos automáticos para defesa, e +2 dados de ataque. Se move rápido ao ponto de deixar imagens consecutivas.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"DEFESA","valor":2,"unidade":"SUCESSOS_AUTO"},{"tipo":"BONUS_ATRIBUTO","atributo":"ATAQUE","valor":2,"unidade":"DADOS"}]},
  {"id":"reforco_resistencia_n1","nome":"Resistência","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Aumenta sua resistência, permitindo re-rolar 2 dados em testes de resistência. Você aguenta impactos leves sem sentir muita dor.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"RESISTENCIA","valor":2,"unidade":"RE_ROLAGEM"}]},
  {"id":"reforco_resistencia_n2","nome":"Resistência","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Ignora uma desvantagem física ou mental, ou concede 1RD para um tipo de dano. A dor não abala tanto você.","efeitos":[{"tipo":"REDUCAO_DANO","valor":1,"categoria":"UM_TIPO_ESCOLHIDO"},{"tipo":"UTILIDADE","categoria":"IMUNIDADE_PARCIAL","detalhe":"Ou ignora 1 desvantagem física ou mental"}]},
  {"id":"reforco_resistencia_n3","nome":"Resistência","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Aumenta tua robustez, concedendo +1 Dado para defesa. Sua pele se torna resistente como um couro grosso.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"DEFESA","valor":1,"unidade":"DADOS"}]},
  {"id":"reforco_resistencia_n4","nome":"Resistência","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"+1 redução de Dano elemental ou física. Você consegue segurar algo como uma brasa sem se queimar.","efeitos":[{"tipo":"REDUCAO_DANO","valor":1,"categoria":"ELEMENTAL_OU_FISICA"}]},
  {"id":"reforco_resistencia_n5","nome":"Resistência","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Se a quantidade de sucessos em um ataque contra você não for maior que sua RD o ataque é repelido sem que você precise defender. Você se torna sólido como uma rocha.","efeitos":[{"tipo":"UTILIDADE","categoria":"BLOQUEIO_PASSIVO","detalhe":"Ataques com sucessos <= RD são repelidos automaticamente"}]},
  {"id":"reforco_resistencia_n6","nome":"Resistência","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Aumenta muito sua robustez, concedendo +1 dado para defesa e +2 redução de dano. Você se torna dificil de mover ao ponto que parece que você está enraizado no chão.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"DEFESA","valor":1,"unidade":"DADOS"},{"tipo":"REDUCAO_DANO","valor":2,"categoria":"GERAL"}]},
  {"id":"reforco_resistencia_n7","nome":"Resistência","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Ignora o dano de dois ataques e as desvantagens. Você se torna tão resistente quanto uma montanha, nem mesmo um tsunami move você.","efeitos":[{"tipo":"UTILIDADE","categoria":"INVULNERABILIDADE_PARCIAL","detalhe":"Ignora dano de 2 ataques e desvantagens"}]},
  {"id":"reforco_vontade_n3","nome":"Vontade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Permite re-rolar todos os dados de uma rolagem. Mantém seu foco sob pressão intensa.","efeitos":[{"tipo":"UTILIDADE","categoria":"RE_ROLAGEM_TOTAL","detalhe":"Re-rola todos os dados de uma rolagem"}]},
  {"id":"reforco_vontade_n4","nome":"Vontade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Aumenta o SAVE DC da magia em +1. Consegue aguentar um medo primal e fobia sua.","efeitos":[{"tipo":"SAVE_DC","atributo":"MAGIA","valor":1}]},
  {"id":"reforco_vontade_n5","nome":"Vontade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Aumenta o Dano base equivalente a metade de sua VON. Sua convicção banha suas ações.","efeitos":[{"tipo":"DANO","valor":0,"escala":"METADE_VON"}]},
  {"id":"reforco_vontade_n6","nome":"Vontade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Se a quantidade de sucessos para o teste do alvo for menor que sua VON o ataque causa metade do dano, ou o efeito da magia é reduzido pela metade.","efeitos":[{"tipo":"UTILIDADE","categoria":"MITIGACAO_VON","detalhe":"Sucessos do alvo < VON reduz dano ou efeito mágico à metade"}]},
  {"id":"reforco_vontade_n7","nome":"Vontade","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Concede Sucessos automáticos equivalente a sua VON-1. Você impõe sua vontade sob a realidade em si.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"VON_MENOS_1","valor":1,"unidade":"SUCESSOS_AUTO"}]},
  {"id":"reforco_sacrificio_n2","nome":"Sacrifício","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Sacrifica algo pequeno de valor, algumas moedas de ouro, 1 ponto de Ímpeto, 2 pontos de PV para adicionar +1 dado para um teste.","efeitos":[{"tipo":"CUSTO_SACRIFICIO","pv":2,"impeto":1,"item":"Moedas de ouro / valor pequeno"},{"tipo":"BONUS_ATRIBUTO","atributo":"TESTE","valor":1,"unidade":"DADOS"}]},
  {"id":"reforco_sacrificio_n4","nome":"Sacrifício","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Sacrifica algo médio de valor, gemas raras, objetos caros, 2 pontos de Ímpeto, 4 pontos de PV para adicionar +1 sucesso automático para um teste, ou +1 Nível para uma Runa (não acessa níveis lendários).","efeitos":[{"tipo":"CUSTO_SACRIFICIO","pv":4,"impeto":2,"item":"Gemas raras / objeto caro"},{"tipo":"BONUS_ATRIBUTO","atributo":"TESTE","valor":1,"unidade":"SUCESSOS_AUTO"},{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA_NAO_LENDARIA","deltaNivel":1}]},
  {"id":"reforco_sacrificio_n5","nome":"Sacrifício","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Sacrifica algo grande de valor, um item único, 3 pontos de Ímpeto, 6 pontos de PV para adicionar +2 sucessos automáticos para um teste, ou +2 níveis para uma runa.","efeitos":[{"tipo":"CUSTO_SACRIFICIO","pv":6,"impeto":3,"item":"Item único / grande valor"},{"tipo":"BONUS_ATRIBUTO","atributo":"TESTE","valor":2,"unidade":"SUCESSOS_AUTO"},{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA","deltaNivel":2}]},
  {"id":"reforco_sacrificio_n6","nome":"Sacrifício","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Sacrifica um sentido, 4 pontos de Ímpeto, 10 pontos de PV para adicionar +2 sucessos automáticos para um teste, ou +3 Níveis para uma runa.","efeitos":[{"tipo":"CUSTO_SACRIFICIO","pv":10,"impeto":4,"item":"Um sentido"},{"tipo":"BONUS_ATRIBUTO","atributo":"TESTE","valor":2,"unidade":"SUCESSOS_AUTO"},{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA","deltaNivel":3}]},
  {"id":"reforco_sacrificio_n7","nome":"Sacrifício","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Sacrifica algo permanentemente, 6 pontos de Ímpeto, metade dos seus PVs, para adicionar 4 sucessos automáticos para um teste, ou +4 Níveis para uma runa.","efeitos":[{"tipo":"CUSTO_SACRIFICIO","impeto":6,"item":"Algo permanente + metade dos PVs"},{"tipo":"BONUS_ATRIBUTO","atributo":"TESTE","valor":4,"unidade":"SUCESSOS_AUTO"},{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA","deltaNivel":4}]},
  {"id":"reforco_potencia_n2","nome":"Potência","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"requisito":"Técnica Intermediária","descricao":"Aumenta ligeiramente a capacidade de algo, aumentando em +1 dado a rolagem do atributo.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"ATRIBUTO_ALVO","valor":1,"unidade":"DADOS"}]},
  {"id":"reforco_potencia_n4","nome":"Potência","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"requisito":"Técnica Intermediária","descricao":"Aumenta consideravelmente a capacidade de algo, aumentando em +2 dados a rolagem do atributo, aumentando o dano de algo em +1, ou aumentando uma runa equivalente a 1 nível.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"ATRIBUTO_ALVO","valor":2,"unidade":"DADOS"},{"tipo":"DANO","valor":1,"escala":"BONUS_DANO"},{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA","deltaNivel":1}]},
  {"id":"reforco_potencia_n6","nome":"Potência","circulo":"Reforço","macula":"SOBRECARGA_CORPORAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Intermediária","descricao":"Adiciona +3 dados a rolagem. Aumenta o dano de algo em +2, ou aumenta uma runa equivalente a 1 nível. E faz com que o limiar do alvo atingido seja transbordado subindo em 6 pontos.","efeitos":[{"tipo":"BONUS_ATRIBUTO","atributo":"ATRIBUTO_ALVO","valor":3,"unidade":"DADOS"},{"tipo":"DANO","valor":2,"escala":"BONUS_DANO"},{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA","deltaNivel":1},{"tipo":"PENALIDADE","alvo":"ALVO","atributo":"LIMIAR_ARCANO","valor":6,"unidade":"FIXO"}]},

  {"id":"projecao_externalizar_n1","nome":"Externalizar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Projeta uma palavra ou imagem simples na mente de alguém tocado.","efeitos":[{"tipo":"UTILIDADE","categoria":"TELEPATIA","detalhe":"Palavra ou imagem ao toque"}]},
  {"id":"projecao_externalizar_n2","nome":"Externalizar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Projeta uma frase até 5 metros.","efeitos":[{"tipo":"ALCANCE","distancia":5,"unidade":"METROS"},{"tipo":"UTILIDADE","categoria":"TELEPATIA","detalhe":"Projeta 1 frase"}]},
  {"id":"projecao_externalizar_n3","nome":"Externalizar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Projeta algumas frases em até 10 metros.","efeitos":[{"tipo":"ALCANCE","distancia":10,"unidade":"METROS"},{"tipo":"UTILIDADE","categoria":"TELEPATIA","detalhe":"Projeta frases"}]},
  {"id":"projecao_externalizar_n4","nome":"Externalizar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Consegue se comunicar telepaticamente com alguém a 15 metros.","efeitos":[{"tipo":"ALCANCE","distancia":15,"unidade":"METROS"},{"tipo":"UTILIDADE","categoria":"TELEPATIA","detalhe":"Comunicação bidirecional"}]},
  {"id":"projecao_externalizar_n5","nome":"Externalizar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Emite um comando que o alvo pode obedecer.","efeitos":[{"tipo":"CONDICAO","nome":"Comando Mental"}]},
  {"id":"projecao_externalizar_n6","nome":"Externalizar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Programa gatilhos e comandos adormecidos que despertam sob condição.","efeitos":[{"tipo":"CONDICAO","nome":"Gatilho Mental Condicional"}]},
  {"id":"projecao_externalizar_n7","nome":"Externalizar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Reprograma memórias e lealdades à distâncias do tamanho de uma cidade.","efeitos":[{"tipo":"CONDICAO","nome":"Reprogramação Mental","duracao":"Permanente"},{"tipo":"UTILIDADE","categoria":"ALCANCE_CIDADE","detalhe":"Alcance em escala de cidade"}]},
  {"id":"projecao_condensar_n2","nome":"Condensar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Condensa 2PM, Suficiente para ativar uma runa simples, dura alguns minutos.","efeitos":[{"tipo":"UTILIDADE","categoria":"RESERVA_PM","detalhe":"Condensa 2 PM (dura minutos)"}]},
  {"id":"projecao_condensar_n3","nome":"Condensar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Condensa 3PM. Pode aumentar o nível de uma runa em +1, dura algumas horas.","efeitos":[{"tipo":"UTILIDADE","categoria":"RESERVA_PM","detalhe":"Condensa 3 PM (dura horas)"},{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA","deltaNivel":1}]},
  {"id":"projecao_condensar_n5","nome":"Condensar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Condensa 5PM. Dura um dia inteiro.","efeitos":[{"tipo":"UTILIDADE","categoria":"RESERVA_PM","detalhe":"Condensa 5 PM (dura 1 dia)"}]},
  {"id":"projecao_condensar_n6","nome":"Condensar","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Condensa 6PM. Aumenta o Nível de uma runa em +2, dura uma semana.","efeitos":[{"tipo":"UTILIDADE","categoria":"RESERVA_PM","detalhe":"Condensa 6 PM (dura 1 semana)"},{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA","deltaNivel":2}]},
  {"id":"projecao_focal_n2","nome":"Focal","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Imbui em uma área de 1 metro. Uma linha visível de mana conecta você ao alvo até 5 metros.","efeitos":[{"tipo":"AREA","raio":1,"unidade":"METROS"},{"tipo":"ALCANCE","distancia":5,"unidade":"METROS"}]},
  {"id":"projecao_focal_n3","nome":"Focal","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Imbui em uma área de 3 metros. A conexão se mantém firme até 10 metros.","efeitos":[{"tipo":"AREA","raio":3,"unidade":"METROS"},{"tipo":"ALCANCE","distancia":10,"unidade":"METROS"}]},
  {"id":"projecao_focal_n4","nome":"Focal","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Imbui em uma área de 5 metros. A conexão se mantém firme até 10 metros.","efeitos":[{"tipo":"AREA","raio":5,"unidade":"METROS"},{"tipo":"ALCANCE","distancia":10,"unidade":"METROS"}]},
  {"id":"projecao_focal_n5","nome":"Focal","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Imbui em uma área de 10 metros. A linha se torna invisível até 25 metros.","efeitos":[{"tipo":"AREA","raio":10,"unidade":"METROS"},{"tipo":"ALCANCE","distancia":25,"unidade":"METROS"},{"tipo":"CONDICAO","nome":"Linha Invisível"}]},
  {"id":"projecao_focal_n6","nome":"Focal","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Imbui em uma área de 20 metros, a linha se estende por 50 metros.","efeitos":[{"tipo":"AREA","raio":20,"unidade":"METROS"},{"tipo":"ALCANCE","distancia":50,"unidade":"METROS"}]},
  {"id":"projecao_focal_n7","nome":"Focal","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Imbui em uma área de 50 metros, a linha se estende por mais de 200 metros.","efeitos":[{"tipo":"AREA","raio":50,"unidade":"METROS"},{"tipo":"ALCANCE","distancia":200,"unidade":"METROS"}]},
  {"id":"projecao_alma_n2","nome":"Alma","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Força sua alma a se manifestar fortemente, sendo percebida como uma massa de cores que ondulam como uma nascente.","efeitos":[{"tipo":"UTILIDADE","categoria":"MANIFESTACAO_ANIMA","detalhe":"Manifestação visível da alma"}]},
  {"id":"projecao_alma_n3","nome":"Alma","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Conecta sua alma a um objeto. Ele se torna uma extensão de você, você aumenta a potência de runas nele em +1, e ele causa dano mágico.","efeitos":[{"tipo":"MODIFICADOR_RUNA","alvo":"OBJETO_CONECTADO","deltaNivel":1},{"tipo":"UTILIDADE","categoria":"VINCULO_OBJETO","detalhe":"Objeto causa dano mágico"}]},
  {"id":"projecao_alma_n4","nome":"Alma","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Conecta sua alma a um ser. Fazendo com que o Limiar de vocês seja compartilhado.","efeitos":[{"tipo":"UTILIDADE","categoria":"VINCULO_SER","detalhe":"Compartilha Limiar Arcano com o ser vinculado"}]},
  {"id":"projecao_alma_n6","nome":"Alma","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Sua alma se desloca de seu corpo conseguindo agir independentemente.","efeitos":[{"tipo":"CONDICAO","nome":"Projeção Astral Independente"}]},
  {"id":"projecao_alma_n7","nome":"Alma","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Toca o tecido de outro plano inteiro. Sua vontade ecoa lá, você fica entre o mundo físico e o Aigaam.","efeitos":[{"tipo":"UTILIDADE","categoria":"INTERPLANAR","detalhe":"Conexão entre o plano físico e Aigaam"}]},
  {"id":"projecao_aura_n2","nome":"Aura","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"requisito":"Técnica Intermediária","descricao":"Expansão de 3 metros. Aqueles muito próximos sentem uma 'fina camada' que parece mais densa ao chegar perto.","efeitos":[{"tipo":"AREA","raio":3,"unidade":"METROS"}]},
  {"id":"projecao_aura_n3","nome":"Aura","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Técnica Intermediária","descricao":"Expansão de 10 metros. O ar parece mais pesado dentro desse raio.","efeitos":[{"tipo":"AREA","raio":10,"unidade":"METROS"}]},
  {"id":"projecao_aura_n5","nome":"Aura","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Técnica Intermediária","descricao":"Expansão de 30 metros. A cor do ar afetado pela sua aura é cintilante e ondula como uma bolha.","efeitos":[{"tipo":"AREA","raio":30,"unidade":"METROS"}]},
  {"id":"projecao_aura_n6","nome":"Aura","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Intermediária","descricao":"Expansão de 50 metros. Você controla o fluxo da mana ambiente dentro do raio, dificultando a conjuração alheia diminuindo -1 dados em testes de Magia que falharem no SAVE DC de VON+INT.","efeitos":[{"tipo":"AREA","raio":50,"unidade":"METROS"},{"tipo":"SAVE_DC","atributo":"VON+INT","valor":0,"condicaoFalha":"-1d6 em testes de Magia"},{"tipo":"PENALIDADE","alvo":"ALVO","atributo":"MAGIA","valor":1,"unidade":"DADOS"}]},
  {"id":"projecao_presenca_n3","nome":"Presença","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Técnica Avançada","descricao":"Sua presença se torna perceptível, como se o ar ficasse denso e difícil de respirar aonde sua Mana toca.","efeitos":[{"tipo":"CONDICAO","nome":"Presença Densa"}]},
  {"id":"projecao_presenca_n4","nome":"Presença","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"requisito":"Técnica Avançada","descricao":"Sua Vontade choca com Runas Alheias, aumentando a complexidade delas em +1.","efeitos":[{"tipo":"MODIFICADOR_RUNA","alvo":"RUNAS_ALHEIAS","deltaComplexidade":1}]},
  {"id":"projecao_presenca_n5","nome":"Presença","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Técnica Avançada","descricao":"Sua Vontade pesa fisicamente em aqueles que entram em contato com sua mana, forçando um SAVE DC de VON+INT para não perder 1PA ao entrar em contato com sua mana.","efeitos":[{"tipo":"SAVE_DC","atributo":"VON+INT","valor":0,"condicaoFalha":"Perde 1 PA"},{"tipo":"PENALIDADE","alvo":"ALVO","atributo":"PA","valor":1,"unidade":"PA"}]},
  {"id":"projecao_presenca_n6","nome":"Presença","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Avançada","descricao":"Sua vontade se torna opressiva para aqueles despreparados, forçando um SAVE DC de VON+INT para não receber -2 em rolagens ao entrar em contato com sua mana.","efeitos":[{"tipo":"SAVE_DC","atributo":"VON+INT","valor":0,"condicaoFalha":"-2 em rolagens"},{"tipo":"PENALIDADE","alvo":"ALVO","atributo":"ROLAGENS","valor":2,"unidade":"DADOS"}]},
  {"id":"projecao_presenca_n7","nome":"Presença","circulo":"Projeção","macula":"RUPTURA_ASTRAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Técnica Avançada","descricao":"Sua vontade se torna lei. Onde sua mana toca, você comanda, forçando um SAVE DC de VON+INT quando alguém lança uma magia para que a Mana da magia não seja dissipada.","efeitos":[{"tipo":"SAVE_DC","atributo":"VON+INT","valor":0,"condicaoFalha":"Mana da magia dissipada"},{"tipo":"UTILIDADE","categoria":"ANULACAO_MAGICA","detalhe":"Dissipa magias lançadas dentro da sua mana"}]},

  {"id":"elemento_fogo_n1","nome":"Fogo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Cria uma chama do tamanho de uma vela. Acende tochas ou queima papel.","efeitos":[{"tipo":"DANO","valor":1,"elemento":"FOGO","escala":"NIVEL_RUNA"},{"tipo":"UTILIDADE","categoria":"IGNICAO","detalhe":"Chama de vela; acende tochas ou queima papel"}]},
  {"id":"elemento_fogo_n2","nome":"Fogo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Gera o calor de uma tocha. Queima madeira e causa queimaduras na pele.","efeitos":[{"tipo":"DANO","valor":2,"elemento":"FOGO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Queimando"}]},
  {"id":"elemento_fogo_n3","nome":"Fogo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Evoca uma fogueira. O calor é notável, derretendo chumbo e incendiando portas.","efeitos":[{"tipo":"DANO","valor":3,"elemento":"FOGO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Queimando"}]},
  {"id":"elemento_fogo_n4","nome":"Fogo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"O calor de uma forja. Derrete ferro e aço, criando um ambiente de deserto.","efeitos":[{"tipo":"DANO","valor":4,"elemento":"FOGO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Queimadura Severa"}]},
  {"id":"elemento_fogo_n5","nome":"Fogo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Calor vulcânico. A rocha derrete em magma e o ar ao redor distorce.","efeitos":[{"tipo":"DANO","valor":5,"elemento":"FOGO","escala":"NIVEL_RUNA"},{"tipo":"TRANSMUTACAO","propriedade":"ROCHA_EM_MAGMA"}]},
  {"id":"elemento_fogo_n6","nome":"Fogo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Fogo branco estelar. Não queima, desintegra. Metais se separam em átomos em segundos.","efeitos":[{"tipo":"DANO","valor":6,"elemento":"FOGO_ESTELAR","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Desintegração"}]},
  {"id":"elemento_raio_n1","nome":"Raio","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Uma faísca estática. Dá um choque leve ou acende pavios.","efeitos":[{"tipo":"DANO","valor":1,"elemento":"RAIO","escala":"NIVEL_RUNA"}]},
  {"id":"elemento_raio_n2","nome":"Raio","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Choque forte. Travamento muscular em um membro ou alvo pequeno.","efeitos":[{"tipo":"DANO","valor":2,"elemento":"RAIO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Travamento Muscular"}]},
  {"id":"elemento_raio_n3","nome":"Raio","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Um raio em arco. Queima madeira, eletrocuta metais e líquidos, e salta entre alvos próximos.","efeitos":[{"tipo":"DANO","valor":3,"elemento":"RAIO","escala":"NIVEL_RUNA"},{"tipo":"UTILIDADE","categoria":"ARCO_ELETRICO","detalhe":"Salta entre alvos próximos e conduz em metal/líquido"}]},
  {"id":"elemento_raio_n4","nome":"Raio","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Tempestade elétrica. Múltiplos raios que causam choques fortes.","efeitos":[{"tipo":"DANO","valor":4,"elemento":"RAIO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Eletrocutado"}]},
  {"id":"elemento_raio_n5","nome":"Raio","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Um trovão forte suficiente para rachar uma pedra.","efeitos":[{"tipo":"DANO","valor":5,"elemento":"RAIO","escala":"NIVEL_RUNA"},{"tipo":"UTILIDADE","categoria":"IMPACTO_SONICO","detalhe":"Racha pedra"}]},
  {"id":"elemento_raio_n6","nome":"Raio","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Múltiplos raios que caem no mesmo local, eletricidade forte o suficiente para criar magnetismo.","efeitos":[{"tipo":"DANO","valor":6,"elemento":"RAIO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Magnetismo Intenso"}]},
  {"id":"elemento_gelo_n1","nome":"Gelo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Geada superficial. Resfria bebidas, congela poças d'água e escorrega o chão.","efeitos":[{"tipo":"CONDICAO","nome":"Terreno Escorregadio"}]},
  {"id":"elemento_gelo_n2","nome":"Gelo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Frio mordente. Adormece membros, cria pequenas lâminas de gelo e queima pelo frio.","efeitos":[{"tipo":"DANO","valor":2,"elemento":"GELO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Membros Adormecidos"}]},
  {"id":"elemento_gelo_n3","nome":"Gelo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Congelamento sólido. Prende um alvo no gelo, cria escudos e armas de gelo resistente.","efeitos":[{"tipo":"DANO","valor":3,"elemento":"GELO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Congelado"}]},
  {"id":"elemento_gelo_n4","nome":"Gelo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Flash freeze. Congela o ar em tempestades de granizo e torna o metal quebradiço como vidro.","efeitos":[{"tipo":"DANO","valor":4,"elemento":"GELO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Metal Quebradiço"}]},
  {"id":"elemento_gelo_n5","nome":"Gelo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Zero absoluto local. O movimento molecular para. O ar congela e cai como neve pesada.","efeitos":[{"tipo":"DANO","valor":5,"elemento":"GELO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Zero Absoluto"}]},
  {"id":"elemento_gelo_n6","nome":"Gelo","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Expansão glacial. Congela um lago inteiro, um prédio ou uma onda do mar em segundos.","efeitos":[{"tipo":"DANO","valor":6,"elemento":"GELO","escala":"NIVEL_RUNA"},{"tipo":"UTILIDADE","categoria":"ESCALA_MASSIVA","detalhe":"Congela lago, prédio ou onda"}]},
  {"id":"elemento_natureza_n1","nome":"Natureza","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Acelera sementes. Faz flores desabrocharem, cria cipós finos e acalma animais pequenos.","efeitos":[{"tipo":"UTILIDADE","categoria":"FLORA_FAUNA","detalhe":"Cipós finos e acalma animais pequenos"}]},
  {"id":"elemento_natureza_n2","nome":"Natureza","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Crescimento rápido. Cipós que amarram, escudos de madeira viva e espinhos venenosos.","efeitos":[{"tipo":"CONDICAO","nome":"Preso por Cipós"},{"tipo":"DANO","valor":2,"elemento":"VENENO","escala":"NIVEL_RUNA"}]},
  {"id":"elemento_natureza_n3","nome":"Natureza","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Despertar da floresta. Árvores ganham movimento, raízes quebram pedra e enxames de insetos obedecem.","efeitos":[{"tipo":"UTILIDADE","categoria":"CONTROLE_AMBIENTAL","detalhe":"Árvores, raízes e enxames obedecem"}]},
  {"id":"elemento_natureza_n4","nome":"Natureza","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Ecossistema hostil. Esporos tóxicos, plantas carnívoras gigantes e pólen que causa alucinações.","efeitos":[{"tipo":"CONDICAO","nome":"Intoxicado / Alucinando"},{"tipo":"DANO","valor":4,"elemento":"NATUREZA","escala":"NIVEL_RUNA"}]},
  {"id":"elemento_natureza_n5","nome":"Natureza","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Construtos sencientes. Cria bestas de madeira e folha, e manipula a floresta inteira como um único organismo.","efeitos":[{"tipo":"CRIACAO_OBJETO","porte":"BESTA_FLORESTAL"}]},
  {"id":"elemento_natureza_n6","nome":"Natureza","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Super-crescimento. A natureza devora casas inteiras em minutos, consumindo pedra e metal.","efeitos":[{"tipo":"UTILIDADE","categoria":"ESCALA_MASSIVA","detalhe":"Devora construções em minutos"}]},
  {"id":"elemento_natureza_n7","nome":"Natureza","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Gênese. Cria um bioma inteiramente novo ou dá à luz uma criatura mítica a partir da terra e da seiva.","efeitos":[{"tipo":"UTILIDADE","categoria":"GENESE","detalhe":"Cria novo bioma ou criatura mítica"}]},
  {"id":"elemento_agua_n1","nome":"Água","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Condensa a umidade. Cria um copo d'água ou molha uma superfície.","efeitos":[{"tipo":"UTILIDADE","categoria":"AGUA","detalhe":"Condensa pequena porção de água"}]},
  {"id":"elemento_agua_n2","nome":"Água","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Jato de água. Empurra alvos, apaga fogueiras e cria chicotes líquidos.","efeitos":[{"tipo":"DANO","valor":2,"elemento":"AGUA","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Empurrado"}]},
  {"id":"elemento_agua_n3","nome":"Água","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Controle de fluxo. Cria escudos de água que absorvem impacto e manipula riachos.","efeitos":[{"tipo":"REDUCAO_DANO","valor":1,"categoria":"ESCUDO_LIQUIDO"}]},
  {"id":"elemento_agua_n4","nome":"Água","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Manipulação interna. Desidrata extraindo toda a água de um corpo. Alta pressão: jatos que cortam madeira e pedra.","efeitos":[{"tipo":"DANO","valor":4,"elemento":"AGUA","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Desidratado"}]},
  {"id":"elemento_agua_n5","nome":"Água","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Alta pressão. Jatos que cortam madeira e pedra, ou extrai água do ar e das plantas.","efeitos":[{"tipo":"DANO","valor":5,"elemento":"AGUA","escala":"NIVEL_RUNA"}]},
  {"id":"elemento_agua_n6","nome":"Água","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Fúria do oceano. Invoca ondas massivas, redemoinhos que afogam e controla lagos inteiros.","efeitos":[{"tipo":"DANO","valor":6,"elemento":"AGUA","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Afogamento"}]},
  {"id":"elemento_terra_n1","nome":"Terra","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Move pedregulhos levemente e endurece a terra solta.","efeitos":[{"tipo":"UTILIDADE","categoria":"MOLDAR_TERRA","detalhe":"Move pedregulhos e endurece terra solta"}]},
  {"id":"elemento_terra_n2","nome":"Terra","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Molda a pedra. Cria pequenos buracos e projéteis de rocha.","efeitos":[{"tipo":"DANO","valor":2,"elemento":"TERRA","escala":"NIVEL_RUNA"}]},
  {"id":"elemento_terra_n3","nome":"Terra","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Terreno hostil. Cria espinhos de pedra, transforma o chão em areia movediça ou lama.","efeitos":[{"tipo":"DANO","valor":3,"elemento":"TERRA","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Terreno Difícil / Areia Movediça"}]},
  {"id":"elemento_terra_n4","nome":"Terra","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Força tectônica. Levanta pedregulhos gigantes, cria armaduras de rocha e causa tremores.","efeitos":[{"tipo":"DANO","valor":4,"elemento":"TERRA","escala":"NIVEL_RUNA"},{"tipo":"REDUCAO_DANO","valor":2,"categoria":"ARMADURA_ROCHA"}]},
  {"id":"elemento_terra_n5","nome":"Terra","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Fissura profunda. Abre o chão para engolir alvos, levanta muros de fortaleza e golens de pedra.","efeitos":[{"tipo":"DANO","valor":5,"elemento":"TERRA","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Engolido por Fissura"},{"tipo":"CRIACAO_OBJETO","porte":"MURO_OU_GOLEM_PEDRA"}]},
  {"id":"elemento_terra_n6","nome":"Terra","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Terremoto localizado. A terra se liquefaz e depois se solidifica, esmagando estruturas e exércitos.","efeitos":[{"tipo":"DANO","valor":6,"elemento":"TERRA","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Esmagado / Soterrado"}]},
  {"id":"elemento_clima_n1","nome":"Clima","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Brisa súbita. Limpa neblina, muda a temperatura levemente e altera a direção de fumaça.","efeitos":[{"tipo":"UTILIDADE","categoria":"ATMOSFERA","detalhe":"Limpa neblina e altera vento leve"}]},
  {"id":"elemento_clima_n2","nome":"Clima","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Nevoeiro denso e rajadas de vento. Dificulta a visão e desvia flechas e projéteis leves.","efeitos":[{"tipo":"CONDICAO","nome":"Visão Obscurecida"},{"tipo":"UTILIDADE","categoria":"DEFLEXAO","detalhe":"Desvia flechas e projéteis leves"}]},
  {"id":"elemento_clima_n3","nome":"Clima","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Tempestade local. Chuva torrencial, ventos que derrubam pessoas e granizo doloroso.","efeitos":[{"tipo":"DANO","valor":3,"elemento":"GRANIZO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Derrubado"}]},
  {"id":"elemento_clima_n4","nome":"Clima","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Furacão e nevasca. Ventos que arrancam telhados, neve cegante e tempestades de areia.","efeitos":[{"tipo":"DANO","valor":4,"elemento":"VENTO_NEVASCA","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Cego"}]},
  {"id":"elemento_clima_n5","nome":"Clima","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Clima extremo. Tornado, furacão em larga escala ou seca instantânea que racha o solo.","efeitos":[{"tipo":"DANO","valor":5,"elemento":"CLIMA_EXTREMO","escala":"NIVEL_RUNA"}]},
  {"id":"elemento_clima_n6","nome":"Clima","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Fenômenos cataclísmicos. Chuva ácida, chuva de meteoros pequenos ou um eclipse solar forçado.","efeitos":[{"tipo":"DANO","valor":6,"elemento":"CATACLISMO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Cataclismo Ambiental"}]},
  {"id":"elemento_sangue_n1","nome":"Sangue","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Sente o próprio sangue pulsando. Pode estancar um sangramento leve ou sentir a presença de sangue fresco próximo.","efeitos":[{"tipo":"UTILIDADE","categoria":"HEMOSTASIA_DETECCAO","detalhe":"Estanca sangramento leve e detecta sangue fresco"}]},
  {"id":"elemento_sangue_n2","nome":"Sangue","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Controla pequenas quantidades de sangue fora do corpo. Cria gotas que flutuam, manchas que se movem, ou endurece sangue seco como uma crosta.","efeitos":[{"tipo":"UTILIDADE","categoria":"MANIPULACAO_SANGUE","detalhe":"Controla e endurece sangue fora do corpo"}]},
  {"id":"elemento_sangue_n3","nome":"Sangue","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Manipula o sangue de feridas abertas. Pode fazer o sangue de um corte se mover como um chicote, ou puxar o sangue de uma ferida para selá-la.","efeitos":[{"tipo":"DANO","valor":3,"elemento":"SANGUE","escala":"NIVEL_RUNA"},{"tipo":"UTILIDADE","categoria":"SELAMENTO","detalhe":"Sela ferida aberta"}]},
  {"id":"elemento_sangue_n4","nome":"Sangue","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Controla o fluxo sanguíneo interno. Causa tontura, acelera o coração, ou faz o sangue de um alvo 'ferver' causando dor intensa.","efeitos":[{"tipo":"DANO","valor":4,"elemento":"SANGUE","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Tontura / Sangue Fervendo"}]},
  {"id":"elemento_sangue_n5","nome":"Sangue","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"O sangue obedece como uma extensão do corpo. Cria armas de sangue sólido, escudos cristalizados.","efeitos":[{"tipo":"CRIACAO_OBJETO","porte":"ARMA_OU_ESCUDO_SANGUE"}]},
  {"id":"elemento_sangue_n6","nome":"Sangue","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Vínculo de sangue. Você pode sentir e manipular o sangue de qualquer pessoa cujo sangue você já provou ou tocou, a qualquer distância.","efeitos":[{"tipo":"UTILIDADE","categoria":"VINCULO_ILIMITADO","detalhe":"Sente e manipula sangue provado/tocado a qualquer distância"}]},
  {"id":"elemento_veneno_n1","nome":"Veneno","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Irritação leve. Causa náusea, coceira ou adormece uma ferida pequena.","efeitos":[{"tipo":"CONDICAO","nome":"Náusea Leve"}]},
  {"id":"elemento_veneno_n2","nome":"Veneno","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Toxina paralisante. Cega temporariamente, causa vômito ou queima a pele como ácido fraco.","efeitos":[{"tipo":"DANO","valor":2,"elemento":"ACIDO_VENENO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Paralisia / Cegueira Temporária"}]},
  {"id":"elemento_veneno_n3","nome":"Veneno","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Peçonha letal. Venenos mortais (se ingeridos/injetados) e ácidos que derretem couro e madeira.","efeitos":[{"tipo":"DANO","valor":3,"elemento":"VENENO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Envenenado (Letal)"}]},
  {"id":"elemento_veneno_n4","nome":"Veneno","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Toxina ambiental. Gás neurotóxico no ar, ácidos que corroem metal e esporos que causam paranoia.","efeitos":[{"tipo":"DANO","valor":4,"elemento":"NEUROTOXINA","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Paranoia / Corrosão"}]},
  {"id":"elemento_veneno_n5","nome":"Veneno","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Peste necrótica. Ácidos que comem a carne até o osso e doenças mágicas contagiosas.","efeitos":[{"tipo":"DANO","valor":5,"elemento":"NECROTICO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Peste Necrótica"}]},
  {"id":"elemento_veneno_n6","nome":"Veneno","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Colapso sistêmico. O veneno ataca o circuito de mana do alvo, impedindo-o de conjurar ou curar.","efeitos":[{"tipo":"DANO","valor":6,"elemento":"VENENO_ARCANO","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Bloqueio de Circuito (Sem Conjurar/Curar)"}]},
  {"id":"elemento_elementia_n3","nome":"Elementia","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Técnica Intermediária","descricao":"Fusão simples. Mistura dois elementos (Fogo + Terra = Magma; Água + Terra = Lama).","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"FUSAO_ELEMENTAL","magnitude":"2 elementos"}]},
  {"id":"elemento_elementia_n4","nome":"Elementia","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"requisito":"Técnica Intermediária","descricao":"Propriedade alterada. Muda a regra do elemento (Água 'pesada' que esmaga, Fogo 'frio' que congela).","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"REGRA_ELEMENTAL","magnitude":"Altera propriedade física do elemento"}]},
  {"id":"elemento_elementia_n5","nome":"Elementia","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Técnica Intermediária","descricao":"Traço conceitual. O elemento ganha uma regra abstrata (Fogo que 'queima memórias', Ácido que 'derrete magia').","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TRACO_CONCEITUAL","magnitude":"Regra abstrata no elemento"}]},
  {"id":"elemento_elementia_n6","nome":"Elementia","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Intermediária","descricao":"Transmutação corporal. Você transforma seu próprio corpo no elemento conceitual (corpo de plasma, sangue de metal).","efeitos":[{"tipo":"CONDICAO","nome":"Corpo Elemental Conceitual"}]},
  {"id":"elemento_elementia_n7","nome":"Elementia","circulo":"Elemento","macula":"DESCARGA_ELEMENTAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Técnica Intermediária","descricao":"Elemento impossível. Cria algo que desafia a física e a lógica (Luz Sólida, Fogo que cura, Vácuo Líquido).","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"ELEMENTO_IMPOSSIVEL"}]},

  {"id":"ilusao_fisica_n1","nome":"Física (Ilusão)","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Altera a cor e a textura superficial de um objeto pequeno.","efeitos":[{"tipo":"UTILIDADE","categoria":"ILUSAO_SUPERFICIAL","detalhe":"Muda cor e textura de objeto pequeno"}]},
  {"id":"ilusao_fisica_n2","nome":"Física (Ilusão)","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Muda o material aparente de uma arma ou armadura. Ferro parece ouro, couro parece seda.","efeitos":[{"tipo":"UTILIDADE","categoria":"ILUSAO_EQUIPAMENTO","detalhe":"Muda material aparente"}]},
  {"id":"ilusao_fisica_n4","nome":"Física (Ilusão)","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"A ilusão engana o tato e o olfato. Um pedaço de madeira parece e tem o cheiro de carne assada.","efeitos":[{"tipo":"UTILIDADE","categoria":"ILUSAO_TATIL_OLFATIVA","detalhe":"Engana tato e olfato"}]},
  {"id":"ilusao_fisica_n5","nome":"Física (Ilusão)","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Altera a aparência e sensação física de uma sala ou área pequena.","efeitos":[{"tipo":"UTILIDADE","categoria":"ILUSAO_AMBIENTAL","detalhe":"Altera sala ou área pequena"}]},
  {"id":"ilusao_fisica_n6","nome":"Física (Ilusão)","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"A carapaça resiste ao toque e ao impacto; parece 100% real e sólida para quem interage.","efeitos":[{"tipo":"UTILIDADE","categoria":"CARAPACA_SOLIDA","detalhe":"Ilusão resiste a toque e impacto"}]},
  {"id":"ilusao_visual_n2","nome":"Visual","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Muda a aparência de um objeto dependendo de quem olha. Um aliado vê uma espada, um inimigo vê uma cobra.","efeitos":[{"tipo":"UTILIDADE","categoria":"ILUSAO_SELETIVA","detalhe":"Aparência varia conforme observador"}]},
  {"id":"ilusao_visual_n3","nome":"Visual","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Cria uma miragem visual que só existe para um grupo específico de até 5 pessoas.","efeitos":[{"tipo":"UTILIDADE","categoria":"MIRAGEM_GRUPO","detalhe":"Visível apenas para até 5 pessoas"}]},
  {"id":"ilusao_visual_n4","nome":"Visual","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Altera sua própria aparência de forma subjetiva: cada observador vê a pessoa em quem mais confia (ou mais teme).","efeitos":[{"tipo":"CONDICAO","nome":"Aparência Subjetiva"}]},
  {"id":"ilusao_visual_n5","nome":"Visual","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Cria um cenário visual falso (uma porta, um buraco) que só os alvos designados podem ver.","efeitos":[{"tipo":"UTILIDADE","categoria":"CENARIO_SELETIVO","detalhe":"Cenário falso apenas para alvos designados"}]},
  {"id":"ilusao_visual_n6","nome":"Visual","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"A ilusão se adapta em tempo real às expectativas de quem a observa, sem que você precise controlar.","efeitos":[{"tipo":"UTILIDADE","categoria":"ILUSAO_AUTONOMA","detalhe":"Adapta-se em tempo real sem concentração"}]},
  {"id":"ilusao_mental_n2","nome":"Mental","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Projeta uma emoção falsa (calma, medo) em si mesmo ou em um alvo tocado.","efeitos":[{"tipo":"CONDICAO","nome":"Emoção Projetada"}]},
  {"id":"ilusao_mental_n3","nome":"Mental","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Implanta uma memória curta e falsa na mente de um alvo (um rosto, um lugar).","efeitos":[{"tipo":"CONDICAO","nome":"Memória Falsa"}]},
  {"id":"ilusao_mental_n4","nome":"Mental","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Constrói um 'palácio mental' falso; quem ler sua mente se perde em labirintos de pensamentos ilusórios.","efeitos":[{"tipo":"UTILIDADE","categoria":"DEFESA_MENTAL","detalhe":"Protege contra leitura de mentes"}]},
  {"id":"ilusao_mental_n5","nome":"Mental","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Implanta uma alucinação mental em um alvo: ele vê e acredita em algo que não existe, ignorando a realidade.","efeitos":[{"tipo":"CONDICAO","nome":"Alucinação"}]},
  {"id":"ilusao_mental_n6","nome":"Mental","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"A ilusão se retroalimenta; o alvo racionaliza a alucinação e cria suas próprias justificativas para ela.","efeitos":[{"tipo":"CONDICAO","nome":"Alucinação Auto-Sustentada"}]},
  {"id":"ilusao_sonora_n1","nome":"Sonora","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Cria um som simples e curto em um ponto específico (um estalo, um sussurro).","efeitos":[{"tipo":"UTILIDADE","categoria":"SOM_ILUSORIO","detalhe":"Som curto em um ponto"}]},
  {"id":"ilusao_sonora_n3","nome":"Sonora","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Cria sons ambientais contínuos (passos, vento, chuva) em uma área pequena.","efeitos":[{"tipo":"UTILIDADE","categoria":"SOM_AMBIENTAL","detalhe":"Sons contínuos em área pequena"}]},
  {"id":"ilusao_sonora_n4","nome":"Sonora","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Imita perfeitamente o som de uma batalha, multidão ou criatura grande para enganar ou distrair.","efeitos":[{"tipo":"UTILIDADE","categoria":"DISTRACAO_MASSIVA","detalhe":"Som de batalha/multidão/criatura grande"}]},
  {"id":"ilusao_sonora_n5","nome":"Sonora","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"O som ganha propriedades físicas ilusórias: um grito que faz as pessoas taparem os ouvidos de dor, embora não haja volume real.","efeitos":[{"tipo":"CONDICAO","nome":"Dor Auditiva Ilusória"}]},
  {"id":"ilusao_sonora_n6","nome":"Sonora","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Cria vozes na mente dos alvos, indistinguíveis de seus próprios pensamentos ou de comandos divinos.","efeitos":[{"tipo":"CONDICAO","nome":"Vozes Indistinguíveis"}]},
  {"id":"ilusao_espirito_n3","nome":"Espirito","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Mascara sua alma como a de um animal ou objeto inanimado para espíritos e demônios.","efeitos":[{"tipo":"CONDICAO","nome":"Alma Mascarada"}]},
  {"id":"ilusao_espirito_n4","nome":"Espirito","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Cria uma 'assinatura espiritual' falsa em um local, atraindo ou repelindo entidades de outros planos.","efeitos":[{"tipo":"UTILIDADE","categoria":"ISCA_ESPIRITUAL","detalhe":"Atrai ou repele entidades planares"}]},
  {"id":"ilusao_espirito_n5","nome":"Espirito","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Você se torna invisível para magias de detecção, selos e criaturas que caçam almas.","efeitos":[{"tipo":"CONDICAO","nome":"Invisibilidade Espiritual"}]},
  {"id":"ilusao_espirito_n6","nome":"Espirito","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Sua alma projeta a assinatura de uma entidade poderosa (um demônio maior, um anjo), causando pavor espiritual.","efeitos":[{"tipo":"CONDICAO","nome":"Pavor Espiritual"}]},
  {"id":"ilusao_camaleao_n2","nome":"Camaleão","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Um objeto pequeno copia o ambiente ao redor, tornando-se difícil de notar se estiver parado.","efeitos":[{"tipo":"CONDICAO","nome":"Camuflagem Estática (Objeto)"}]},
  {"id":"ilusao_camaleao_n3","nome":"Camaleão","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Você e seu equipamento copiam o cenário em movimento, mas com um leve atraso se correr.","efeitos":[{"tipo":"CONDICAO","nome":"Camuflagem em Movimento"}]},
  {"id":"ilusao_camaleao_n5","nome":"Camaleão","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"O efeito se estende a um grupo pequeno ou a uma montaria.","efeitos":[{"tipo":"CONDICAO","nome":"Camuflagem em Grupo"}]},
  {"id":"ilusao_camaleao_n6","nome":"Camaleão","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":6,"simbolo":"○○○○◙","lendaria":true,"custo_base":7,"descricao":"Você copia não só a imagem, mas a temperatura e o cheiro do ambiente, enganando cães de guarda e visão térmica.","efeitos":[{"tipo":"CONDICAO","nome":"Camuflagem Multissensorial (Imagem/Térmica/Cheiro)"}]},
  {"id":"ilusao_camaleao_n7","nome":"Camaleão","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Você se torna o próprio cenário. Não é apenas camuflagem; você é a parede, a árvore, como se sempre estivesse ali.","efeitos":[{"tipo":"CONDICAO","nome":"Fusão Absoluta ao Cenário"}]},
  {"id":"ilusao_ocultar_n2","nome":"Ocultar","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"requisito":"Técnica Intermediária","descricao":"Oculta a preparação de uma magia; ninguém percebe seu limiar ou mana facilmente.","efeitos":[{"tipo":"CONDICAO","nome":"Conjuração Oculta"}]},
  {"id":"ilusao_ocultar_n3","nome":"Ocultar","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Técnica Intermediária","descricao":"Oculta uma magia ativa; o efeito é visível, mas a origem e as runas são invisíveis.","efeitos":[{"tipo":"CONDICAO","nome":"Runas Ocultas"}]},
  {"id":"ilusao_ocultar_n5","nome":"Ocultar","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Técnica Intermediária","descricao":"Oculta sua própria presença mágica; para outros magos, você parece um humano comum sem circuito.","efeitos":[{"tipo":"CONDICAO","nome":"Circuito Suprimido"}]},
  {"id":"ilusao_ocultar_n6","nome":"Ocultar","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Intermediária","descricao":"Oculta uma área inteira. Qualquer magia lançada ali dentro não deixa rastro arcano.","efeitos":[{"tipo":"UTILIDADE","categoria":"ZONA_SEM_RASTRO","detalhe":"Magias na área não deixam rastro arcano"}]},
  {"id":"ilusao_ocultar_n7","nome":"Ocultar","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Técnica Intermediária","descricao":"Oculta a própria existência da magia no local. O universo 'esquece' que a magia aconteceu ali, anulando rastreamentos.","efeitos":[{"tipo":"UTILIDADE","categoria":"APAGAMENTO_ARCANO","detalhe":"Anula qualquer rastreamento retroativo"}]},
  {"id":"ilusao_sobrescrever_n1","nome":"Sobrescrever","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"requisito":"Técnica Avançada","descricao":"Sobrescreve a textura: o chão de pedra escorrega como gelo. Quem pisa, escorrega de verdade.","efeitos":[{"tipo":"CONDICAO","nome":"Chão Escorregadio Real"}]},
  {"id":"ilusao_sobrescrever_n2","nome":"Sobrescrever","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"requisito":"Técnica Avançada","descricao":"Sobrescreve a resistência: uma porta de madeira se torna rígida como aço contra impactos físicos.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"RIGIDEZ_ILUSORIA","magnitude":"Madeira com resistência de aço"}]},
  {"id":"ilusao_sobrescrever_n3","nome":"Sobrescrever","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Técnica Avançada","descricao":"Sobrescreve o peso: uma pena cai e esmaga o chão como se fosse uma bigorna, enquanto a magia durar.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"PESO_ILUSORIO"}]},
  {"id":"ilusao_sobrescrever_n4","nome":"Sobrescrever","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"requisito":"Técnica Avançada","descricao":"Sobrescreve o estado, o ar ao redor de um alvo se torna 'pesado como água', dificultando fisicamente seus movimentos.","efeitos":[{"tipo":"CONDICAO","nome":"Movimento Dificultado (Ar Denso)"}]},
  {"id":"ilusao_sobrescrever_n5","nome":"Sobrescrever","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Técnica Avançada","descricao":"Sobrescreve a integridade, uma ponte quebrada se torna sólida e suporta o peso de uma carruagem.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"INTEGRIDADE_ESTRUTURAL"}]},
  {"id":"ilusao_sobrescrever_n6","nome":"Sobrescrever","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Avançada","descricao":"Sobrescreve a letalidade: uma espada de madeira parece cortar carne e osso porque a ilusão de 'fio' foi imposta à matéria.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"LETALIDADE_ILUSORIA"}]},
  {"id":"ilusao_sobrescrever_n7","nome":"Sobrescrever","circulo":"Ilusão","macula":"DELIRIO_SENSORIAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Técnica Avançada","descricao":"Sobrescreve a natureza do elemento: você impõe que o fogo parece congelar, e as chamas causam uma sensação de frio intenso ao ponto de machucar.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"NATUREZA_ELEMENTAL"},{"tipo":"DANO","valor":7,"elemento":"CONCEITUAL","escala":"NIVEL_RUNA"}]},

  {"id":"alteracao_criacao_n1","nome":"Criação","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Cria um objeto pequeno e simples: uma chave, uma moeda.","efeitos":[{"tipo":"CRIACAO_OBJETO","porte":"PEQUENO_SIMPLES"}]},
  {"id":"alteracao_criacao_n2","nome":"Criação","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Cria um objeto médio simples: um copo, uma corda, uma caixa.","efeitos":[{"tipo":"CRIACAO_OBJETO","porte":"MEDIO_SIMPLES"}]},
  {"id":"alteracao_criacao_n3","nome":"Criação","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Cria um objeto complexo; uma espada longa, um arco, uma ferramenta de ferreiro mas com -1 no dado.","efeitos":[{"tipo":"CRIACAO_OBJETO","porte":"COMPLEXO","penalidadeDados":1}]},
  {"id":"alteracao_criacao_n4","nome":"Criação","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Cria um objeto mecânico: uma besta, uma fechadura elaborada, uma polia. Ou uma arma de qualidade normal.","efeitos":[{"tipo":"CRIACAO_OBJETO","porte":"MECANICO_OU_ARMA_NORMAL"}]},
  {"id":"alteracao_criacao_n5","nome":"Criação","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Cria um objeto de múltiplas partes: uma armadura completa, uma tenda montada. Ou uma arma de qualidade boa causando +1 de dano.","efeitos":[{"tipo":"CRIACAO_OBJETO","porte":"MULTIPLAS_PARTES","bonusDano":1}]},
  {"id":"alteracao_criacao_n6","nome":"Criação","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Cria algo que requer materiais específicos ou propriedades mágicas simples, ou uma arma de qualidade superior causando +2 de dano.","efeitos":[{"tipo":"CRIACAO_OBJETO","porte":"SUPERIOR_MAGICO_SIMPLES","bonusDano":2}]},
  {"id":"alteracao_criacao_n7","nome":"Criação","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Cria um objeto permanente e lendário. Indistinguível do real, pode receber runas eternas, ou uma arma de qualidade lendária causando +4 de dano.","efeitos":[{"tipo":"CRIACAO_OBJETO","porte":"LENDARIO_PERMANENTE","bonusDano":4}]},
  {"id":"alteracao_fisica_n1","nome":"Física (Alteração)","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Altera uma propriedade menor: temperatura, cor, textura superficial.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TEMPERATURA_COR_TEXTURA"}]},
  {"id":"alteracao_fisica_n2","nome":"Física (Alteração)","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Altera dureza ou flexibilidade de um objeto. Aço fica mais maleável, borracha fica levemente rígida.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"DUREZA_FLEXIBILIDADE"}]},
  {"id":"alteracao_fisica_n3","nome":"Física (Alteração)","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Altera o estado da matéria localmente e numa quantidade grande suficiente para caber em sua mão.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"ESTADO_MATERIA_LOCAL"}]},
  {"id":"alteracao_fisica_n4","nome":"Física (Alteração)","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Altera propriedades estruturais profundas: madeira com resistência de aço, pedra com leveza de cortiça.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"ESTRUTURAL_PROFUNDA"}]},
  {"id":"alteracao_fisica_n5","nome":"Física (Alteração)","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Altera propriedades químicas: torna algo corrosivo, inflamável, tóxico ao toque, sólido vira líquido, líquido vira gás.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"QUIMICA_E_FASE"}]},
  {"id":"alteracao_fisica_n6","nome":"Física (Alteração)","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Transforma um material completamente em outro. Ferro em vidro, ouro em chumbo.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"CONVERSAO_MATERIAL"}]},
  {"id":"alteracao_fisica_n7","nome":"Física (Alteração)","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Altera múltiplas propriedades simultaneamente ou manipula propriedades que não fazem sentido com o material original.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"MULTIPLAS_PROPRIEDADES_PARADOXAIS"}]},
  {"id":"alteracao_espaco_n3","nome":"Espaço","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Arcanismo 4","descricao":"Distorce a trajetória local. Projéteis e golpes desviam de você ao entrar no seu espaço pessoal, como se o ar o repelisse.","efeitos":[{"tipo":"CONDICAO","nome":"Desvio Espacial de Projéteis"}]},
  {"id":"alteracao_espaco_n4","nome":"Espaço","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"requisito":"Arcanismo 4","descricao":"Cria um pequeno bolsão dimensional (tamanho de uma mochila) para guardar objetos inanimados, ou realiza um 'Passo do Vazio' (teletransporte de até 5 metros).","efeitos":[{"tipo":"ALCANCE","distancia":5,"unidade":"METROS"},{"tipo":"UTILIDADE","categoria":"TELEPORTE_OU_BOLSAO","detalhe":"Passo do Vazio 5m ou bolsão dimensional"}]},
  {"id":"alteracao_espaco_n5","nome":"Espaço","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Arcanismo 4","descricao":"Dobra o espaço de uma área. Corredores se tornam labirintos infinitos, portas levam a lugares errados, e a distância entre dois pontos se estica.","efeitos":[{"tipo":"UTILIDADE","categoria":"DOBRA_ESPACIAL","detalhe":"Labirinto e distorção de distâncias"}]},
  {"id":"alteracao_espaco_n6","nome":"Espaço","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Arcanismo 4","descricao":"Teletransporte de longo alcance (até 1 km) para lugares que você já viu, ou cria uma sala dimensional estável e habitável do tamanho de um quarto.","efeitos":[{"tipo":"ALCANCE","distancia":1000,"unidade":"METROS"},{"tipo":"UTILIDADE","categoria":"TELEPORTE_LONGO_OU_SALA","detalhe":"1 km ou sala dimensional habitável"}]},
  {"id":"alteracao_espaco_n7","nome":"Espaço","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Arcanismo 4","descricao":"Rasga o tecido do espaço. Cria fendas bidimensionais que cortam qualquer matéria (ignorando defesa física) ou estabelece uma dimensão de bolso inteira.","efeitos":[{"tipo":"DANO","valor":7,"elemento":"ESPACIAL_IGNORA_DEFESA","escala":"NIVEL_RUNA"},{"tipo":"UTILIDADE","categoria":"DIMENSAO_BOLSO","detalhe":"Fenda que ignora defesa física ou dimensão casa"}]},
  {"id":"alteracao_tempo_n2","nome":"Tempo","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"requisito":"Arcanismo 4","descricao":"Acelera um processo simples por alguns segundos. Uma tocha queima rápido, gelo derrete mais rápido.","efeitos":[{"tipo":"UTILIDADE","categoria":"ACELERACAO_TEMPORAL","detalhe":"Acelera processo simples por segundos"}]},
  {"id":"alteracao_tempo_n3","nome":"Tempo","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Arcanismo 4","descricao":"Desacelera um alvo por uma rodada inteira. Ele se move -2 espaços ou 4 metros de seu deslocamento.","efeitos":[{"tipo":"PENALIDADE","alvo":"ALVO","atributo":"DESLOCAMENTO","valor":2,"unidade":"ESPACOS"},{"tipo":"CONDICAO","nome":"Desacelerado","duracao":"1 rodada"}]},
  {"id":"alteracao_tempo_n4","nome":"Tempo","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"requisito":"Arcanismo 4","descricao":"Acelera a si mesmo. Consegue realizar uma ação menor assim que essa runa é ativada.","efeitos":[{"tipo":"UTILIDADE","categoria":"ACAO_EXTRA","detalhe":"Realiza 1 ação menor imediata"}]},
  {"id":"alteracao_tempo_n5","nome":"Tempo","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Arcanismo 4","descricao":"Acelera a si mesmo ao ponto de realizar uma ação de 1PA livremente, ou desacelera algo ao ponto que ele fica 50% mais devagar.","efeitos":[{"tipo":"UTILIDADE","categoria":"ACAO_1PA_LIVRE","detalhe":"1 ação de 1 PA livremente ou alvo 50% mais devagar"}]},
  {"id":"alteracao_tempo_n6","nome":"Tempo","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Arcanismo 4","descricao":"Acelera ou diminui o tempo em 2 segundos, podendo congelar brevemente o tempo aonde você toca ou dentro de uma aura, presença ou Focal.","efeitos":[{"tipo":"CONDICAO","nome":"Estase Temporal","duracao":"2 segundos"}]},
  {"id":"alteracao_tempo_n7","nome":"Tempo","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Arcanismo 4","descricao":"Congela o tempo por 5 segundos.","efeitos":[{"tipo":"CONDICAO","nome":"Tempo Congelado","duracao":"5 segundos"}]},
  {"id":"alteracao_tamanho_n2","nome":"Tamanho","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Altera em 25%. Um objeto se torna notavelmente diferente.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TAMANHO","magnitude":"±25%"}]},
  {"id":"alteracao_tamanho_n3","nome":"Tamanho","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Altera em 50%. Metade do tamanho ou uma vez e meia maior.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TAMANHO","magnitude":"±50%"}]},
  {"id":"alteracao_tamanho_n4","nome":"Tamanho","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Dobra ou reduz à metade. Uma pessoa vira do tamanho de uma criança.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TAMANHO","magnitude":"2x ou 0.5x"}]},
  {"id":"alteracao_tamanho_n5","nome":"Tamanho","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Aumenta 2.5 vezes. Um cavalo vira do tamanho de um cachorro.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TAMANHO","magnitude":"2.5x"}]},
  {"id":"alteracao_tamanho_n6","nome":"Tamanho","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Altera em 3 vezes. Um cavalo cabe na palma da mão, ou uma adaga vira uma lança.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TAMANHO","magnitude":"3x"}]},
  {"id":"alteracao_tamanho_n7","nome":"Tamanho","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Altera em 5 vezes ou mais. Uma casa vira uma miniatura, um anel vira um portão.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TAMANHO","magnitude":"5x+"}]},
  {"id":"alteracao_peso_n1","nome":"Peso","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Altera em 10%. Uma diferença sutil, quase imperceptível.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"PESO","magnitude":"±10%"}]},
  {"id":"alteracao_peso_n2","nome":"Peso","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Altera em 25%. Uma espada parece mais leve ou mais pesada ao empunhar.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"PESO","magnitude":"±25%"}]},
  {"id":"alteracao_peso_n3","nome":"Peso","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Altera em 50%. Um homem de 80kg pesa 40kg ou 120kg.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"PESO","magnitude":"±50%"}]},
  {"id":"alteracao_peso_n4","nome":"Peso","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Dobra ou reduz à metade. Uma bigorna pode ser carregada, uma pena vira impossível de levantar.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"PESO","magnitude":"2x ou 0.5x"}]},
  {"id":"alteracao_peso_n5","nome":"Peso","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Altera em 5 vezes. Um seixo pesa como uma pedra, um tronco flutua como palha.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"PESO","magnitude":"5x"}]},
  {"id":"alteracao_peso_n6","nome":"Peso","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Altera em 10 vezes. O chão cede sob uma moeda, ou uma carroça flutua nas mãos.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"PESO","magnitude":"10x"}]},
  {"id":"alteracao_peso_n7","nome":"Peso","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Torna algo quase sem peso ou impossivelmente pesado. Uma montanha pode ser movida, ou uma pena ancora um navio.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"PESO","magnitude":"Extremo"}]},
  {"id":"alteracao_envelopar_n1","nome":"Envelopar","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"requisito":"Técnica Intermediária","descricao":"Envelopa um objeto pequeno por alguns turnos. Uma moeda, uma adaga curta.","efeitos":[{"tipo":"UTILIDADE","categoria":"ENVELOPAR_MANA","detalhe":"Objeto pequeno por alguns turnos"}]},
  {"id":"alteracao_envelopar_n2","nome":"Envelopar","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"requisito":"Técnica Intermediária","descricao":"Envelopa um objeto médio por uma cena inteira. Uma espada, um cajado.","efeitos":[{"tipo":"UTILIDADE","categoria":"ENVELOPAR_MANA","detalhe":"Objeto médio por uma cena"}]},
  {"id":"alteracao_envelopar_n3","nome":"Envelopar","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Técnica Intermediária","descricao":"Envelopa um objeto grande ou arma de duas mãos.","efeitos":[{"tipo":"UTILIDADE","categoria":"ENVELOPAR_MANA","detalhe":"Objeto grande ou arma de duas mãos"}]},
  {"id":"alteracao_envelopar_n4","nome":"Envelopar","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"requisito":"Técnica Intermediária","descricao":"Envelopa uma armadura completa ou escudo grande.","efeitos":[{"tipo":"UTILIDADE","categoria":"ENVELOPAR_MANA","detalhe":"Armadura completa ou escudo grande"}]},
  {"id":"alteracao_envelopar_n5","nome":"Envelopar","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Técnica Intermediária","descricao":"Envelopa uma estrutura: uma porta, uma parede, um pilar.","efeitos":[{"tipo":"UTILIDADE","categoria":"ENVELOPAR_MANA","detalhe":"Estrutura (porta, parede, pilar)"}]},
  {"id":"alteracao_envelopar_n6","nome":"Envelopar","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Intermediária","descricao":"Envelopa permanentemente, enquanto você mantiver mana fluindo. O objeto se torna parte do seu circuito.","efeitos":[{"tipo":"UTILIDADE","categoria":"ENVELOPAR_PERMANENTE","detalhe":"Objeto integra seu circuito"}]},
  {"id":"alteracao_envelopar_n7","nome":"Envelopar","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Técnica Intermediária","descricao":"Envelopa algo vivo ou uma área inteira. Uma pessoa, uma sala, um campo pequeno.","efeitos":[{"tipo":"UTILIDADE","categoria":"ENVELOPAR_VIVO_OU_AREA","detalhe":"Ser vivo ou área"}]},
  {"id":"alteracao_inversao_n2","nome":"Inversão","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"requisito":"Técnica Avançada","descricao":"Inverte propriedades físicas simples. Quente vira frio, leve vira pesado.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"INVERSAO_FISICA_SIMPLES"}]},
  {"id":"alteracao_inversao_n3","nome":"Inversão","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Técnica Avançada","descricao":"Inverte propriedades elementares básicas. Fogo vira gelo, luz vira sombra.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"INVERSAO_ELEMENTAL"}]},
  {"id":"alteracao_inversao_n4","nome":"Inversão","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"requisito":"Técnica Avançada","descricao":"Inverte dano em cura ou cura em dano com 25% de efetividade.","efeitos":[{"tipo":"UTILIDADE","categoria":"INVERSAO_DANO_CURA","detalhe":"25% de efetividade"}]},
  {"id":"alteracao_inversao_n5","nome":"Inversão","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Técnica Avançada","descricao":"Inverte magnitude temporal. Lentidão extrema acumula energia para um único instante devastador.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"INVERSAO_MAGNITUDE_TEMPORAL"}]},
  {"id":"alteracao_inversao_n6","nome":"Inversão","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Avançada","descricao":"Inverte proporção causa-efeito. Um peteleco tem a força de um chute, um sopro tem a força de um furacão. Inverte dano em cura ou cura em dano com 50% de efetividade.","efeitos":[{"tipo":"UTILIDADE","categoria":"INVERSAO_DANO_CURA","detalhe":"50% de efetividade e inversão causa-efeito"}]},
  {"id":"alteracao_inversao_n7","nome":"Inversão","circulo":"Alteração","macula":"DISTORCAO_MATERIA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Técnica Avançada","descricao":"Inverte completamente conceitos abstratos ou múltiplas propriedades simultaneamente. Sorte vira azar, vida vira morte, existência vira ausência.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"INVERSAO_CONCEITUAL_ABSOLUTA"}]},

  {"id":"multiplicacao_quantidade_falsa_n1","nome":"Quantidade Falsa","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Cria uma cópia ilusória de um objeto pequeno. Desaparecem ao toque.","efeitos":[{"tipo":"UTILIDADE","categoria":"COPIA_ILUSORIA","detalhe":"Objeto pequeno; some ao toque"}]},
  {"id":"multiplicacao_quantidade_falsa_n2","nome":"Quantidade Falsa","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Cópias duram uma cena, mas se desfazem com um golpe.","efeitos":[{"tipo":"CONDICAO","nome":"Cópias Ilusórias","duracao":"1 cena (ou 1 golpe)"}]},
  {"id":"multiplicacao_quantidade_falsa_n3","nome":"Quantidade Falsa","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Cópias fazem som e movimento, enganando à distância, mas sendo facilmente vistas como algo falso de perto.","efeitos":[{"tipo":"UTILIDADE","categoria":"COPIAS_ANIMADAS","detalhe":"Som e movimento à distância"}]},
  {"id":"multiplicacao_quantidade_falsa_n4","nome":"Quantidade Falsa","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Um observador casual não distingue as reais das falsas sem fazer um teste de INT+ Percepção DIF 4.","efeitos":[{"tipo":"SAVE_DC","atributo":"INT+PERCEPCAO","valor":4,"condicaoFalha":"Não distingue cópia falsa"}]},
  {"id":"multiplicacao_quantidade_falsa_n5","nome":"Quantidade Falsa","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Cópias imitam ações mais complicadas como correr, atacar, defender.","efeitos":[{"tipo":"UTILIDADE","categoria":"COPIAS_COMBATE_ILUSORIO","detalhe":"Imitam correr, atacar e defender"}]},
  {"id":"multiplicacao_quantidade_verdadeira_n4","nome":"Quantidade Verdadeira","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Cópias funcionam como o original em todos os aspectos (+1 PM por cópia extra).","efeitos":[{"tipo":"UTILIDADE","categoria":"DUPLICACAO_REAL","detalhe":"Funciona como original (+1 PM por cópia extra)"}]},
  {"id":"multiplicacao_quantidade_verdadeira_n5","nome":"Quantidade Verdadeira","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Cópias de armas e armaduras mantêm o dano e a defesa.","efeitos":[{"tipo":"UTILIDADE","categoria":"DUPLICACAO_EQUIPAMENTO","detalhe":"Mantém dano e defesa originais"}]},
  {"id":"multiplicacao_quantidade_verdadeira_n6","nome":"Quantidade Verdadeira","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Cópias de criaturas simples agem de forma autônoma por uma cena.","efeitos":[{"tipo":"CONDICAO","nome":"Clones Autônomos (Criatura Simples)","duracao":"1 cena"}]},
  {"id":"multiplicacao_quantidade_verdadeira_n7","nome":"Quantidade Verdadeira","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Indistinguíveis do original, mesmo sob escrutínio mágico.","efeitos":[{"tipo":"UTILIDADE","categoria":"DUPLICACAO_PERFEITA","detalhe":"Indistinguível até sob escrutínio mágico"}]},
  {"id":"multiplicacao_propagar_n1","nome":"Propagar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Efeito pula para 1 alvo adjacente com metade da potência.","efeitos":[{"tipo":"UTILIDADE","categoria":"PROPAGACAO","detalhe":"+1 alvo adjacente com 50% de potência"}]},
  {"id":"multiplicacao_propagar_n2","nome":"Propagar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Pula para 2 alvos. A potência se mantém em 75%.","efeitos":[{"tipo":"UTILIDADE","categoria":"PROPAGACAO","detalhe":"+2 alvos com 75% de potência"}]},
  {"id":"multiplicacao_propagar_n3","nome":"Propagar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Pula para 2 alvos. A potência se mantém integral.","efeitos":[{"tipo":"UTILIDADE","categoria":"PROPAGACAO","detalhe":"+2 alvos com 100% de potência"}]},
  {"id":"multiplicacao_propagar_n4","nome":"Propagar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Pula para 3 alvos em um raio de 5 metros pequeno.","efeitos":[{"tipo":"AREA","raio":5,"unidade":"METROS"},{"tipo":"UTILIDADE","categoria":"PROPAGACAO","detalhe":"+3 alvos"}]},
  {"id":"multiplicacao_propagar_n5","nome":"Propagar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Pula para todos os alvos em um raio de 10 metros.","efeitos":[{"tipo":"AREA","raio":10,"unidade":"METROS"},{"tipo":"UTILIDADE","categoria":"PROPAGACAO","detalhe":"Todos os alvos na área"}]},
  {"id":"multiplicacao_propagar_n7","nome":"Propagar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Pula indefinidamente enquanto houver alvos vivos.","efeitos":[{"tipo":"UTILIDADE","categoria":"PROPAGACAO_INFINITA","detalhe":"Pula indefinidamente entre alvos vivos"}]},
  {"id":"multiplicacao_exponencializar_n2","nome":"Exponencializar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"requisito":"Técnica Intermediária","descricao":"Suprime uma runa de nível 2 e libera com +2 níveis.","efeitos":[{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA_NIVEL_2","deltaNivel":2},{"tipo":"CONDICAO","nome":"Vulnerável na Preparação"}]},
  {"id":"multiplicacao_exponencializar_n3","nome":"Exponencializar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Técnica Intermediária","descricao":"Suprime uma runa de nível 3 e libera com +2 níveis.","efeitos":[{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA_NIVEL_3","deltaNivel":2},{"tipo":"CONDICAO","nome":"Vulnerável na Preparação"}]},
  {"id":"multiplicacao_exponencializar_n4","nome":"Exponencializar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"requisito":"Técnica Intermediária","descricao":"Suprime uma runa de nível 4 e libera com +2 níveis.","efeitos":[{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA_NIVEL_4","deltaNivel":2},{"tipo":"CONDICAO","nome":"Vulnerável na Preparação"}]},
  {"id":"multiplicacao_exponencializar_n5","nome":"Exponencializar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Técnica Intermediária","descricao":"Suprime uma runa de nível 5 e libera com +2 níveis. Acesso aos níveis lendários.","efeitos":[{"tipo":"MODIFICADOR_RUNA","alvo":"RUNA_NIVEL_5","deltaNivel":2},{"tipo":"CONDICAO","nome":"Vulnerável na Preparação"}]},
  {"id":"multiplicacao_exponencializar_n6","nome":"Exponencializar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Intermediária","descricao":"Suprime qualquer runa e a libera no nível 6 (lendário).","efeitos":[{"tipo":"UTILIDADE","categoria":"ELEVAR_LENDARIO","detalhe":"Libera qualquer runa no nível 6"}]},
  {"id":"multiplicacao_exponencializar_n7","nome":"Exponencializar","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Técnica Intermediária","descricao":"Suprime qualquer runa e a libera no nível 7 (mítico). Se interrompido, o efeito colapsa sobre você.","efeitos":[{"tipo":"UTILIDADE","categoria":"ELEVAR_MITICO","detalhe":"Libera qualquer runa no nível 7; colapso se interrompido"}]},
  {"id":"multiplicacao_fracionamento_n1","nome":"Fracionamento","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"requisito":"Técnica Avançada","descricao":"Separa 1 propriedade de um objeto (peso, dureza, afiação) e a reduz pela metade.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"FRACIONAR_1_PROPRIEDADE","magnitude":"50%"}]},
  {"id":"multiplicacao_fracionamento_n2","nome":"Fracionamento","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"requisito":"Técnica Avançada","descricao":"Separa 2 propriedades. Você pode transferir metade de uma para outro objeto.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TRANSFERIR_2_PROPRIEDADES","magnitude":"50%"}]},
  {"id":"multiplicacao_fracionamento_n3","nome":"Fracionamento","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Técnica Avançada","descricao":"Separa 3 propriedades. A transferência é total: o que sai de um entra no outro.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TRANSFERIR_3_PROPRIEDADES","magnitude":"100%"}]},
  {"id":"multiplicacao_fracionamento_n4","nome":"Fracionamento","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"requisito":"Técnica Avançada","descricao":"Fraciona um alvo vivo (força, velocidade, resistência). Reduz uma para aumentar outra equivalente.","efeitos":[{"tipo":"UTILIDADE","categoria":"REDISTRIBUIR_ATRIBUTOS","detalhe":"Reduz um atributo vivo para aumentar outro"}]},
  {"id":"multiplicacao_fracionamento_n5","nome":"Fracionamento","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Técnica Avançada","descricao":"Fraciona múltiplas propriedades simultaneamente. O equilíbrio se mantém: nada se cria, tudo se redistribui.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"REDISTRIBUICAO_MULTIPLA"}]},
  {"id":"multiplicacao_fracionamento_n6","nome":"Fracionamento","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Avançada","descricao":"Fraciona propriedades conceituais (sorte, memória, vontade). O preço é proporcional ao que se move.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"FRACIONAMENTO_CONCEITUAL"}]},
  {"id":"multiplicacao_fracionamento_n7","nome":"Fracionamento","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Técnica Avançada","descricao":"Fraciona a essência de um ser. O que você tira dele pode ser dado a outro, permanentemente.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TRANSFERENCIA_ESSENCIA_PERMANENTE"}]},
  {"id":"multiplicacao_repeticao_n3","nome":"Repetição","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"requisito":"Técnica Avançada","descricao":"Repete uma ação física simples (um golpe, um passo) 1 vez com metade da potência.","efeitos":[{"tipo":"UTILIDADE","categoria":"REPETIR_ACAO","detalhe":"+1 repetição com 50% de potência"}]},
  {"id":"multiplicacao_repeticao_n5","nome":"Repetição","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"requisito":"Técnica Avançada","descricao":"Repete uma ação ou efeito com potência total.","efeitos":[{"tipo":"UTILIDADE","categoria":"REPETIR_ACAO","detalhe":"+1 repetição com 100% de potência"}]},
  {"id":"multiplicacao_repeticao_n6","nome":"Repetição","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"requisito":"Técnica Avançada","descricao":"Repete uma vez adicional um efeito.","efeitos":[{"tipo":"UTILIDADE","categoria":"REPETIR_EFEITO","detalhe":"Repete efeito +1 vez adicional"}]},
  {"id":"multiplicacao_repeticao_n7","nome":"Repetição","circulo":"Multiplicação","macula":"ECO_FRACTAL","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"requisito":"Técnica Avançada","descricao":"Repete duas vezes adicionais algo, causando +1 de dano por repetição.","efeitos":[{"tipo":"UTILIDADE","categoria":"REPETIR_EFEITO","detalhe":"Repete +2 vezes adicionais"},{"tipo":"DANO","valor":1,"escala":"POR_REPETICAO"}]},

  {"id":"miscelaneas_manipulacao_n1","nome":"Manipulação","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Move objetos muito leves (moedas, penas, folhas) com um gesto sutil.","efeitos":[{"tipo":"UTILIDADE","categoria":"TELECINESE","detalhe":"Move objetos muito leves"}]},
  {"id":"miscelaneas_manipulacao_n2","nome":"Manipulação","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Levanta objetos pequenos (livros, adagas, taças) e os manipula com precisão.","efeitos":[{"tipo":"UTILIDADE","categoria":"TELECINESE","detalhe":"Manipula objetos pequenos com precisão"}]},
  {"id":"miscelaneas_manipulacao_n3","nome":"Manipulação","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Controla objetos médios (espadas, cadeiras, escudos) em combate, arremessando ou defendendo.","efeitos":[{"tipo":"DANO","valor":3,"elemento":"CINETICO","escala":"NIVEL_RUNA"},{"tipo":"UTILIDADE","categoria":"TELECINESE","detalhe":"Arremessa ou defende com objetos médios"}]},
  {"id":"miscelaneas_manipulacao_n4","nome":"Manipulação","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Manipula objetos pesados (barris, troncos, portas) ou múltiplos objetos simultaneamente.","efeitos":[{"tipo":"UTILIDADE","categoria":"TELECINESE","detalhe":"Objetos pesados ou múltiplos objetos"}]},
  {"id":"miscelaneas_manipulacao_n5","nome":"Manipulação","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Controla o equivalente a uma pessoa em peso. Pode levantar um aliado ou arremessar um inimigo.","efeitos":[{"tipo":"CONDICAO","nome":"Arremessado / Levitado"}]},
  {"id":"miscelaneas_manipulacao_n6","nome":"Manipulação","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Manipula objetos enormes (carroças, pedregulhos, estruturas pequenas) com fluidez.","efeitos":[{"tipo":"UTILIDADE","categoria":"TELECINESE","detalhe":"Objetos enormes com fluidez"}]},
  {"id":"miscelaneas_manipulacao_n7","nome":"Manipulação","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Controla dezenas de objetos ao mesmo tempo com precisão cirúrgica, ou move massas colossais como se fossem plumas.","efeitos":[{"tipo":"UTILIDADE","categoria":"TELECINESE_COLOSSAL","detalhe":"Dezenas de objetos ou massas colossais"}]},
  {"id":"miscelaneas_vida_n2","nome":"Vida","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Revigora um alvo exausto, concedendo energia para mais algumas horas de atividade.","efeitos":[{"tipo":"UTILIDADE","categoria":"REVIGORAR","detalhe":"Remove exaustão por algumas horas"}]},
  {"id":"miscelaneas_vida_n5","nome":"Vida","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Explosão vital. Um alvo ganha força e velocidade sobre-humanas por uma cena, ao custo de envelhecimento leve depois.","efeitos":[{"tipo":"CONDICAO","nome":"Explosão Vital (FOR/DEX Sobre-humanas)","duracao":"1 cena"}]},
  {"id":"miscelaneas_vida_n7","nome":"Vida","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Imortalidade temporária. O alvo não pode morrer enquanto a magia durar; feridas letais se fecham antes de matar.","efeitos":[{"tipo":"CONDICAO","nome":"Imortalidade Temporária"}]},
  {"id":"miscelaneas_entropia_n1","nome":"Entropia","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Murcha uma flor, azeda leite, mata insetos pequenos ao toque.","efeitos":[{"tipo":"UTILIDADE","categoria":"DECADENCIA_MENOR","detalhe":"Murcha plantas e mata insetos ao toque"}]},
  {"id":"miscelaneas_entropia_n3","nome":"Entropia","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Drena vitalidade, necrose localizada. O alvo envelhece visivelmente, cabelos embranquecem, força some.","efeitos":[{"tipo":"DANO","valor":3,"elemento":"ENTROPIA","escala":"NIVEL_RUNA"},{"tipo":"CONDICAO","nome":"Necrose / Envelhecimento"}]},
  {"id":"miscelaneas_entropia_n5","nome":"Entropia","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Toque da morte. Um alvo com menos da metade da vida cai inconsciente e morre em minutos sem intervenção.","efeitos":[{"tipo":"CONDICAO","nome":"Inconsciente / Morrendo (se PV < 50%)"}]},
  {"id":"miscelaneas_entropia_n7","nome":"Entropia","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"A morte se torna inevitável. O alvo não pode ser curado, regenerado ou salvo por magia. O destino está selado.","efeitos":[{"tipo":"CONDICAO","nome":"Morte Inevitável (Sem Cura/Regeneração)"}]},
  {"id":"miscelaneas_cura_n1","nome":"Cura","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Alivia dor e fecha cortes superficiais. Um curativo mágico (cura Nível da Runa + MoS).","efeitos":[{"tipo":"CURA","valorBase":1,"escala":"NIVEL_RUNA_MAIS_MOS"}]},
  {"id":"miscelaneas_cura_n2","nome":"Cura","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Cura ferimentos leves: torções, queimaduras pequenas, hematomas profundos (cura Nível da Runa + MoS).","efeitos":[{"tipo":"CURA","valorBase":2,"escala":"NIVEL_RUNA_MAIS_MOS"}]},
  {"id":"miscelaneas_cura_n3","nome":"Cura","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Cura ferimentos moderados: cortes profundos, fraturas simples, queimaduras graves (cura Nível da Runa + MoS).","efeitos":[{"tipo":"CURA","valorBase":3,"escala":"NIVEL_RUNA_MAIS_MOS"}]},
  {"id":"miscelaneas_cura_n4","nome":"Cura","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Cura ferimentos sérios: ossos quebrados, queimaduras extensas, venenos fracos (cura Nível da Runa + MoS).","efeitos":[{"tipo":"CURA","valorBase":4,"escala":"NIVEL_RUNA_MAIS_MOS"}]},
  {"id":"miscelaneas_cura_n5","nome":"Cura","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Cura ferimentos críticos: órgãos perfurados, membros esmagados, doenças graves (cura Nível da Runa + MoS).","efeitos":[{"tipo":"CURA","valorBase":5,"escala":"NIVEL_RUNA_MAIS_MOS"}]},
  {"id":"miscelaneas_cura_n6","nome":"Cura","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Regeneração completa. Membros perdidos crescem de volta, cicatrizes somem, o corpo volta ao auge (cura Nível da Runa + MoS).","efeitos":[{"tipo":"CURA","valorBase":6,"escala":"NIVEL_RUNA_MAIS_MOS"},{"tipo":"UTILIDADE","categoria":"REGENERACAO","detalhe":"Regenera membros perdidos"}]},
  {"id":"miscelaneas_cura_n7","nome":"Cura","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Ressurreição recente. Traz de volta alguém que morreu há menos de um minuto, se o corpo estiver intacto.","efeitos":[{"tipo":"CURA","valorBase":7,"escala":"NIVEL_RUNA_MAIS_MOS"},{"tipo":"UTILIDADE","categoria":"RESSURREICAO","detalhe":"Morte há < 1 minuto com corpo intacto"}]},
  {"id":"miscelaneas_metamorfose_n1","nome":"Metamorfose","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":1,"simbolo":"○","lendaria":false,"custo_base":2,"descricao":"Mudança cosmética: cor de pele, olhos, cabelo, pequenas marcas.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"COSMETICA_CORPORAL"}]},
  {"id":"miscelaneas_metamorfose_n2","nome":"Metamorfose","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Mudança parcial: garras, presas, escamas localizadas, orelhas pontudas.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"TRACOS_ANIMAIS_PARCIAIS"}]},
  {"id":"miscelaneas_metamorfose_n3","nome":"Metamorfose","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Mudança estrutural leve: braços mais longos, cauda, altura alterada em até 30cm.","efeitos":[{"tipo":"TRANSMUTACAO","propriedade":"ESTRUTURA_CORPORAL_LEVE"}]},
  {"id":"miscelaneas_metamorfose_n4","nome":"Metamorfose","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Metamorfose em animal de porte similar ao seu, mantendo seus atributos mentais.","efeitos":[{"tipo":"CONDICAO","nome":"Forma Animal (Porte Similar)"}]},
  {"id":"miscelaneas_metamorfose_n5","nome":"Metamorfose","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Metamorfose em animal maior ou menor (até o dobro ou metade do seu tamanho).","efeitos":[{"tipo":"CONDICAO","nome":"Forma Animal (2x ou 0.5x)"}]},
  {"id":"miscelaneas_metamorfose_n6","nome":"Metamorfose","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Metamorfose em criatura fantástica menor (drake, quimera parcial, sereia).","efeitos":[{"tipo":"CONDICAO","nome":"Forma Fantástica Menor"}]},
  {"id":"miscelaneas_metamorfose_n7","nome":"Metamorfose","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Metamorfose total em qualquer forma que você já tenha estudado ou tocado, mantendo sua mente intacta.","efeitos":[{"tipo":"CONDICAO","nome":"Metamorfose Total Irrestrita"}]},
  {"id":"miscelaneas_sol_n2","nome":"Sol","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Luz intensa. Cega quem olha diretamente, purifica água e alimentos, afasta criaturas da sombra.","efeitos":[{"tipo":"CONDICAO","nome":"Cego"},{"tipo":"UTILIDADE","categoria":"PURIFICACAO","detalhe":"Purifica água/alimentos e afasta sombras"}]},
  {"id":"miscelaneas_sol_n3","nome":"Sol","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Calor radiante. Queima criaturas das trevas, purifica áreas amaldiçoadas, ilumina um campo.","efeitos":[{"tipo":"DANO","valor":3,"elemento":"RADIANTE_TREVAS","escala":"NIVEL_RUNA"},{"tipo":"UTILIDADE","categoria":"PURIFICACAO","detalhe":"Purifica áreas amaldiçoadas"}]},
  {"id":"miscelaneas_sol_n4","nome":"Sol","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Raio solar concentrado. Um feixe de luz pura que queima e perfura como uma lança.","efeitos":[{"tipo":"DANO","valor":4,"elemento":"SOLAR","escala":"NIVEL_RUNA"}]},
  {"id":"miscelaneas_sol_n6","nome":"Sol","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Amanhecer forçado. Uma explosão de luz e calor que imita o nascer do sol, purificando uma área vasta.","efeitos":[{"tipo":"DANO","valor":6,"elemento":"SOLAR","escala":"NIVEL_RUNA"},{"tipo":"UTILIDADE","categoria":"PURIFICACAO_VASTA","detalhe":"Explosão solar que purifica área vasta"}]},
  {"id":"miscelaneas_lua_n2","nome":"Lua","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Influência sutil. Induz sonolência, melancolia ou introspecção em alvos próximos.","efeitos":[{"tipo":"CONDICAO","nome":"Sonolência / Melancolia"}]},
  {"id":"miscelaneas_lua_n3","nome":"Lua","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Maré interna. Afeta fluidos corporais: causa náusea, tontura, ou acelera sangramentos.","efeitos":[{"tipo":"CONDICAO","nome":"Náusea / Tontura / Sangramento Acelerado"}]},
  {"id":"miscelaneas_lua_n4","nome":"Lua","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":4,"simbolo":"○○○○","lendaria":false,"custo_base":5,"descricao":"Véu de ilusão. A luz da lua cria miragens convincentes, esconde caminhos, confunde direções.","efeitos":[{"tipo":"CONDICAO","nome":"Confusão / Miragem Lunar"}]},
  {"id":"miscelaneas_lua_n6","nome":"Lua","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Eclipse pessoal. Você se torna um foco de escuridão lunar, anulando luz, magia solar e esperança na área.","efeitos":[{"tipo":"CONDICAO","nome":"Eclipse Lunar (Anula Luz e Magia Solar)"}]},
  {"id":"miscelaneas_sorte_n2","nome":"Sorte","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":2,"simbolo":"○○","lendaria":false,"custo_base":3,"descricao":"Pequeno golpe de sorte. Um inimigo tropeça, uma flecha desvia por um fio, você acha o que procura.","efeitos":[{"tipo":"UTILIDADE","categoria":"PROBABILIDADE_MENOR","detalhe":"Golpe de sorte pontual"}]},
  {"id":"miscelaneas_sorte_n3","nome":"Sorte","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":3,"simbolo":"○○○","lendaria":false,"custo_base":4,"descricao":"Sorte sustentada. Por uma cena, coisas improváveis acontecem a seu favor com frequência.","efeitos":[{"tipo":"CONDICAO","nome":"Sorte Sustentada","duracao":"1 cena"}]},
  {"id":"miscelaneas_sorte_n5","nome":"Sorte","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":5,"simbolo":"○○○○○","lendaria":false,"custo_base":6,"descricao":"Azar forçado. Um inimigo erra golpes que acertaria, armas falham, planos desmoronam por detalhes.","efeitos":[{"tipo":"CONDICAO","nome":"Azar Forçado"}]},
  {"id":"miscelaneas_sorte_n6","nome":"Sorte","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":6,"simbolo":"○○○○○◙","lendaria":true,"custo_base":7,"descricao":"Destino manipulado. Você escolhe um evento improvável e ele acontece, desde que não seja impossível.","efeitos":[{"tipo":"UTILIDADE","categoria":"MANIPULAR_DESTINO","detalhe":"Evento improvável acontece"}]},
  {"id":"miscelaneas_sorte_n7","nome":"Sorte","circulo":"Miscelâneas","macula":"ENTROPIA_ARCANA","nivel":7,"simbolo":"○○○○○◙◙","lendaria":true,"custo_base":8,"descricao":"Probabilidade quebrada. Eventos com 1% de chance acontecem sempre; eventos com 99% de chance falham.","efeitos":[{"tipo":"UTILIDADE","categoria":"PROBABILIDADE_QUEBRADA","detalhe":"Inverte probabilidades extremas"}]}
];

===FILE: src/game/dice.ts===
import type { DiceRollResult, MoSTier } from '@/types/game';

export function rollD6(): number {
  return Math.floor(Math.random() * 6) + 1;
}

export function getRepeatPenaltyDice(timesUsedThisTurn: number): number {
  return Math.min(3, Math.max(0, timesUsedThisTurn));
}

export function classifyMoS(mos: number): MoSTier {
  if (mos < 0) return 'FAIL';
  if (mos === 0) return 'PARTIAL';
  if (mos <= 2) return 'BASIC';
  return 'CRITICAL';
}

export function rollDicePool(params: {
  baseDice: number;
  difficulty: number;
  repeatPenalty?: number;
  exhaustedPenalty?: number;
}): DiceRollResult {
  const repeatPenalty = params.repeatPenalty ?? 0;
  const exhaustedPenalty = params.exhaustedPenalty ?? 0;
  const diceCount = Math.max(0, params.baseDice - repeatPenalty - exhaustedPenalty);

  const rolls = Array.from({ length: diceCount }, () => rollD6());
  const successes = rolls.filter((face) => face === 6).length;
  const mos = successes - params.difficulty;

  return {
    rolls,
    diceCount,
    repeatPenalty,
    exhaustedPenalty,
    successes,
    difficulty: params.difficulty,
    mos,
    tier: classifyMoS(mos),
  };
}

export function computeDamageFromMoS(
  mos: number,
  kind: 'BASIC_ATTACK' | 'MAGIC' | 'COMPLEX_ATTACK' | 'ENEMY_ATTACK',
): number {
  if (mos < 0) return 0;

  if (kind === 'MAGIC') {
    if (mos === 0) return 2;
    if (mos <= 2) return 3 + mos;
    return 5 + mos;
  }

  if (kind === 'COMPLEX_ATTACK') {
    if (mos === 0) return 2;
    if (mos <= 2) return 4 + mos;
    return 6 + mos;
  }

  if (mos === 0) return 1;
  if (mos <= 2) return 2 + mos;
  return 4 + mos;
}

===FILE: src/game/isoMath.ts===
import type { GridPos } from '@/types/game';

export const GRID_SIZE = 10;
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

export interface IsoOrigin {
  x: number;
  y: number;
}

export function gridToIso(
  col: number,
  row: number,
  origin: IsoOrigin,
): { x: number; y: number } {
  const halfW = TILE_WIDTH / 2;
  const halfH = TILE_HEIGHT / 2;

  return {
    x: origin.x + (col - row) * halfW,
    y: origin.y + (col + row) * halfH,
  };
}

export function isoToGrid(
  screenX: number,
  screenY: number,
  origin: IsoOrigin,
): GridPos | null {
  const dx = screenX - origin.x;
  const dy = screenY - origin.y;
  const halfW = TILE_WIDTH / 2;
  const halfH = TILE_HEIGHT / 2;

  const col = Math.round((dx / halfW + dy / halfH) / 2);
  const row = Math.round((dy / halfH - dx / halfW) / 2);

  if (!isInsideGrid(col, row)) return null;
  return { col, row };
}

export function isInsideGrid(col: number, row: number): boolean {
  return col >= 0 && col < GRID_SIZE && row >= 0 && row < GRID_SIZE;
}

export function manhattanDistance(a: GridPos, b: GridPos): number {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
}

export function posKey(pos: GridPos): string {
  return `${pos.col},${pos.row}`;
}

===FILE: src/game/pathfinding.ts===
import { GRID_SIZE, isInsideGrid, posKey } from '@/game/isoMath';
import type { GridPos } from '@/types/game';

const DIRECTIONS: GridPos[] = [
  { col: 0, row: -1 },
  { col: 1, row: 0 },
  { col: 0, row: 1 },
  { col: -1, row: 0 },
];

export interface GridObstacles {
  blocked: boolean[][];
  occupiedKeys: Set<string>;
}

export function getReachableTiles(
  start: GridPos,
  maxPa: number,
  obstacles: GridObstacles,
): Map<string, number> {
  const reachable = new Map<string, number>();
  if (maxPa <= 0) return reachable;

  const queue: { pos: GridPos; dist: number }[] = [{ pos: start, dist: 0 }];
  const visited = new Set<string>([posKey(start)]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.dist >= maxPa) continue;

    for (const dir of DIRECTIONS) {
      const next: GridPos = {
        col: current.pos.col + dir.col,
        row: current.pos.row + dir.row,
      };
      const key = posKey(next);

      if (!isInsideGrid(next.col, next.row)) continue;
      if (visited.has(key)) continue;
      if (obstacles.blocked[next.row][next.col]) continue;
      if (obstacles.occupiedKeys.has(key)) continue;

      const nextDist = current.dist + 1;
      visited.add(key);
      reachable.set(key, nextDist);
      queue.push({ pos: next, dist: nextDist });
    }
  }

  return reachable;
}

export function findPath(
  start: GridPos,
  goal: GridPos,
  obstacles: GridObstacles,
): GridPos[] | null {
  const startKey = posKey(start);
  const goalKey = posKey(goal);

  if (startKey === goalKey) return [];
  if (!isInsideGrid(goal.col, goal.row)) return null;
  if (obstacles.blocked[goal.row][goal.col]) return null;
  if (obstacles.occupiedKeys.has(goalKey)) return null;

  const queue: GridPos[] = [start];
  const cameFrom = new Map<string, GridPos | null>([[startKey, null]]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentKey = posKey(current);

    if (currentKey === goalKey) {
      const path: GridPos[] = [];
      let step: GridPos | null = goal;
      while (step) {
        const prev = cameFrom.get(posKey(step)) ?? null;
        if (prev !== null) path.push(step);
        step = prev;
      }
      return path.reverse();
    }

    for (const dir of DIRECTIONS) {
      const next: GridPos = {
        col: current.col + dir.col,
        row: current.row + dir.row,
      };
      const nextKey = posKey(next);

      if (!isInsideGrid(next.col, next.row)) continue;
      if (cameFrom.has(nextKey)) continue;
      if (obstacles.blocked[next.row][next.col]) continue;
      if (obstacles.occupiedKeys.has(nextKey)) continue;

      cameFrom.set(nextKey, current);
      queue.push(next);
    }
  }

  return null;
}

export function getFreeAdjacentTiles(
  target: GridPos,
  obstacles: GridObstacles,
): GridPos[] {
  const result: GridPos[] = [];
  for (const dir of DIRECTIONS) {
    const next: GridPos = {
      col: target.col + dir.col,
      row: target.row + dir.row,
    };
    if (!isInsideGrid(next.col, next.row)) continue;
    if (obstacles.blocked[next.row][next.col]) continue;
    if (obstacles.occupiedKeys.has(posKey(next))) continue;
    result.push(next);
  }
  return result;
}

export function createEmptyGrid(): boolean[][] {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => false),
  );
}

===FILE: src/game/assets.ts===
import type Phaser from 'phaser';

export const USE_EXTERNAL_ASSETS = false;

export const TEXTURE_KEYS = {
  TILE_FLOOR: 'iso-tile-floor',
  TILE_FLOOR_ALT: 'iso-tile-floor-alt',
  TILE_PILLAR: 'iso-tile-pillar',
  HERO: 'unit-hero',
  CAPANGA: 'unit-capanga',
  ELITE: 'unit-elite',
} as const;

export function preloadExternalAssets(scene: Phaser.Scene) {
  if (!USE_EXTERNAL_ASSETS) return;

  scene.load.image(TEXTURE_KEYS.TILE_FLOOR, '/assets/tiles/floor.png');
  scene.load.image(TEXTURE_KEYS.TILE_FLOOR_ALT, '/assets/tiles/floor-alt.png');
  scene.load.image(TEXTURE_KEYS.TILE_PILLAR, '/assets/tiles/pillar.png');
  scene.load.image(TEXTURE_KEYS.HERO, '/assets/sprites/hero.png');
  scene.load.image(TEXTURE_KEYS.CAPANGA, '/assets/sprites/capanga.png');
  scene.load.image(TEXTURE_KEYS.ELITE, '/assets/sprites/elite.png');
}

export function ensurePlaytestTextures(scene: Phaser.Scene) {
  if (!scene.textures.exists(TEXTURE_KEYS.TILE_FLOOR)) {
    createIsoTileTexture(scene, TEXTURE_KEYS.TILE_FLOOR, '#263449', '#334663', '#162030');
  }
  if (!scene.textures.exists(TEXTURE_KEYS.TILE_FLOOR_ALT)) {
    createIsoTileTexture(scene, TEXTURE_KEYS.TILE_FLOOR_ALT, '#1e293b', '#2b3b54', '#0f172a');
  }
  if (!scene.textures.exists(TEXTURE_KEYS.TILE_PILLAR)) {
    createIsoPillarTexture(scene, TEXTURE_KEYS.TILE_PILLAR);
  }
  if (!scene.textures.exists(TEXTURE_KEYS.HERO)) {
    createCharacterTexture(scene, TEXTURE_KEYS.HERO, {
      cloak: '#0284c7',
      trim: '#38bdf8',
      head: '#fde68a',
      weapon: '#c084fc',
      isElite: false,
    });
  }
  if (!scene.textures.exists(TEXTURE_KEYS.CAPANGA)) {
    createCharacterTexture(scene, TEXTURE_KEYS.CAPANGA, {
      cloak: '#9f1239',
      trim: '#fb7185',
      head: '#cbd5e1',
      weapon: '#94a3b8',
      isElite: false,
    });
  }
  if (!scene.textures.exists(TEXTURE_KEYS.ELITE)) {
    createCharacterTexture(scene, TEXTURE_KEYS.ELITE, {
      cloak: '#4c0519',
      trim: '#facc15',
      head: '#e11d48',
      weapon: '#f8fafc',
      isElite: true,
    });
  }
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createIsoTileTexture(
  scene: Phaser.Scene,
  key: string,
  topColor: string,
  strokeColor: string,
  sideColor: string,
) {
  const [canvas, ctx] = createCanvas(64, 40);

  ctx.fillStyle = sideColor;
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.lineTo(32, 32);
  ctx.lineTo(32, 40);
  ctx.lineTo(0, 24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#090e1a';
  ctx.beginPath();
  ctx.moveTo(32, 32);
  ctx.lineTo(64, 16);
  ctx.lineTo(64, 24);
  ctx.lineTo(32, 40);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = topColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(64, 16);
  ctx.lineTo(32, 32);
  ctx.lineTo(0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  scene.textures.addCanvas(key, canvas);
}

function createIsoPillarTexture(scene: Phaser.Scene, key: string) {
  const [canvas, ctx] = createCanvas(64, 64);

  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(8, 20);
  ctx.lineTo(32, 32);
  ctx.lineTo(32, 60);
  ctx.lineTo(8, 48);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(32, 32);
  ctx.lineTo(56, 20);
  ctx.lineTo(56, 48);
  ctx.lineTo(32, 60);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(32, 8);
  ctx.lineTo(56, 20);
  ctx.lineTo(32, 32);
  ctx.lineTo(8, 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  scene.textures.addCanvas(key, canvas);
}

function createCharacterTexture(
  scene: Phaser.Scene,
  key: string,
  palette: {
    cloak: string;
    trim: string;
    head: string;
    weapon: string;
    isElite: boolean;
  },
) {
  const [canvas, ctx] = createCanvas(48, 64);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(24, 53, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.cloak;
  ctx.strokeStyle = palette.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, 22);
  ctx.lineTo(35, 48);
  ctx.lineTo(13, 48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.head;
  ctx.beginPath();
  ctx.arc(24, 17, palette.isElite ? 9 : 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.trim;
  ctx.stroke();

  if (palette.isElite) {
    ctx.fillStyle = palette.trim;
    ctx.beginPath();
    ctx.moveTo(15, 14);
    ctx.lineTo(12, 4);
    ctx.lineTo(19, 10);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(33, 14);
    ctx.lineTo(36, 4);
    ctx.lineTo(29, 10);
    ctx.fill();
  }

  ctx.strokeStyle = palette.weapon;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(36, 48);
  ctx.lineTo(38, 12);
  ctx.stroke();

  ctx.fillStyle = palette.trim;
  ctx.beginPath();
  ctx.arc(38, 11, 3.5, 0, Math.PI * 2);
  ctx.fill();

  scene.textures.addCanvas(key, canvas);
}

===FILE: src/game/BootScene.ts===
import Phaser from 'phaser';

import { ensurePlaytestTextures, preloadExternalAssets } from '@/game/assets';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    preloadExternalAssets(this);
  }

  create() {
    ensurePlaytestTextures(this);
    this.scene.start('TacticalScene');
  }
}

===FILE: src/game/TacticalScene.ts===
import Phaser from 'phaser';

import { RUNAS_DATABASE, type Runa, type TipoMacula } from '@/data/runas';
import { TEXTURE_KEYS } from '@/game/assets';
import {
  computeDamageFromMoS,
  getRepeatPenaltyDice,
  rollDicePool,
} from '@/game/dice';
import {
  GRID_SIZE,
  gridToIso,
  type IsoOrigin,
  isoToGrid,
  manhattanDistance,
  posKey,
  TILE_HEIGHT,
  TILE_WIDTH,
} from '@/game/isoMath';
import {
  createEmptyGrid,
  findPath,
  getFreeAdjacentTiles,
  getReachableTiles,
  type GridObstacles,
} from '@/game/pathfinding';
import type {
  ActionMode,
  CombatLogEntry,
  DesperatePenalty,
  DiceRollResult,
  EnemyStats,
  GameUIState,
  GridPos,
  PendingReaction,
  PlayerStats,
  TurnPhase,
} from '@/types/game';

const MAX_PLAYER_PA = 4;
const COMPLEX_PA_COST = 2;
const ENEMY_CLOCK_MAX = 4;

const PLAYTEST_RUNA_IDS = [
  'elemento_fogo_n2',
  'elemento_gelo_n2',
  'reforco_forca_n2',
  'miscelaneas_cura_n2',
] as const;

const INITIAL_OBSTACLES: GridPos[] = [
  { col: 3, row: 3 },
  { col: 3, row: 4 },
  { col: 4, row: 6 },
  { col: 6, row: 2 },
  { col: 6, row: 5 },
  { col: 7, row: 5 },
];

interface PlayerEntity {
  pos: GridPos;
  stats: PlayerStats;
  sprite: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
}

interface EnemyEntity {
  pos: GridPos;
  stats: EnemyStats;
  sprite: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
  attacksThisTurn: number;
}

interface PendingReactionContext {
  attacker: EnemyEntity;
  attackerRoll: DiceRollResult;
  potentialDamage: number;
}

export class TacticalScene extends Phaser.Scene {
  private origin: IsoOrigin = { x: 430, y: 120 };
  private blocked = createEmptyGrid();

  private tileSprites: Phaser.GameObjects.Image[] = [];
  private highlightGraphics!: Phaser.GameObjects.Graphics;
  private pathGraphics!: Phaser.GameObjects.Graphics;

  private player!: PlayerEntity;
  private enemies: EnemyEntity[] = [];

  private availableRunas: Runa[] = [];
  private selectedRunaId = PLAYTEST_RUNA_IDS[0];

  private phase: TurnPhase = 'PLAYER_TURN';
  private turnNumber = 1;
  private actionMode: ActionMode = 'MOVE';
  private actionCounts: Record<ActionMode, number> = {
    MOVE: 0,
    BASIC_ATTACK: 0,
    RUNA: 0,
    COMPLEX_ATTACK: 0,
  };

  private enemyClock = 0;
  private enemyTurnQueue: string[] = [];
  private pendingReactionCtx: PendingReactionContext | null = null;

  private hoveredTile: GridPos | null = null;
  private reachableTiles = new Map<string, number>();

  private logs: CombatLogEntry[] = [];
  private logCounter = 1;
  private isDestroyed = false;

  private onStateChange?: (state: GameUIState) => void;

  constructor(onStateChange?: (state: GameUIState) => void) {
    super('TacticalScene');
    this.onStateChange = onStateChange;
  }

  create() {
    this.isDestroyed = false;
    this.origin = { x: this.scale.width / 2, y: 120 };

    this.availableRunas = PLAYTEST_RUNA_IDS.map((id) =>
      RUNAS_DATABASE.find((r) => r.id === id),
    ).filter((r): r is Runa => Boolean(r));

    if (this.availableRunas.length > 0) {
      this.selectedRunaId = this.availableRunas[0].id;
    }

    this.highlightGraphics = this.add.graphics().setDepth(4);
    this.pathGraphics = this.add.graphics().setDepth(5);

    this.setupBoard();
    this.registerInput();

    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.isDestroyed = true;
    });
  }

  private setupBoard() {
    this.blocked = createEmptyGrid();
    for (const obs of INITIAL_OBSTACLES) {
      this.blocked[obs.row][obs.col] = true;
    }

    for (const tile of this.tileSprites) tile.destroy();
    this.tileSprites = [];

    this.player?.sprite.destroy();
    this.player?.hpBar.destroy();
    for (const e of this.enemies) {
      e.sprite.destroy();
      e.hpBar.destroy();
    }
    this.enemies = [];

    this.renderTileSprites();

    this.phase = 'PLAYER_TURN';
    this.turnNumber = 1;
    this.actionMode = 'MOVE';
    this.resetActionCounts();
    this.enemyClock = 0;
    this.enemyTurnQueue = [];
    this.pendingReactionCtx = null;
    this.hoveredTile = null;
    this.logs = [];

    this.player = this.createPlayerEntity(
      { col: 1, row: 8 },
      {
        name: 'Arcanista',
        pv: 20,
        maxPv: 20,
        pm: 12,
        maxPm: 12,
        pa: MAX_PLAYER_PA,
        maxPa: MAX_PLAYER_PA,
        arcaneThreshold: 5,
        attribute: 4,
        attackBonus: 2,
        magicBonus: 3,
        defenseDice: 5,
        exhausted: false,
        forcaBuffDice: 0,
      },
    );

    this.enemies = [
      this.createEnemyEntity(
        { col: 4, row: 5 },
        {
          id: 'capanga-1',
          name: 'Capanga Sombrio',
          tier: 'CAPANGA',
          pv: 6,
          maxPv: 6,
          pa: 1,
          maxPa: 1,
          difficulty: 1,
          attackDice: 4,
          burningTurns: 0,
          numbedPA: 0,
        },
        TEXTURE_KEYS.CAPANGA,
      ),
      this.createEnemyEntity(
        { col: 8, row: 1 },
        {
          id: 'elite-1',
          name: 'Cavaleiro Elite',
          tier: 'ELITE',
          pv: 16,
          maxPv: 16,
          pa: 4,
          maxPa: 4,
          difficulty: 1,
          attackDice: 6,
          burningTurns: 0,
          numbedPA: 0,
        },
        TEXTURE_KEYS.ELITE,
      ),
    ];

    this.addLog(
      'Playtest iniciado! Mova pelo grid (1 PA/tile) ou conjure uma Runa de Amnia.',
      'info',
    );
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  public resetBattle() {
    this.tweens.killAll();
    this.setupBoard();
  }

  private renderTileSprites() {
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const iso = gridToIso(col, row, this.origin);
        const floorKey =
          (col + row) % 2 === 0
            ? TEXTURE_KEYS.TILE_FLOOR
            : TEXTURE_KEYS.TILE_FLOOR_ALT;

        const floor = this.add
          .image(iso.x, iso.y, floorKey)
          .setOrigin(0.5, 0.4)
          .setDepth(1);
        this.tileSprites.push(floor);

        if (this.blocked[row][col]) {
          const pillar = this.add
            .image(iso.x, iso.y, TEXTURE_KEYS.TILE_PILLAR)
            .setOrigin(0.5, 0.75)
            .setDepth(10 + col + row);
          this.tileSprites.push(pillar);
        }
      }
    }
  }

  private createPlayerEntity(pos: GridPos, stats: PlayerStats): PlayerEntity {
    const iso = gridToIso(pos.col, pos.row, this.origin);
    const sprite = this.add
      .image(iso.x, iso.y, TEXTURE_KEYS.HERO)
      .setOrigin(0.5, 0.8125)
      .setDepth(10 + pos.col + pos.row);

    const hpBar = this.add.graphics().setDepth(50);
    this.updateHpBar(hpBar, iso.x, iso.y, stats.pv, stats.maxPv);

    return { pos: { ...pos }, stats, sprite, hpBar };
  }

  private createEnemyEntity(
    pos: GridPos,
    stats: EnemyStats,
    textureKey: string,
  ): EnemyEntity {
    const iso = gridToIso(pos.col, pos.row, this.origin);
    const sprite = this.add
      .image(iso.x, iso.y, textureKey)
      .setOrigin(0.5, 0.8125)
      .setDepth(10 + pos.col + pos.row);

    const hpBar = this.add.graphics().setDepth(50);
    this.updateHpBar(hpBar, iso.x, iso.y, stats.pv, stats.maxPv);

    return {
      pos: { ...pos },
      stats,
      sprite,
      hpBar,
      attacksThisTurn: 0,
    };
  }

  private updateHpBar(
    bar: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    pv: number,
    maxPv: number,
  ) {
    const ratio = Phaser.Math.Clamp(pv / maxPv, 0, 1);
    const w = 34;
    const h = 4;
    bar.clear();
    bar.fillStyle(0x020617, 0.9);
    bar.fillRect(x - w / 2 - 1, y - 48, w + 2, h + 2);
    bar.fillStyle(ratio > 0.35 ? 0x22c55e : 0xef4444, 1);
    bar.fillRect(x - w / 2, y - 47, w * ratio, Math.max(1, h));
  }

  public setActionMode(mode: ActionMode) {
    if (this.phase !== 'PLAYER_TURN') return;
    this.actionMode = mode;
    this.redrawOverlays();
    this.emitUIState();
  }

  public selectRuna(runaId: string) {
    if (this.phase !== 'PLAYER_TURN') return;
    this.selectedRunaId = runaId;
    this.actionMode = 'RUNA';
    this.redrawOverlays();
    this.emitUIState();
  }

  public endPlayerTurn() {
    if (this.phase !== 'PLAYER_TURN') return;
    this.startEnemyTurn();
  }

  public resolveReaction(
    type: 'NONE' | 'STANDARD' | 'DESPERATE',
    desperatePenalty?: DesperatePenalty,
  ) {
    if (this.phase !== 'REACTION_PROMPT' || !this.pendingReactionCtx) return;

    const ctx = this.pendingReactionCtx;
    this.pendingReactionCtx = null;

    let finalDamage = ctx.potentialDamage;

    if (type === 'STANDARD') {
      if (this.player.stats.pa < 1) return;
      this.player.stats.pa -= 1;

      const defRoll = rollDicePool({
        baseDice: this.player.stats.defenseDice,
        difficulty: ctx.attackerRoll.successes,
        exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
      });

      finalDamage = Math.max(0, ctx.potentialDamage - defRoll.successes * 2);
      this.addLog(
        `Reação Padrão (1 PA) → ${defRoll.successes} sucs. Dano final: ${finalDamage} PV.`,
        'reaction',
        defRoll,
      );
    } else if (type === 'DESPERATE') {
      this.applyDesperatePenalty(desperatePenalty ?? 'TAKE_DAMAGE');

      const defRoll = rollDicePool({
        baseDice: this.player.stats.defenseDice,
        difficulty: ctx.attackerRoll.successes,
        exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
      });

      finalDamage = Math.max(0, ctx.potentialDamage - defRoll.successes * 2);
      this.addLog(
        `Reação Desesperada (0 PA) → ${defRoll.successes} sucs. Dano final: ${finalDamage} PV.`,
        'reaction',
        defRoll,
      );
    } else {
      this.addLog(
        `Sem reação! ${ctx.attacker.stats.name} causou ${finalDamage} PV.`,
        'enemy',
      );
    }

    if (finalDamage > 0) {
      this.damagePlayer(finalDamage, `-${finalDamage} PV`, 0xf43f5e);
    } else {
      this.spawnFloatingText(this.player.pos, 'Bloqueado!', 0x38bdf8);
    }

    if (this.player.stats.pv <= 0) {
      this.phase = 'DEFEAT';
      this.addLog('Derrota! Seus PV chegaram a 0.', 'error');
      this.emitUIState();
      return;
    }

    this.phase = 'ENEMY_TURN';
    this.emitUIState();
    this.time.delayedCall(450, () => {
      if (!this.isDestroyed) this.processNextEnemyStep();
    });
  }

  private applyDesperatePenalty(penalty: DesperatePenalty) {
    if (penalty === 'TAKE_DAMAGE') {
      this.damagePlayer(1, '-1 PV (Penalidade)', 0xfb923c);
      return;
    }
    if (penalty === 'EXHAUSTED') {
      this.player.stats.exhausted = true;
      this.spawnFloatingText(this.player.pos, 'Exausto (-1d6)', 0xfb923c);
      return;
    }
    this.advanceEnemyClock(1);
  }

  private advanceEnemyClock(steps: number) {
    this.enemyClock += steps;
    this.addLog(
      `Relógio do Inimigo: ${Math.min(this.enemyClock, ENEMY_CLOCK_MAX)}/${ENEMY_CLOCK_MAX}.`,
      'enemy',
    );

    if (this.enemyClock >= ENEMY_CLOCK_MAX) {
      this.enemyClock = 0;
      for (const e of this.getAliveEnemies()) {
        if (e.stats.tier === 'ELITE') e.stats.pa += 1;
      }
      this.damagePlayer(2, '-2 PV (Relógio!)', 0xe11d48);
      this.addLog(
        'RELÓGIO COMPLETO! Pulso Sombrio causa 2 PV e Elite ganha +1 PA!',
        'error',
      );
    }
  }

  private registerInput() {
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.phase !== 'PLAYER_TURN') {
        if (this.hoveredTile) {
          this.hoveredTile = null;
          this.pathGraphics.clear();
          this.emitUIState();
        }
        return;
      }

      const tile = isoToGrid(pointer.worldX, pointer.worldY, this.origin);
      if (
        tile?.col !== this.hoveredTile?.col ||
        tile?.row !== this.hoveredTile?.row
      ) {
        this.hoveredTile = tile;
        this.drawHoverAndPath();
        this.emitUIState();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.phase !== 'PLAYER_TURN') return;
      const tile = isoToGrid(pointer.worldX, pointer.worldY, this.origin);
      if (!tile) return;
      this.handleTileClick(tile);
    });
  }

  private handleTileClick(tile: GridPos) {
    if (this.actionMode === 'MOVE') {
      this.tryPlayerMove(tile);
      return;
    }

    if (this.actionMode === 'RUNA') {
      this.tryCastSelectedRuna(tile);
      return;
    }

    const target = this.findAliveEnemyAt(tile);
    if (!target) {
      this.addLog('Clique no tile de um inimigo vivo.', 'error');
      return;
    }

    if (this.actionMode === 'BASIC_ATTACK') {
      this.tryPlayerBasicAttack(target);
    } else if (this.actionMode === 'COMPLEX_ATTACK') {
      this.tryPlayerComplexAttack(target);
    }
  }

  private tryPlayerMove(tile: GridPos) {
    const cost = this.reachableTiles.get(posKey(tile));
    if (!cost || cost > this.player.stats.pa) return;

    const path = findPath(
      this.player.pos,
      tile,
      this.getObstaclesFor(this.player.pos),
    );
    if (!path || path.length === 0) return;

    this.player.stats.pa -= path.length;
    this.actionCounts.MOVE += 1;
    this.phase = 'ANIMATING';
    this.hoveredTile = null;
    this.pathGraphics.clear();
    this.highlightGraphics.clear();
    this.emitUIState();

    this.addLog(`Moveu ${path.length} tile(s) (-${path.length} PA).`, 'player');

    this.moveEntityAlongPath(this.player, path, () => {
      if (this.isDestroyed) return;
      this.phase = 'PLAYER_TURN';
      this.recomputeReachable();
      this.redrawOverlays();
      this.emitUIState();
    });
  }

  private tryPlayerBasicAttack(target: EnemyEntity) {
    if (this.player.stats.pa < 1) {
      this.addLog('PA insuficiente (Ataque Básico = 1 PA).', 'error');
      return;
    }
    if (manhattanDistance(this.player.pos, target.pos) !== 1) {
      this.addLog('Inimigo fora de alcance (alcance 1).', 'error');
      return;
    }

    const repeatPenalty = getRepeatPenaltyDice(this.actionCounts.BASIC_ATTACK);
    const exhaustedPenalty = this.player.stats.exhausted ? 1 : 0;

    this.player.stats.pa -= 1;
    this.actionCounts.BASIC_ATTACK += 1;

    const roll = rollDicePool({
      baseDice:
        this.player.stats.attribute +
        this.player.stats.attackBonus +
        this.player.stats.forcaBuffDice,
      difficulty: target.stats.difficulty,
      repeatPenalty,
      exhaustedPenalty,
    });

    const damage = computeDamageFromMoS(roll.mos, 'BASIC_ATTACK');
    this.applyAttackOutcome(target, roll, damage, 'Ataque Básico', 'player');
  }

  private tryPlayerComplexAttack(target: EnemyEntity) {
    if (this.player.stats.pa < COMPLEX_PA_COST) {
      this.addLog('PA insuficiente (Golpe Sísmico = 2 PA).', 'error');
      return;
    }
    if (manhattanDistance(this.player.pos, target.pos) !== 1) {
      this.addLog('Inimigo fora de alcance (alcance 1).', 'error');
      return;
    }

    const repeatPenalty = getRepeatPenaltyDice(this.actionCounts.COMPLEX_ATTACK);
    const exhaustedPenalty = this.player.stats.exhausted ? 1 : 0;

    this.player.stats.pa -= COMPLEX_PA_COST;
    this.actionCounts.COMPLEX_ATTACK += 1;

    const roll = rollDicePool({
      baseDice:
        this.player.stats.attribute + 4 + this.player.stats.forcaBuffDice,
      difficulty: target.stats.difficulty,
      repeatPenalty,
      exhaustedPenalty,
    });

    const damage = computeDamageFromMoS(roll.mos, 'COMPLEX_ATTACK');
    this.applyAttackOutcome(
      target,
      roll,
      damage,
      'Golpe Sísmico (2 PA)',
      'player',
    );
  }

  private tryCastSelectedRuna(tile: GridPos) {
    const runa = this.availableRunas.find((r) => r.id === this.selectedRunaId);
    if (!runa) return;

    if (this.player.stats.pa < 1) {
      this.addLog('PA insuficiente (Usar Runa = 1 PA).', 'error');
      return;
    }

    const isSelfRuna = runa.circulo === 'Reforço' || runa.nome === 'Cura';

    if (isSelfRuna) {
      if (tile.col !== this.player.pos.col || tile.row !== this.player.pos.row) {
        this.addLog(`Clique no seu próprio tile para aplicar ${runa.nome}.`, 'error');
        return;
      }
    } else {
      const enemy = this.findAliveEnemyAt(tile);
      if (!enemy) {
        this.addLog(`Clique em um inimigo vivo até 3 tiles para lançar ${runa.nome}.`, 'error');
        return;
      }
      if (manhattanDistance(this.player.pos, enemy.pos) > 3) {
        this.addLog('Inimigo fora do alcance da magia (alcance 3).', 'error');
        return;
      }
    }

    const isOverload =
      this.player.stats.pm < runa.custo_base ||
      this.player.stats.pm <= this.player.stats.arcaneThreshold;

    const repeatPenalty = getRepeatPenaltyDice(this.actionCounts.RUNA);
    const exhaustedPenalty = this.player.stats.exhausted ? 1 : 0;

    this.player.stats.pa -= 1;
    this.player.stats.pm = Math.max(0, this.player.stats.pm - runa.custo_base);
    this.actionCounts.RUNA += 1;

    if (isOverload) {
      this.runOverloadSave(runa);
    }

    if (isSelfRuna) {
      const roll = rollDicePool({
        baseDice: this.player.stats.attribute + this.player.stats.magicBonus,
        difficulty: 1,
        repeatPenalty,
        exhaustedPenalty,
      });

      if (runa.nome === 'Cura') {
        const healAmount = roll.mos >= 0 ? runa.nivel + roll.mos : 0;
        if (healAmount > 0) {
          this.player.stats.pv = Math.min(
            this.player.stats.maxPv,
            this.player.stats.pv + healAmount,
          );
          const iso = gridToIso(this.player.pos.col, this.player.pos.row, this.origin);
          this.updateHpBar(
            this.player.hpBar,
            iso.x,
            iso.y,
            this.player.stats.pv,
            this.player.stats.maxPv,
          );
          this.spawnFloatingText(this.player.pos, `+${healAmount} PV`, 0x22c55e);
          this.addLog(
            `Runa Cura (${runa.simbolo}) → curou +${healAmount} PV (MoS +${roll.mos}).`,
            'arcane',
            roll,
          );
        } else {
          this.addLog(`Runa Cura falhou (MoS ${roll.mos}).`, 'arcane', roll);
        }
      } else if (runa.nome === 'Força') {
        if (roll.mos >= 0) {
          this.player.stats.forcaBuffDice += 1;
          this.spawnFloatingText(this.player.pos, '+1d6 Força!', 0xfacc15);
          this.addLog(
            `Runa Força (${runa.simbolo}) → +1d6 em ataques físicos!`,
            'arcane',
            roll,
          );
        } else {
          this.addLog(`Runa Força falhou (MoS ${roll.mos}).`, 'arcane', roll);
        }
      }

      this.recomputeReachable();
      this.redrawOverlays();
      this.emitUIState();
      return;
    }

    const target = this.findAliveEnemyAt(tile)!;
    const roll = rollDicePool({
      baseDice:
        this.player.stats.attribute +
        this.player.stats.magicBonus +
        (isOverload ? 1 : 0),
      difficulty: target.stats.difficulty,
      repeatPenalty,
      exhaustedPenalty,
    });

    const damage = computeDamageFromMoS(roll.mos, 'MAGIC');
    if (roll.mos >= 0) {
      if (runa.nome === 'Fogo') target.stats.burningTurns = 2;
      if (runa.nome === 'Gelo') target.stats.numbedPA = 1;
    }

    this.applyAttackOutcome(
      target,
      roll,
      damage,
      `Runa ${runa.nome} (${runa.simbolo})`,
      'arcane',
    );
  }

  private runOverloadSave(runa: Runa) {
    const saveRoll = rollDicePool({ baseDice: 4, difficulty: 1 });
    if (saveRoll.mos >= 0) {
      this.addLog(
        `SAVE de Sobrecarga OK (${runa.nome})! Mácula evitada.`,
        'arcane',
        saveRoll,
      );
      return;
    }

    this.applyMacula(runa.macula, saveRoll);
  }

  private applyMacula(macula: TipoMacula, saveRoll: DiceRollResult) {
    if (macula === 'DESCARGA_ELEMENTAL') {
      this.damagePlayer(1, '-1 PV (Mácula!)', 0xc084fc);
    } else if (macula === 'SOBRECARGA_CORPORAL') {
      this.player.stats.exhausted = true;
      this.spawnFloatingText(this.player.pos, 'Mácula: Exausto', 0xc084fc);
    } else {
      this.advanceEnemyClock(1);
    }

    this.logs = [
      {
        id: this.logCounter++,
        message: `Falha no SAVE de Sobrecarga! Mácula [${macula}] ativada.`,
        roll: saveRoll,
        macula,
        tone: 'error',
      },
      ...this.logs,
    ].slice(0, 14);
  }

  private applyAttackOutcome(
    target: EnemyEntity,
    roll: DiceRollResult,
    damage: number,
    label: string,
    tone: CombatLogEntry['tone'],
  ) {
    if (damage > 0) {
      target.stats.pv = Math.max(0, target.stats.pv - damage);
      const iso = gridToIso(target.pos.col, target.pos.row, this.origin);
      this.updateHpBar(target.hpBar, iso.x, iso.y, target.stats.pv, target.stats.maxPv);
      this.spawnFloatingText(
        target.pos,
        `-${damage} PV`,
        roll.tier === 'CRITICAL' ? 0xfacc15 : 0x38bdf8,
      );
      this.addLog(
        `${label} → MoS ${roll.mos >= 0 ? `+${roll.mos}` : roll.mos} (${damage} dano em ${target.stats.name}).`,
        tone,
        roll,
      );

      if (target.stats.pv <= 0) {
        target.sprite.setVisible(false);
        target.hpBar.setVisible(false);
        this.addLog(`${target.stats.name} derrotado!`, 'info');
      }
    } else {
      this.spawnFloatingText(target.pos, 'Falha!', 0x94a3b8);
      this.addLog(`${label} falhou (MoS ${roll.mos}).`, tone, roll);
    }

    if (this.getAliveEnemies().length === 0) {
      this.phase = 'VICTORY';
      this.highlightGraphics.clear();
      this.pathGraphics.clear();
      this.addLog('Vitória! Todos os inimigos foram derrotados.', 'info');
      this.emitUIState();
      return;
    }

    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  private startEnemyTurn() {
    this.phase = 'ENEMY_TURN';
    this.hoveredTile = null;
    this.highlightGraphics.clear();
    this.pathGraphics.clear();

    for (const enemy of this.getAliveEnemies()) {
      if (enemy.stats.burningTurns > 0) {
        enemy.stats.burningTurns -= 1;
        enemy.stats.pv = Math.max(0, enemy.stats.pv - 1);
        const iso = gridToIso(enemy.pos.col, enemy.pos.row, this.origin);
        this.updateHpBar(enemy.hpBar, iso.x, iso.y, enemy.stats.pv, enemy.stats.maxPv);
        this.spawnFloatingText(enemy.pos, '-1 Queimando', 0xf97316);
        if (enemy.stats.pv <= 0) {
          enemy.sprite.setVisible(false);
          enemy.hpBar.setVisible(false);
          this.addLog(`${enemy.stats.name} sucumbiu às chamas!`, 'info');
        }
      }

      if (enemy.stats.pv > 0) {
        enemy.stats.pa = Math.max(0, enemy.stats.maxPa - enemy.stats.numbedPA);
        enemy.stats.numbedPA = 0;
        enemy.attacksThisTurn = 0;
      }
    }

    const alive = this.getAliveEnemies();
    if (alive.length === 0) {
      this.phase = 'VICTORY';
      this.emitUIState();
      return;
    }

    this.enemyTurnQueue = alive.map((e) => e.stats.id);
    this.addLog(
      `--- Turno Inimigo | Reserva de PA: ${this.player.stats.pa} PA ---`,
      'enemy',
    );
    this.emitUIState();

    this.time.delayedCall(450, () => {
      if (!this.isDestroyed) this.processNextEnemyStep();
    });
  }

  private processNextEnemyStep() {
    if (this.isDestroyed) return;
    if (this.player.stats.pv <= 0) {
      this.phase = 'DEFEAT';
      this.emitUIState();
      return;
    }

    while (this.enemyTurnQueue.length > 0) {
      const id = this.enemyTurnQueue[0];
      const enemy = this.enemies.find((e) => e.stats.id === id);

      if (!enemy || enemy.stats.pv <= 0 || enemy.stats.pa <= 0) {
        this.enemyTurnQueue.shift();
        continue;
      }

      const dist = manhattanDistance(enemy.pos, this.player.pos);
      if (dist > 1) {
        const obstacles = this.getObstaclesFor(enemy.pos);
        const adjacent = getFreeAdjacentTiles(this.player.pos, obstacles);

        let bestPath: GridPos[] | null = null;
        for (const tile of adjacent) {
          const candidate = findPath(enemy.pos, tile, obstacles);
          if (candidate && (!bestPath || candidate.length < bestPath.length)) {
            bestPath = candidate;
          }
        }

        if (!bestPath || bestPath.length === 0) {
          enemy.stats.pa = 0;
          this.enemyTurnQueue.shift();
          continue;
        }

        const steps = bestPath.slice(0, enemy.stats.pa);
        enemy.stats.pa -= steps.length;
        this.emitUIState();

        this.moveEntityAlongPath(enemy, steps, () => {
          if (!this.isDestroyed) this.processNextEnemyStep();
        });
        return;
      }

      enemy.stats.pa -= 1;
      const repeatPenalty = getRepeatPenaltyDice(enemy.attacksThisTurn);
      enemy.attacksThisTurn += 1;

      const roll = rollDicePool({
        baseDice: enemy.stats.attackDice,
        difficulty: 1,
        repeatPenalty,
      });

      const potentialDamage = computeDamageFromMoS(roll.mos, 'ENEMY_ATTACK');
      if (potentialDamage <= 0) {
        this.spawnFloatingText(this.player.pos, 'Errou!', 0x94a3b8);
        this.addLog(`${enemy.stats.name} atacou e errou.`, 'enemy', roll);
        this.emitUIState();
        this.time.delayedCall(450, () => {
          if (!this.isDestroyed) this.processNextEnemyStep();
        });
        return;
      }

      this.pendingReactionCtx = {
        attacker: enemy,
        attackerRoll: roll,
        potentialDamage,
      };
      this.phase = 'REACTION_PROMPT';
      this.addLog(
        `${enemy.stats.name} acertou (${potentialDamage} dano potencial)! Escolha sua Reação.`,
        'reaction',
        roll,
      );
      this.emitUIState();
      return;
    }

    this.startNextPlayerTurn();
  }

  private startNextPlayerTurn() {
    this.turnNumber += 1;
    this.phase = 'PLAYER_TURN';
    this.actionMode = 'MOVE';
    this.resetActionCounts();

    this.player.stats.pa = MAX_PLAYER_PA;
    this.player.stats.pm = Math.min(
      this.player.stats.maxPm,
      this.player.stats.pm + 2,
    );

    this.addLog(
      `--- Turno #${this.turnNumber} | 4 PA restaurados (não acumulam), +2 PM ---`,
      'info',
    );
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  private moveEntityAlongPath(
    entity: {
      pos: GridPos;
      sprite: Phaser.GameObjects.Image;
      hpBar: Phaser.GameObjects.Graphics;
      stats: { pv: number; maxPv: number };
    },
    path: GridPos[],
    onComplete: () => void,
  ) {
    const stepNext = (index: number) => {
      if (this.isDestroyed) return;
      if (index >= path.length) {
        onComplete();
        return;
      }

      const nextPos = path[index];
      const targetIso = gridToIso(nextPos.col, nextPos.row, this.origin);
      entity.pos = { ...nextPos };
      entity.sprite.setDepth(10 + nextPos.col + nextPos.row);

      this.tweens.add({
        targets: entity.sprite,
        x: targetIso.x,
        y: targetIso.y,
        duration: 165,
        ease: 'Sine.easeInOut',
        onUpdate: () => {
          this.updateHpBar(
            entity.hpBar,
            entity.sprite.x,
            entity.sprite.y,
            entity.stats.pv,
            entity.stats.maxPv,
          );
        },
        onComplete: () => stepNext(index + 1),
      });
    };

    stepNext(0);
  }

  private damagePlayer(amount: number, label: string, color: number) {
    this.player.stats.pv = Math.max(0, this.player.stats.pv - amount);
    const iso = gridToIso(this.player.pos.col, this.player.pos.row, this.origin);
    this.updateHpBar(
      this.player.hpBar,
      iso.x,
      iso.y,
      this.player.stats.pv,
      this.player.stats.maxPv,
    );
    this.spawnFloatingText(this.player.pos, label, color);
  }

  private spawnFloatingText(pos: GridPos, text: string, color: number) {
    const iso = gridToIso(pos.col, pos.row, this.origin);
    const hexColor = `#${color.toString(16).padStart(6, '0')}`;

    const label = this.add
      .text(iso.x, iso.y - 52, text, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: hexColor,
        stroke: '#020617',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(100);

    this.tweens.add({
      targets: label,
      y: iso.y - 82,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private getAliveEnemies(): EnemyEntity[] {
    return this.enemies.filter((e) => e.stats.pv > 0);
  }

  private findAliveEnemyAt(tile: GridPos): EnemyEntity | undefined {
    return this.getAliveEnemies().find(
      (e) => e.pos.col === tile.col && e.pos.row === tile.row,
    );
  }

  private getObstaclesFor(movingUnitPos: GridPos): GridObstacles {
    const occupiedKeys = new Set<string>();
    if (
      this.player.pos.col !== movingUnitPos.col ||
      this.player.pos.row !== movingUnitPos.row
    ) {
      occupiedKeys.add(posKey(this.player.pos));
    }
    for (const enemy of this.getAliveEnemies()) {
      if (
        enemy.pos.col !== movingUnitPos.col ||
        enemy.pos.row !== movingUnitPos.row
      ) {
        occupiedKeys.add(posKey(enemy.pos));
      }
    }
    return { blocked: this.blocked, occupiedKeys };
  }

  private recomputeReachable() {
    this.reachableTiles = getReachableTiles(
      this.player.pos,
      this.player.stats.pa,
      this.getObstaclesFor(this.player.pos),
    );
  }

  private resetActionCounts() {
    this.actionCounts = {
      MOVE: 0,
      BASIC_ATTACK: 0,
      RUNA: 0,
      COMPLEX_ATTACK: 0,
    };
    if (this.turnNumber > 1 && this.player?.stats.exhausted) {
      this.player.stats.exhausted = false;
    }
  }

  private redrawOverlays() {
    this.highlightGraphics.clear();
    if (this.phase === 'PLAYER_TURN') {
      if (this.actionMode === 'MOVE') {
        for (const key of this.reachableTiles.keys()) {
          const [col, row] = key.split(',').map(Number);
          this.drawIsoDiamond(this.highlightGraphics, col, row, 0x0ea5e9, 0.28, 0x38bdf8, 0.9);
        }
      } else if (this.actionMode === 'RUNA') {
        const runa = this.availableRunas.find((r) => r.id === this.selectedRunaId);
        const isSelf = runa?.circulo === 'Reforço' || runa?.nome === 'Cura';
        if (isSelf) {
          this.drawIsoDiamond(
            this.highlightGraphics,
            this.player.pos.col,
            this.player.pos.row,
            0x22c55e,
            0.35,
            0x4ade80,
            1,
          );
        } else {
          for (let row = 0; row < GRID_SIZE; row++) {
            for (let col = 0; col < GRID_SIZE; col++) {
              const d = manhattanDistance(this.player.pos, { col, row });
              if (d > 0 && d <= 3 && !this.blocked[row][col]) {
                this.drawIsoDiamond(this.highlightGraphics, col, row, 0xa855f7, 0.28, 0xc084fc, 0.9);
              }
            }
          }
        }
      } else {
        const color = this.actionMode === 'COMPLEX_ATTACK' ? 0xf59e0b : 0xef4444;
        for (let row = 0; row < GRID_SIZE; row++) {
          for (let col = 0; col < GRID_SIZE; col++) {
            const d = manhattanDistance(this.player.pos, { col, row });
            if (d === 1 && !this.blocked[row][col]) {
              this.drawIsoDiamond(this.highlightGraphics, col, row, color, 0.3, color, 0.95);
            }
          }
        }
      }
    }
    this.drawHoverAndPath();
  }

  private drawHoverAndPath() {
    this.pathGraphics.clear();
    if (this.phase !== 'PLAYER_TURN' || !this.hoveredTile) return;

    this.drawIsoDiamond(
      this.pathGraphics,
      this.hoveredTile.col,
      this.hoveredTile.row,
      0xfef08a,
      0.18,
      0xfacc15,
      1,
    );

    if (this.actionMode !== 'MOVE') return;
    if (!this.reachableTiles.has(posKey(this.hoveredTile))) return;

    const path = findPath(
      this.player.pos,
      this.hoveredTile,
      this.getObstaclesFor(this.player.pos),
    );
    if (!path || path.length === 0) return;

    const points = [this.player.pos, ...path].map((p) =>
      gridToIso(p.col, p.row, this.origin),
    );

    this.pathGraphics.lineStyle(3, 0xfacc15, 0.95);
    this.pathGraphics.beginPath();
    this.pathGraphics.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      this.pathGraphics.lineTo(points[i].x, points[i].y);
    }
    this.pathGraphics.strokePath();
  }

  private drawIsoDiamond(
    gfx: Phaser.GameObjects.Graphics,
    col: number,
    row: number,
    fillColor: number,
    fillAlpha: number,
    lineColor: number,
    lineAlpha: number,
  ) {
    const { x, y } = gridToIso(col, row, this.origin);
    const halfW = TILE_WIDTH / 2;
    const halfH = TILE_HEIGHT / 2;

    gfx.fillStyle(fillColor, fillAlpha);
    gfx.lineStyle(1.5, lineColor, lineAlpha);
    gfx.beginPath();
    gfx.moveTo(x, y - halfH);
    gfx.lineTo(x + halfW, y);
    gfx.lineTo(x, y + halfH);
    gfx.lineTo(x - halfW, y);
    gfx.closePath();
    gfx.fillPath();
    gfx.strokePath();
  }

  private addLog(
    message: string,
    tone: CombatLogEntry['tone'],
    roll?: DiceRollResult,
  ) {
    this.logs = [
      { id: this.logCounter++, message, tone, roll },
      ...this.logs,
    ].slice(0, 14);
  }

  private emitUIState() {
    if (!this.onStateChange) return;

    const pendingReaction: PendingReaction | null = this.pendingReactionCtx
      ? {
          attackerId: this.pendingReactionCtx.attacker.stats.id,
          attackerName: this.pendingReactionCtx.attacker.stats.name,
          attackerRoll: this.pendingReactionCtx.attackerRoll,
          potentialDamage: this.pendingReactionCtx.potentialDamage,
          canStandardReaction: this.player.stats.pa >= 1,
        }
      : null;

    const hoveredCost =
      this.hoveredTile && this.actionMode === 'MOVE'
        ? (this.reachableTiles.get(posKey(this.hoveredTile)) ?? null)
        : null;

    this.onStateChange({
      phase: this.phase,
      turnNumber: this.turnNumber,
      actionMode: this.actionMode,
      actionCounts: { ...this.actionCounts },
      availableRunas: this.availableRunas,
      selectedRunaId: this.selectedRunaId,
      player: { ...this.player.stats },
      enemies: this.enemies.map((e) => ({ ...e.stats })),
      enemyClock: this.enemyClock,
      enemyClockMax: ENEMY_CLOCK_MAX,
      pendingReaction,
      hoveredTile: this.hoveredTile ? { ...this.hoveredTile } : null,
      hoveredCost,
      logs: [...this.logs],
    });
  }
}

===FILE: src/components/PhaserGame.tsx===
'use client';

import type Phaser from 'phaser';
import { useEffect, useRef } from 'react';

import type { ActionMode, DesperatePenalty, GameUIState } from '@/types/game';

export interface GameController {
  setActionMode: (mode: ActionMode) => void;
  selectRuna: (runaId: string) => void;
  endTurn: () => void;
  resolveReaction: (
    type: 'NONE' | 'STANDARD' | 'DESPERATE',
    desperatePenalty?: DesperatePenalty,
  ) => void;
  resetBattle: () => void;
}

interface PhaserGameProps {
  onStateChange: (state: GameUIState) => void;
  onReady: (controller: GameController) => void;
}

export function PhaserGame({ onStateChange, onReady }: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateCallbackRef = useRef(onStateChange);
  const readyCallbackRef = useRef(onReady);

  stateCallbackRef.current = onStateChange;
  readyCallbackRef.current = onReady;

  useEffect(() => {
    let isCancelled = false;
    let game: Phaser.Game | null = null;

    async function initPhaser() {
      const PhaserLib = (await import('phaser')).default;
      const { BootScene } = await import('@/game/BootScene');
      const { TacticalScene } = await import('@/game/TacticalScene');

      if (isCancelled || !containerRef.current) return;

      const bootScene = new BootScene();
      const tacticalScene = new TacticalScene((nextState) => {
        stateCallbackRef.current(nextState);
      });

      game = new PhaserLib.Game({
        type: PhaserLib.AUTO,
        parent: containerRef.current,
        width: 860,
        height: 540,
        backgroundColor: '#020617',
        pixelArt: true,
        scale: {
          mode: PhaserLib.Scale.FIT,
          autoCenter: PhaserLib.Scale.CENTER_BOTH,
        },
        scene: [bootScene, tacticalScene],
      });

      readyCallbackRef.current({
        setActionMode: (mode) => tacticalScene.setActionMode(mode),
        selectRuna: (runaId) => tacticalScene.selectRuna(runaId),
        endTurn: () => tacticalScene.endPlayerTurn(),
        resolveReaction: (type, penalty) =>
          tacticalScene.resolveReaction(type, penalty),
        resetBattle: () => tacticalScene.resetBattle(),
      });
    }

    initPhaser();

    return () => {
      isCancelled = true;
      game?.destroy(true);
      game = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-2xl"
    />
  );
}

===FILE: src/components/TacticalHUD.tsx===
'use client';

import { getRepeatPenaltyDice } from '@/game/dice';
import type { ActionMode, DesperatePenalty, GameUIState } from '@/types/game';

interface TacticalHUDProps {
  state: GameUIState | null;
  onSelectMode: (mode: ActionMode) => void;
  onSelectRuna: (runaId: string) => void;
  onEndTurn: () => void;
  onResolveReaction: (
    type: 'NONE' | 'STANDARD' | 'DESPERATE',
    penalty?: DesperatePenalty,
  ) => void;
  onReset: () => void;
}

export function TacticalHUD({
  state,
  onSelectMode,
  onSelectRuna,
  onEndTurn,
  onResolveReaction,
  onReset,
}: TacticalHUDProps) {
  if (!state) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">
        Carregando sprites e runas...
      </div>
    );
  }

  const {
    player,
    enemies,
    phase,
    turnNumber,
    actionMode,
    actionCounts,
    availableRunas,
    selectedRunaId,
    enemyClock,
    enemyClockMax,
    pendingReaction,
    logs,
  } = state;

  const isPlayerTurn = phase === 'PLAYER_TURN';
  const isFinished = phase === 'VICTORY' || phase === 'DEFEAT';
  const isOvercharge = player.pm <= player.arcaneThreshold;
  const runaPenalty = getRepeatPenaltyDice(actionCounts.RUNA);

  return (
    <aside className="flex flex-col gap-3">
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase text-slate-400">
            Turno {turnNumber}
          </span>
          <span className="rounded bg-sky-500/20 px-2 py-0.5 text-xs font-bold text-sky-300">
            {phase}
          </span>
        </div>

        <div className="flex justify-between text-xs text-slate-400">
          <span>Relógio do Inimigo</span>
          <span className="font-mono text-rose-300">
            {enemyClock}/{enemyClockMax}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {Array.from({ length: enemyClockMax }).map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded ${i < enemyClock ? 'bg-rose-500' : 'bg-slate-800'}`}
            />
          ))}
        </div>
      </div>

      {phase === 'REACTION_PROMPT' && pendingReaction && (
        <div className="rounded-xl border-2 border-amber-400 bg-amber-950/40 p-4 space-y-2">
          <p className="text-xs font-bold text-amber-300">
            {pendingReaction.attackerName} acertou ({pendingReaction.potentialDamage} dano)!
          </p>
          {pendingReaction.canStandardReaction ? (
            <button
              type="button"
              onClick={() => onResolveReaction('STANDARD')}
              className="w-full rounded-lg bg-sky-500 px-3 py-2 text-xs font-bold text-slate-950"
            >
              Reação Padrão (1 PA • {player.defenseDice}d6)
            </button>
          ) : (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => onResolveReaction('DESPERATE', 'TAKE_DAMAGE')}
                className="w-full rounded bg-rose-600 px-2.5 py-1.5 text-left text-xs font-semibold"
              >
                Desesperada (0 PA): -1 PV
              </button>
              <button
                type="button"
                onClick={() => onResolveReaction('DESPERATE', 'EXHAUSTED')}
                className="w-full rounded bg-orange-600 px-2.5 py-1.5 text-left text-xs font-semibold"
              >
                Desesperada (0 PA): Condição Exausto (-1d6)
              </button>
              <button
                type="button"
                onClick={() => onResolveReaction('DESPERATE', 'ADVANCE_CLOCK')}
                className="w-full rounded bg-purple-600 px-2.5 py-1.5 text-left text-xs font-semibold"
              >
                Desesperada (0 PA): +1 Relógio
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => onResolveReaction('NONE')}
            className="w-full rounded bg-slate-800 px-3 py-1.5 text-xs text-slate-300"
          >
            Não Reagir
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sky-300">{player.name}</h2>
          <span className="text-xs text-amber-300">
            PA: {player.pa}/{player.maxPa}
          </span>
        </div>

        <div className="text-xs space-y-1">
          <div className="flex justify-between">
            <span>PV</span>
            <span className="font-mono text-emerald-400">
              {player.pv}/{player.maxPv}
            </span>
          </div>
          <div className="flex justify-between">
            <span>PM (Limiar ≤ {player.arcaneThreshold})</span>
            <span className="font-mono text-purple-300">
              {player.pm}/{player.maxPm} {isOvercharge ? '• SOBRECARGA!' : ''}
            </span>
          </div>
          {player.forcaBuffDice > 0 && (
            <div className="text-amber-300">Buff Força: +{player.forcaBuffDice}d6</div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-1.5 text-xs">
        {enemies.map((e) => (
          <div key={e.id} className="flex justify-between">
            <span className={e.pv > 0 ? 'text-rose-300' : 'line-through text-slate-500'}>
              {e.name} ({e.maxPa} PA)
              {e.burningTurns > 0 ? ' 🔥' : ''}
              {e.numbedPA > 0 ? ' ❄️' : ''}
            </span>
            <span className="font-mono">{e.pv}/{e.maxPv} PV</span>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-2">
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            disabled={!isPlayerTurn}
            onClick={() => onSelectMode('MOVE')}
            className={`rounded px-2 py-1.5 text-xs font-semibold ${
              actionMode === 'MOVE' ? 'bg-sky-600' : 'bg-slate-800'
            }`}
          >
            Mover (1 PA)
          </button>
          <button
            type="button"
            disabled={!isPlayerTurn || player.pa < 1}
            onClick={() => onSelectMode('BASIC_ATTACK')}
            className={`rounded px-2 py-1.5 text-xs font-semibold ${
              actionMode === 'BASIC_ATTACK' ? 'bg-rose-600' : 'bg-slate-800'
            }`}
          >
            Atacar (1 PA)
          </button>
          <button
            type="button"
            disabled={!isPlayerTurn || player.pa < 2}
            onClick={() => onSelectMode('COMPLEX_ATTACK')}
            className={`rounded px-2 py-1.5 text-xs font-semibold ${
              actionMode === 'COMPLEX_ATTACK' ? 'bg-amber-600' : 'bg-slate-800'
            }`}
          >
            Sísmico (2 PA)
          </button>
        </div>

        <div className="pt-1 space-y-1">
          <div className="text-[11px] font-semibold uppercase text-purple-300">
            Runas de Amnia (1 PA {runaPenalty > 0 ? `• -${runaPenalty}d6 rep.` : ''})
          </div>
          {availableRunas.map((runa) => {
            const active = actionMode === 'RUNA' && selectedRunaId === runa.id;
            return (
              <button
                key={runa.id}
                type="button"
                disabled={!isPlayerTurn || player.pa < 1}
                onClick={() => onSelectRuna(runa.id)}
                className={`w-full rounded px-2.5 py-1.5 text-left text-xs ${
                  active
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <div className="flex justify-between font-semibold">
                  <span>
                    {runa.nome} {runa.simbolo}
                  </span>
                  <span>{runa.custo_base} PM</span>
                </div>
                <div className="text-[10px] opacity-80 truncate">
                  {runa.circulo} • Mácula: {runa.macula}
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-1 flex gap-2">
          <button
            type="button"
            disabled={!isPlayerTurn}
            onClick={onEndTurn}
            className="flex-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 disabled:opacity-40"
          >
            Encerrar Turno
          </button>
          {isFinished && (
            <button
              type="button"
              onClick={onReset}
              className="rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950"
            >
              Reiniciar
            </button>
          )}
        </div>
      </div>

      <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs">
        {logs.map((entry) => (
          <div key={entry.id} className="rounded bg-slate-950 p-2">
            <p className="text-slate-200">{entry.message}</p>
            {entry.roll && (
              <p className="font-mono text-[11px] text-slate-400">
                [{entry.roll.rolls.join(', ')}] → {entry.roll.successes} sucs (MoS{' '}
                {entry.roll.mos >= 0 ? `+${entry.roll.mos}` : entry.roll.mos})
              </p>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}

===FILE: src/app/page.tsx===
'use client';

import { useCallback, useRef, useState } from 'react';

import { type GameController, PhaserGame } from '@/components/PhaserGame';
import { TacticalHUD } from '@/components/TacticalHUD';
import type { ActionMode, DesperatePenalty, GameUIState } from '@/types/game';

export default function TacticalGamePage() {
  const [uiState, setUiState] = useState<GameUIState | null>(null);
  const controllerRef = useRef<GameController | null>(null);

  const handleReady = useCallback((controller: GameController) => {
    controllerRef.current = controller;
  }, []);

  const handleSelectMode = useCallback((mode: ActionMode) => {
    controllerRef.current?.setActionMode(mode);
  }, []);

  const handleSelectRuna = useCallback((runaId: string) => {
    controllerRef.current?.selectRuna(runaId);
  }, []);

  const handleEndTurn = useCallback(() => {
    controllerRef.current?.endTurn();
  }, []);

  const handleResolveReaction = useCallback(
    (type: 'NONE' | 'STANDARD' | 'DESPERATE', penalty?: DesperatePenalty) => {
      controllerRef.current?.resolveReaction(type, penalty);
    },
    [],
  );

  const handleReset = useCallback(() => {
    controllerRef.current?.resetBattle();
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-slate-100 md:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight">
            Amnia Tactical — Playtest Isométrico
          </h1>
          <span className="text-xs text-slate-400">
            Phaser 3.80 • Grid 10x10 • Runas &amp; Mácula • PA &amp; Reações
          </span>
        </header>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
          <PhaserGame onStateChange={setUiState} onReady={handleReady} />
          <TacticalHUD
            state={uiState}
            onSelectMode={handleSelectMode}
            onSelectRuna={handleSelectRuna}
            onEndTurn={handleEndTurn}
            onResolveReaction={handleResolveReaction}
            onReset={handleReset}
          />
        </div>
      </div>
    </main>
  );
}
