import type {
  CompanionDefinition,
  ShopCatalogEntry,
  ShopEffect,
  ShopItem,
  ShopQuality,
} from '@/types/shop';
import { QUALITY_LEVEL, QUALITY_SURCHARGE } from '@/types/shop';

type EffectInput = ShopEffect | undefined;

function gear(
  id: string,
  name: string,
  category: ShopItem['category'],
  priceZigs: number,
  description: string,
  effect?: EffectInput,
): ShopItem {
  return { id, name, category, priceZigs, description, ...(effect ? { effect } : {}) };
}

function consumable(
  id: string,
  name: string,
  priceZigs: number,
  description: string,
  effect: ShopEffect,
): ShopItem {
  return { id, name, category: 'consumable', priceZigs, description, effect, stackable: true };
}

function ally(companion: CompanionDefinition): ShopItem {
  return {
    id: `ally-${companion.id}`,
    name: companion.name,
    category: 'ally',
    priceZigs: companion.salaryZigsPerDay,
    description: `${companion.description} Salário: ${companion.salaryZigsPerDay}zgs/dia.`,
    companion,
  };
}

function pet(
  id: string,
  name: string,
  priceZigs: number,
  description: string,
): ShopItem {
  return {
    id,
    name,
    category: 'pet',
    priceZigs,
    description,
    available: false,
  };
}

/**
 * Catálogo transcrito de https://amnia-rpg-v2.vercel.app/codex#/itens-equipamento.
 * `effect` é a tradução jogável no Tactical; a descrição preserva a regra da wiki.
 * Armas/armaduras com modificação já embutida recebem um dado/dano extra.
 */
export const SHOP_ITEMS: ShopItem[] = [
  // ---------------------------------------------------------------- Armas Corpo a Corpo
  gear('adaga', 'Adaga', 'melee', 10, 'Arma leve de lâmina curta.', { attackDice: 1 }),
  gear('lanca', 'Lança', 'melee', 13, 'Arma de haste.', { attackDice: 1 }),
  gear('machadinha', 'Machadinha', 'melee', 13, 'Arma de arremesso e combate próximo.', { attackDice: 1 }),
  gear('martelo', 'Martelo', 'melee', 15, 'Arma de impacto.', { damageBonus: 1 }),
  gear('chicote', 'Chicote', 'melee', 15, 'Alcance irregular; Coxa de armadura não se aplica.', { attackDice: 1 }),
  gear('garras', 'Garras', 'melee', 15, 'Arma natural desarmada.', { attackDice: 1 }),
  gear('espada-curta', 'Espada Curta', 'melee', 18, 'Lâmina versátil.', { attackDice: 1 }),
  gear('machado', 'Machado', 'melee', 20, 'Arma pesada de dois gumes.', { damageBonus: 1 }),
  gear('espada-longa', 'Espada Longa', 'melee', 25, 'Arma branca clássica.', { attackDice: 1, damageBonus: 1 }),
  gear('alabarda', 'Alabarda', 'melee', 25, 'Haste com lâmina e ponta.', { damageBonus: 1 }),
  gear('sabre', 'Sabre', 'melee', 25, 'Lâmina curva de cavalaria.', { attackDice: 1, damageBonus: 1 }),
  gear('adaga-aparagem', 'Adaga de Aparagem', 'melee', 25, 'Contém Mod Balanceada: +1 dado de Defesa.', { attackDice: 1, defenseDice: 1 }),
  gear('lanca-obsidiana-lirizatl', 'Lança de Obsidiana Lirizatl', 'melee', 25, 'Contém Mod Serrada: margem +3 causa sangramento.', { attackDice: 1, damageBonus: 1 }),
  gear('rapieira-colviana', 'Rapieira Corviana', 'melee', 35, 'Contém Mod Perfurante: ignora RD do alvo.', { attackDice: 2 }),
  gear('machado-guerra-hjal', 'Machado de Guerra Hjal', 'melee', 38, 'Contém Mod Perfurante: ignora RD do alvo.', { attackDice: 1, damageBonus: 1 }),

  // ---------------------------------------------------------------- Armas à Distância
  gear('estilingue', 'Estilingue', 'ranged', 8, 'Causa -1 de dano.', { attackDice: 1, damageBonus: -1 }),
  gear('zarabatana', 'Zarabatana', 'ranged', 8, 'Causa -1 de dano.', { attackDice: 1, damageBonus: -1 }),
  gear('arco-curto', 'Arco Curto', 'ranged', 12, 'Causa -1 de dano.', { attackDice: 1, damageBonus: -1 }),
  gear('besta-uma-mao', 'Besta de uma Mão', 'ranged', 14, 'Causa -1 de dano.', { attackDice: 1, damageBonus: -1 }),
  gear('arco-longo', 'Arco Longo', 'ranged', 16, 'Arco de guerra.', { attackDice: 1 }),
  gear('besta', 'Besta', 'ranged', 16, 'Mecanismo de disparo.', { attackDice: 1 }),
  gear('arco-cavalaria', 'Arco de Cavalaria', 'ranged', 20, '+1 dado ao atacar montado (efeito ativo com montarias).', { attackDice: 1 }),
  gear('zarabatana-lirizatl', 'Zarabatana Lirizatl', 'ranged', 25, 'Causa -1 de dano; todo tiro é Envenenado.', { attackDice: 1, damageBonus: -1 }),
  gear('arco-elfico', 'Arco Élfico', 'ranged', 25, 'Contém Mod Marcial: +1 SAVE DC para ataques desta arma.', { attackDice: 2 }),
  gear('pistola-pederneira', 'Pistola Pederneira', 'ranged', 25, 'Necessita de Pólvora.', { attackDice: 1 }),
  gear('besta-colviana-uma-mao', 'Besta Corviana de Uma Mão', 'ranged', 25, 'Contém Mod Leve: +1 dado em reações.', { attackDice: 2 }),
  gear('mosquete', 'Mosquete', 'ranged', 35, 'Pólvora; Mod Perfurante: ignora RD.', { attackDice: 1, damageBonus: 1 }),
  gear('bafo-dragao', 'Bafo de Dragão', 'ranged', 38, 'Pólvora; toda munição é flamejante.', { damageBonus: 2 }),
  gear('besta-repeticao', 'Besta de Repetição', 'ranged', 38, 'Ignora a primeira desvantagem de ataque repetido.', { attackDice: 2 }),
  gear('balista-gigante', 'Balista de Gigante', 'ranged', 40, 'Mod Perfurante; Mirar aumenta o dano em +1.', { attackDice: 1, damageBonus: 1 }),

  // ---------------------------------------------------------------- Munições
  gear('municao-lacerante', 'Munição Lacerante', 'ammunition', 10, 'Ao acertar, SAVE DC contra sangramento.', { damageBonus: 1 }),
  gear('municao-envenenada', 'Munição Envenenada', 'ammunition', 10, 'Ao acertar, SAVE DC contra envenenamento.', { damageBonus: 1 }),
  gear('municao-incendiaria', 'Munição Incendiária', 'ammunition', 10, 'Ao acertar, SAVE DC contra queimadura.', { damageBonus: 1 }),
  gear('municao-prata', 'Munição de Prata', 'ammunition', 15, '+1 de dano contra Criaturas da Noite.', { damageBonus: 1 }),
  gear('municao-explosiva', 'Munição Explosiva', 'ammunition', 20, 'Causa dano em área de 1 metro.', { damageBonus: 2 }),
  gear('municao-arcanita', 'Munição de Arcanita', 'ammunition', 25, 'Aumenta o Limiar do alvo igual à margem de falha do SAVE.', { damageBonus: 1 }),

  // ---------------------------------------------------------------- Armaduras
  gear('traje-escuro', 'Traje de Escuro', 'armor', 15, '+1d6 em Furtividade (RD máx. 0).', { skillDice: { furtividade: 1 } }),
  gear('gibao-aventureiro', 'Gibão de Aventureiro', 'armor', 20, '+1d6 em Atletismo ou Sobrevivência (RD máx. 0).', { skillDice: { atletismo: 1 } }),
  gear('traje-nobre', 'Traje de Nobre', 'armor', 30, '+1d6 em Etiqueta (RD máx. 0).', { skillDice: { etiqueta: 1 } }),
  gear('couro-batido-reforcado', 'Couro Batido Reforçado', 'armor', 30, 'RDF 1; -1d6 em Furtividade.', { shield: 1, skillDice: { furtividade: -1 } }),
  gear('cota-malha', 'Cota de Malha', 'armor', 40, 'RDF 1; +1d6 em Intimidação, -1d6 em Furtividade.', { shield: 1, skillDice: { intimidacao: 1, furtividade: -1 } }),
  gear('colete-couro-negro-colviano', 'Colete de Couro Negro Corviano', 'armor', 65, 'RDF 1; +1d6 em Furtividade.', { shield: 1, skillDice: { furtividade: 1 } }),
  gear('cota-malha-elfica', 'Cota de Malha Élfica', 'armor', 70, 'RD 1; Mod Ajustada reduz desvantagem de DES.', { shield: 1 }),
  gear('armadura-placas', 'Armadura de Placas', 'armor', 75, 'RDF 2; -2d6 em DES, Atletismo e Furtividade.', { shield: 2, skillDice: { destreza: -2, atletismo: -2, furtividade: -2 } }),
  gear('armadura-escamas-tratadas', 'Armadura de Escamas Tratadas', 'armor', 80, 'RDF 2; resistência a fogo; -2d6 em DES/Atletismo/Furtividade.', { shield: 2, skillDice: { destreza: -2, atletismo: -2, furtividade: -2 } }),
  gear('armadura-ferro-negro', 'Armadura de Ferro Negro', 'armor', 85, 'RDF 2; ignora 1 ponto de dano de qualquer fonte.', { shield: 2 }),
  gear('manto-chumbo-runico', 'Manto de Chumbo Rúnico', 'armor', 90, 'RDM 1; resfria o Limiar igual ao dano negado.', { shield: 1 }),
  gear('armadura-placas-cerimoniais-redianas', 'Armadura de Placas Cerimoniais Redianas', 'armor', 90, 'RD 1; ao gastar todos os PA recupera 1 Ímpeto.', { shield: 1 }),

  // ---------------------------------------------------------------- Equipamento
  gear('capuz-viajante', 'Capuz de Viajante', 'equipment', 10, '+1d6 em Sobrevivência contra clima severo.', { skillDice: { sobrevivencia: 1 } }),
  gear('escudo-madeira', 'Escudo de Madeira', 'equipment', 15, '+1d6 em testes de Defesa.', { shield: 1, defenseDice: 1 }),
  gear('botas-escalada', 'Botas de Escalada (com ganchos)', 'equipment', 20, '+1 sucesso automático em Atletismo para escalar.', { skillDice: { atletismo: 1 } }),
  gear('escudo-aparagem', 'Escudo de Aparagem', 'equipment', 25, '+1 RD ao usar a Ação de Aparar.', { shield: 1, defenseDice: 1 }),
  gear('cinto-bolsos-ocultos', 'Cinto de Bolsos Ocultos', 'equipment', 25, '+1d6 em Ladroagem para ocultar objetos.', { skillDice: { ladroagem: 1 } }),
  gear('chapeu-escoteiro', 'Chapéu do Escoteiro', 'equipment', 25, '+1d6 em Percepção para notar emboscadas.', { skillDice: { percepcao: 1 } }),
  gear('manoplas-agarrar', 'Manoplas de Agarrar', 'equipment', 30, '+1d6 em Luta Agarrada e Atletismo (escalar).', { skillDice: { atletismo: 1, briga: 1 } }),
  gear('varinha-simples', 'Varinha Simples', 'equipment', 30, 'Supressão reduz seu Limiar em 1 ponto adicional (máx. 1).', { runeDice: { supressao: 1 } }),
  gear('escudo-espinhado', 'Escudo Espinhado', 'equipment', 35, '+1d6 em Defesa; Mod Espinhada.', { shield: 1, defenseDice: 1 }),
  gear('paves', 'Pavês (Escudo de Torre)', 'equipment', 45, '+2d6 em Defesa e RD 1 contra disparos frontais; -1 deslocamento.', { shield: 1, defenseDice: 2 }),
  gear('cajado-carvalho-arcano', 'Cajado de Carvalho Arcano', 'equipment', 50, 'Limiar Arcano máximo +2 enquanto empunhado.', { arcaneLimitBonus: 2 }),
  gear('manopla-guerra', 'Manopla de Guerra', 'equipment', 40, '+1 dano desarmado.', { damageBonus: 1 }),
  gear('manopla-pesada', 'Manopla Pesada', 'equipment', 65, '+1 dano desarmado; aceita mods de armadura.', { damageBonus: 1 }),
  gear('elmo-guerra', 'Elmo de Guerra', 'equipment', 65, '+1d6 em Liderança e Intimidação.', { skillDice: { lideranca: 1, intimidacao: 1 } }),
  gear('varinha-elfica', 'Varinha Élfica', 'equipment', 75, 'Supressão reduz seu Limiar em 1 ponto adicional.', { runeDice: { supressao: 1 } }),
  gear('escudo-canhão-gorvnon', 'Escudo Canhão Gorvnon', 'equipment', 80, 'Pólvora; +2d6 em Defesa, RD 1 contra disparos; -1 deslocamento.', { shield: 1, defenseDice: 2 }),
  gear('cajado-lua', 'Cajado da Lua', 'equipment', 90, 'Limiar +4 e Complexidade -1.', { arcaneLimitBonus: 4 }),
  gear('tiara-cristal', 'Tiara de Cristal (Rara)', 'equipment', 100, '+1 PM máximo enquanto equipada.', { maxPmBonus: 1 }),
  gear('orbe-vidro-negro', 'Orbe de Vidro Negro', 'equipment', 130, 'Aumenta o nível de 1 Runa em +1 por 1 PA.', { runeDice: { todos: 1 } }),

  // ---------------------------------------------------------------- Acessórios
  gear('amuleto-mente-focada', 'Amuleto de Mente Focada', 'accessory', 40, '+1d6 em Saves de Vontade contra medo/pânico/encantamento.', { willSaveDice: 1 }),
  gear('pingente-prata-runica', 'Pingente de Prata Rúnica', 'accessory', 30, 'Uma vez por cena, +1 dado para resistir a um efeito.', { willSaveDice: 1 }),
  gear('anel-prata-elemental', 'Anel de Prata com Pedra Elemental', 'accessory', 60, '+1 nível em uma Runa elemental (sem níveis lendários).', { runeDice: { elemento: 1 } }),
  gear('pulseira-contas-osso', 'Pulseira de Contas de Osso', 'accessory', 50, '+1 dado em Magias de Canalização Ritual.', { runeDice: { ritual: 1 } }),
  gear('amuleto-protecao-simples', 'Amuleto de Proteção Simples', 'accessory', 55, '+1 RD a um tipo de dano.', { shield: 1 }),
  gear('colar-pedras-coloridas', 'Colar de Pedras Coloridas', 'accessory', 45, '+1d6 em Persuasão e Empatia Animal.', { skillDice: { persuasao: 1, empatiaAnimal: 1 } }),
  gear('pingente-olho-gato', 'Pingente de Olho de Gato', 'accessory', 20, 'Reduz dano de queda pela metade.', {}),
  gear('corrente-supressora', 'Corrente Supressora', 'accessory', 60, 'Força supressão constante caso falhe SAVE DC3.', {}),
  gear('cinto-fivelas', 'Cinto com Fivelas', 'accessory', 35, '+1 dano para armas de arremesso.', { damageBonus: 1 }),
  gear('brincos-prata', 'Brincos de Prata', 'accessory', 40, '+1 em uma Perícia.', { skillDice: { geral: 1 } }),
  gear('cordao-medalhao-lirizatl', 'Cordão com Medalhão Lirizatl', 'accessory', 70, '+1 em testes de Carisma.', { skillDice: { carisma: 1 } }),

  // ---------------------------------------------------------------- Kits (equipamento)
  gear('kit-sobrevivencia', 'Kit de Sobrevivência', 'equipment', 10, 'Mochila, cantil, corda, tochas, isqueiro e ração para 3 dias.', { skillDice: { sobrevivencia: 1 } }),
  gear('kit-ladao', 'Kit de Ladrão', 'equipment', 35, 'Gazuas, lima, corda de seda, óleo; +1d6 em Ladroagem.', { skillDice: { ladroagem: 1 } }),
  gear('kit-curandeiro', 'Kit de Curandeiro', 'equipment', 40, 'Ataduras, talas, 2 Poções de Cura Básica; +1d6 em Medicina.', { skillDice: { medicina: 1 } }),
  gear('kit-arcano', 'Kit Arcano', 'equipment', 50, 'Foco mágico, pergaminhos, tinta rúnica; +1d6 em Arcanismo.', { skillDice: { arcanismo: 1 } }),

  // ---------------------------------------------------------------- Poções e Elixires
  consumable('pocao-cura-basica', 'Poção de Cura Básica', 10, 'Recupera 3 PV.', { healPv: 3 }),
  consumable('pocao-cura-superior', 'Poção de Cura Superior', 25, 'Recupera 5 PV.', { healPv: 5 }),
  consumable('pocao-cura-maior', 'Poção de Cura Maior', 50, 'Recupera 10 PV.', { healPv: 10 }),
  consumable('elixir-mana', 'Elixir de Mana', 20, '+2 PM temporários por 1 rodada.', { tempPm: 2 }),
  consumable('elixir-mana-superior', 'Elixir de Mana Superior', 45, '+2 PM temporários por 1 cena.', { tempPm: 2 }),
  consumable('tonico-impeto', 'Tônico de Ímpeto', 30, 'Recupera 2 pontos de Ímpeto imediatamente.', { impetus: 2 }),
  consumable('pocao-dedo-gigante', 'Poção Dedo de Gigante', 50, 'Por 1 cena: +1d6 em Força/Atletismo, +1 dano corpo a corpo.', { skillDice: { forca: 1, atletismo: 1 }, damageBonus: 1 }),
  consumable('pocao-reducao', 'Poção de Redução', 40, 'Por 1 cena: +2d6 em Furtividade, -1d6 em Força.', { skillDice: { furtividade: 2, forca: -1 } }),
  consumable('elixir-invisibilidade', 'Elixir de Invisibilidade', 80, 'Invisível por 3 turnos ou até atacar.', { skillDice: { furtividade: 2 } }),
  consumable('pocao-velocidade', 'Poção de Velocidade', 60, '+1d6 em Destreza e +1 espaço de deslocamento.', { skillDice: { destreza: 1 } }),
  consumable('tonico-resistencia', 'Tônico de Resistência', 35, '+1 RD contra dano físico por 1 cena.', { shield: 1 }),
  consumable('elixir-protecao-magica', 'Elixir de Proteção Mágica', 40, '+1d6 em Saves de Vontade contra magia.', { willSaveDice: 1 }),
  consumable('pocao-forca-touro', 'Poção de Força do Touro', 45, '+2d6 em Força e +2 dano corpo a corpo.', { skillDice: { forca: 2 }, damageBonus: 2 }),
  consumable('elixir-visao-noturna', 'Elixir de Visão Noturna', 30, 'Enxerga em escuridão total por 1 hora.', { skillDice: { percepcao: 1 } }),
  consumable('antidoto-universal', 'Antídoto Universal', 25, 'Remove venenos e a condição Envenenado.', {}),

  // ---------------------------------------------------------------- Aliados (NPC ajudantes)
  ally({
    id: 'escudeiro',
    name: 'Escudeiro / Carregador',
    pv: 4,
    dice: 2,
    damage: 0,
    range: 1,
    role: 'support',
    salaryZigsPerDay: 2,
    description: 'Carrega 50kg extra e prepara acampamentos.',
  }),
  ally({
    id: 'batedor',
    name: 'Batedor Local',
    pv: 6,
    dice: 4,
    damage: 0,
    range: 2,
    role: 'support',
    salaryZigsPerDay: 5,
    description: 'Conhece a região e armadilhas naturais.',
  }),
  ally({
    id: 'rook',
    name: 'Mercenário Guarda-Costas (Rook)',
    pv: 8,
    dice: 4,
    damage: 1,
    range: 1,
    role: 'attacker',
    salaryZigsPerDay: 10,
    description: 'Soldado de infantaria básico.',
  }),
  ally({
    id: 'arqueiro',
    name: 'Arqueiro Mercenário',
    pv: 8,
    dice: 5,
    damage: 2,
    range: 5,
    role: 'attacker',
    salaryZigsPerDay: 12,
    description: 'Especialista em combate à distância.',
  }),
  ally({
    id: 'duelista',
    name: 'Duelista Especialista (Elite)',
    pv: 12,
    dice: 6,
    damage: 2,
    range: 1,
    role: 'attacker',
    salaryZigsPerDay: 25,
    description: 'Espadachim experiente.',
  }),
  ally({
    id: 'mago-batalha',
    name: 'Mago de Batalha Contratado',
    pv: 8,
    dice: 5,
    damage: 2,
    range: 4,
    role: 'attacker',
    salaryZigsPerDay: 30,
    description: 'Conjura magias de nível 1-2.',
  }),
  ally({
    id: 'curandeiro',
    name: 'Curandeiro / Médico',
    pv: 6,
    dice: 4,
    damage: 0,
    range: 2,
    role: 'healer',
    salaryZigsPerDay: 15,
    description: 'Estabiliza feridos e cura fora de combate.',
  }),
  ally({
    id: 'nobre',
    name: 'Aristocrata / Nobre',
    pv: 4,
    dice: 3,
    damage: 0,
    range: 2,
    role: 'support',
    salaryZigsPerDay: 20,
    description: 'Acesso a eventos sociais e informações.',
  }),
  ally({
    id: 'mercador',
    name: 'Mercador / Comerciante',
    pv: 5,
    dice: 3,
    damage: 0,
    range: 2,
    role: 'support',
    salaryZigsPerDay: 10,
    description: 'Descontos em compras e mercado negro.',
  }),
  ally({
    id: 'alquimista',
    name: 'Cientista / Alquimista',
    pv: 5,
    dice: 4,
    damage: 0,
    range: 2,
    role: 'support',
    salaryZigsPerDay: 18,
    description: 'Identifica substâncias e cria poções simples.',
  }),
  ally({
    id: 'bardo',
    name: 'Bardo / Entretenedor',
    pv: 5,
    dice: 3,
    damage: 0,
    range: 3,
    role: 'support',
    salaryZigsPerDay: 8,
    description: 'Coleta rumores e melhora o moral do grupo.',
  }),
  ally({
    id: 'informante',
    name: 'Ladrão / Informante',
    pv: 6,
    dice: 4,
    damage: 0,
    range: 2,
    role: 'support',
    salaryZigsPerDay: 12,
    description: 'Informações ilegais, fechaduras e rotas de fuga.',
  }),
  ally({
    id: 'clérigo',
    name: 'Sacerdote / Clérigo',
    pv: 6,
    dice: 3,
    damage: 0,
    range: 2,
    role: 'healer',
    salaryZigsPerDay: 15,
    description: 'Bênçãos e rituais; +1d6 em Saves de Vontade.',
  }),
  ally({
    id: 'engenheiro',
    name: 'Engenheiro / Construtor',
    pv: 5,
    dice: 4,
    damage: 0,
    range: 2,
    role: 'support',
    salaryZigsPerDay: 20,
    description: 'Avalia estruturas, cria armadilhas e repara equipamentos.',
  }),
  ally({
    id: 'guia-caravana',
    name: 'Guia de Caravana',
    pv: 7,
    dice: 4,
    damage: 0,
    range: 2,
    role: 'support',
    salaryZigsPerDay: 8,
    description: 'Rotas seguras; +1d6 em Sobrevivência para o grupo.',
  }),

  // ---------------------------------------------------------------- Pets/montarias (depois)
  pet('pet-gato-corvo', 'Gato ou Corvo de Estimação', 5, 'Companheiro animal: +1d6 em Percepção passiva.'),
  pet('pet-cao-caca', 'Cão de Caça Pequeno', 15, 'Rastreamento e Sobrevivência; ataque 3d6.'),
  pet('pet-mula-cavalo-carga', 'Mula ou Cavalo de Carga', 40, 'Carrega 150kg; deslocamento 8.'),
  pet('pet-cavalo-montaria', 'Cavalo de Montaria (Comum)', 80, 'Deslocamento 12.'),
  pet('pet-cavalo-guerra', 'Cavalo de Guerra (Treinado)', 150, 'Não entra em pânico; pode Investir com o cavaleiro.'),
];

const ITEM_INDEX = new Map(SHOP_ITEMS.map((item) => [item.id, item]));

export const SHOP_CATEGORIES: { id: ShopItem['category'] | 'all'; label: string }[] = [
  { id: 'all', label: 'Tudo' },
  { id: 'melee', label: 'Corpo a corpo' },
  { id: 'ranged', label: 'À distância' },
  { id: 'ammunition', label: 'Munições' },
  { id: 'armor', label: 'Armaduras' },
  { id: 'equipment', label: 'Equipamento' },
  { id: 'accessory', label: 'Acessórios' },
  { id: 'consumable', label: 'Consumíveis' },
  { id: 'ally', label: 'Aliados' },
  { id: 'pet', label: 'Pets (depois)' },
];

export function getShopItem(itemId: string): ShopItem | undefined {
  return ITEM_INDEX.get(itemId);
}

export function getShopCatalogEntry(
  itemId: string,
  quality: ShopQuality = 'comum',
): ShopCatalogEntry | undefined {
  const item = ITEM_INDEX.get(itemId);
  if (!item) return undefined;
  return { item, priceZigs: getShopPrice(item, quality) };
}

/** Preço da wiki + acréscimo de qualidade (itens de consumo não têm qualidade). */
export function getShopPrice(item: ShopItem, quality: ShopQuality = 'comum'): number {
  if (!isQualityItem(item) || item.category === 'ally') return item.priceZigs;
  return item.priceZigs + QUALITY_SURCHARGE[quality];
}

export function isQualityItem(item: ShopItem): boolean {
  return !item.stackable && item.category !== 'ally' && item.category !== 'pet';
}

export function isEquippable(item: ShopItem): boolean {
  return (
    item.available !== false &&
    !item.stackable &&
    item.category !== 'ally' &&
    item.category !== 'pet' &&
    item.category !== 'ammunition'
  );
}

export function isCompanionItem(item: ShopItem): boolean {
  return item.category === 'ally' && Boolean(item.companion);
}

/** Bônus principal de um item escala com a qualidade escolhida. */
export function scaleEffectForQuality(
  effect: ShopEffect | undefined,
  quality: ShopQuality,
): ShopEffect | undefined {
  if (!effect) return undefined;
  const level = QUALITY_LEVEL[quality];
  const scaled: ShopEffect = { ...effect };
  const diceKeys = ['attackDice', 'defenseDice', 'damageBonus', 'willSaveDice'] as const;
  for (const key of diceKeys) {
    const value = effect[key];
    if (value === undefined) continue;
    const sign = Math.sign(value);
    scaled[key] = sign === 0 ? value : value + sign * level;
  }
  if (effect.skillDice) {
    scaled.skillDice = Object.fromEntries(
      Object.entries(effect.skillDice).map(([skill, value]) => {
        const sign = Math.sign(value);
        return [skill, sign === 0 ? value : value + sign * level];
      }),
    );
  }
  return scaled;
}
