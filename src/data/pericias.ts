/**
 * Catálogo canônico das perícias do Codex Amnia v2:
 * https://amnia-rpg-v2.vercel.app/codex#/regras-regras-pericias
 *
 * Perícias começam em 0 e vão até 5. Atributos começam em 1 e vão até 5.
 * Regra de nomenclatura do mestre: "Luta" e "Briga" são a mesma perícia;
 * o ID canônico no Tactical é sempre `briga`.
 */

export type PericiaCategoria = 'Físicas' | 'Sociais' | 'Mentais';
export type AtributoKey =
  | 'forca'
  | 'destreza'
  | 'carisma'
  | 'inteligencia'
  | 'vontade';

export const ATRIBUTO_POR_PERICIA: Partial<Record<string, AtributoKey>> = {
  'armas-brancas': 'destreza',
  briga: 'forca',
  precisao: 'destreza',
  atletismo: 'forca',
  fortitude: 'forca',
  furtividade: 'destreza',
  ladroagem: 'destreza',
};

/** Perícias que podem compor o pool de um ataque físico. */
export const PERICIAS_COMBATE = ['armas-brancas', 'briga', 'precisao'] as const;

export interface Pericia {
  id: string;
  nome: string;
  categoria: PericiaCategoria;
  descricao: string;
}

export const PERICIAS: Pericia[] = [
  // Físicas
  { id: 'armas-brancas', nome: 'Armas Brancas', categoria: 'Físicas', descricao: 'Espadas, machados, lâminas, lanças e armas corpo a corpo.' },
  { id: 'briga', nome: 'Briga', categoria: 'Físicas', descricao: 'Combate desarmado, agarrões e imobilizações. Também chamada de Luta na Wiki.' },
  { id: 'precisao', nome: 'Precisão', categoria: 'Físicas', descricao: 'Armas de distância: arcos, bestas e armas de fogo.' },
  { id: 'fortitude', nome: 'Fortitude', categoria: 'Físicas', descricao: 'Resistir a efeitos físicos, venenos e dor.' },
  { id: 'furtividade', nome: 'Furtividade', categoria: 'Físicas', descricao: 'Mover-se em silêncio, esconder-se e emboscar.' },
  { id: 'ladroagem', nome: 'Ladroagem', categoria: 'Físicas', descricao: 'Furtar bolsos, abrir fechaduras e desarmar armadilhas manuais.' },
  { id: 'atletismo', nome: 'Atletismo', categoria: 'Físicas', descricao: 'Correr, nadar, escalar, saltar e resistir à fadiga.' },
  { id: 'oficios', nome: 'Ofícios', categoria: 'Físicas', descricao: 'Criar, consertar ou modificar equipamentos; forjar e engenharia.' },
  { id: 'sobrevivencia', nome: 'Sobrevivência', categoria: 'Físicas', descricao: 'Rastrear, caçar, identificar plantas/venenos e acampar.' },
  { id: 'conducao', nome: 'Condução', categoria: 'Físicas', descricao: 'Pilotar montarias, dirigir carruagens e veículos simples.' },
  // Sociais
  { id: 'persuasao', nome: 'Persuasão', categoria: 'Sociais', descricao: 'Convencer, negociar e argumentar com lógica ou emoção.' },
  { id: 'intimidacao', nome: 'Intimidação', categoria: 'Sociais', descricao: 'Coagir, ameaçar e impor medo pela presença.' },
  { id: 'empatia-animal', nome: 'Empatia Animal', categoria: 'Sociais', descricao: 'Pacificar, interagir e treinar animais.' },
  { id: 'subterfugio', nome: 'Subterfúgio', categoria: 'Sociais', descricao: 'Mentir, dissimular, criar álibis e falsas identidades.' },
  { id: 'manipulacao', nome: 'Manipulação', categoria: 'Sociais', descricao: 'Mentir, dissimular, criar álibis e falsas identidades.' },
  { id: 'manha', nome: 'Manha', categoria: 'Sociais', descricao: 'Submundo, gírias, contatos ilegais e regras da rua.' },
  { id: 'etiqueta', nome: 'Etiqueta', categoria: 'Sociais', descricao: 'Protocolo da nobreza, jantares formais e boas maneiras.' },
  { id: 'introspeccao', nome: 'Introspecção', categoria: 'Sociais', descricao: 'Ler intenções, perceber desconforto e entender motivações ocultas.' },
  { id: 'lideranca', nome: 'Liderança', categoria: 'Sociais', descricao: 'Inspirar aliados, organizar grupos e dar ordens efetivas.' },
  { id: 'performance', nome: 'Performance', categoria: 'Sociais', descricao: 'Cantar, tocar instrumentos, dançar e entreter multidões.' },
  // Mentais
  { id: 'arcanismo', nome: 'Arcanismo', categoria: 'Mentais', descricao: 'Teoria mágica, identificação de feitiços, runas e entidades.' },
  { id: 'erudicao', nome: 'Erudição', categoria: 'Mentais', descricao: 'História, nobreza, geografia, leis e línguas.' },
  { id: 'investigacao', nome: 'Investigação', categoria: 'Mentais', descricao: 'Deduzir pistas, conectar fatos e examinar cenas.' },
  { id: 'medicina', nome: 'Medicina', categoria: 'Mentais', descricao: 'Tratar ferimentos, identificar doenças e cirurgia de campo.' },
  { id: 'navegacao', nome: 'Navegação', categoria: 'Mentais', descricao: 'Orientar-se por estrelas, mapas, mar ou florestas densas.' },
  { id: 'percepcao', nome: 'Percepção', categoria: 'Mentais', descricao: 'Notar detalhes, ouvir passos e vigiar um local.' },
  { id: 'politica', nome: 'Política', categoria: 'Mentais', descricao: 'Conhecer cortes, leis, burocracia e jogos de poder.' },
  { id: 'religiao', nome: 'Religião', categoria: 'Mentais', descricao: 'Dogmas, rituais sagrados e hierarquias divinas.' },
  { id: 'tatica', nome: 'Tática', categoria: 'Mentais', descricao: 'Leitura de campo de batalha, emboscadas e moral de tropas.' },
  { id: 'tecnologia', nome: 'Tecnologia', categoria: 'Mentais', descricao: 'Mecanismos complexos, relógios e engenharia avançada.' },
];

/** Nomes alternativos usados pela Wiki e por fichas externas. */
const PERICIA_ALIASES: Record<string, string> = {
  luta: 'briga',
  'luta-desarmada': 'briga',
  'combate-desarmado': 'briga',
  'armas': 'armas-brancas',
  'animais': 'empatia-animal',
  'ocultismo': 'arcanismo',
};

const slug = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim()
    .replace(/[_\s]+/g, '-');

/** Converte qualquer grafia externa para o ID canônico da perícia. */
export function normalizeSkillId(value: string): string {
  const key = slug(value);
  return PERICIA_ALIASES[key] ?? key;
}

export function getPericiaNome(skillId: string): string {
  const id = normalizeSkillId(skillId);
  return PERICIAS.find((pericia) => pericia.id === id)?.nome ?? skillId;
}

export function getPericiaAtributo(skillId: string): AtributoKey | null {
  return ATRIBUTO_POR_PERICIA[normalizeSkillId(skillId)] ?? null;
}
