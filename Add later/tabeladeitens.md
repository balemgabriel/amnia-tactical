# Especificação: Catálogo de Itens Editável (Tabela) + Importador da Wiki

## Contexto e Arquitetura
- **Fonte de Verdade:** Os itens do jogo devem ser centralizados em uma **tabela editável estilo Excel** (ex: `data/items.csv`), permitindo editar valores, descrições, tags e ícones diretamente numa planilha sem precisar mexer em código TypeScript.
- **Ponte com a Wiki:** Criar um script/ferramenta de importação que leia os dados dos itens da minha Wiki (via pasta local, arquivo JSON/TS da Wiki ou endpoint/URL configurável), interprete as propriedades de cada item e gere/atualize automaticamente a planilha `data/items.csv`.
- **Adaptação às Regras do Projeto:** Antes de escrever o código, inspecione como armas, equipamentos, inventário, rolagens de dados (`d6`) e Margem de Sucessos (`MoS`) já estão estruturados no Amnia Tactical para adaptar os campos à arquitetura existente.

---

## 1. Regras Mecânicas dos Itens (Obrigatórias)
Neste sistema de RPG, itens e armas **não possuem dano base isolado**:
- **Dano Bônus (`bonusDamage`):** Armas e equipamentos ofensivos concedem um **bônus numérico somado em cima da Margem de Sucessos (`MoS`)** após um acerto (ex: `danoTotal = MoS + bonusDamage + outrosBonus`), e não uma rolagem de dano separada.
- **Bônus de Dados (`diceBonus`):** Itens, ferramentas ou equipamentos podem conceder dados extras (`+1d6`, `+2d6`, etc.) em perícias, atributos ou ações específicas (ex: `+1d6` em Furtividade, `+1d6` em Medicina, `+1d6` em Defesa).
- **Tags e Efeitos Especiais:** Propriedades adicionais (ex: `contundente`, `arremessavel`, `duas_maos`, `consumivel`, `disfarce`) são representadas por tags estruturadas e metadados opcionais.
- **Propriedades de modificadores e encantamentos**: ler a parte da wiki que cita modificadores e encantamentos e criar tags para eles considerando que quando um item tem o modificador ou encantamento ele recebe uma tag que adiciona o efeito.

---

## 2. Estrutura da Tabela Editável (`data/items.csv`)
Crie a planilha com cabeçalhos claros, fáceis de ler e editar no Excel / LibreOffice / Google Sheets (usando `;` ou `,` de forma consistente e lista de tags separada por `|`):

| Coluna | Tipo | Descrição / Exemplo |
| :--- | :--- | :--- |
| `id` | string | Identificador único e estável (ex: `adaga_ferro`, `kit_gazua`) |
| `name` | string | Nome exibido no jogo (ex: `Adaga de Ferro`) |
| `category` | enum | Categoria (`weapon`, `armor`, `tool`, `consumable`, `disguise`, `misc`) |
| `slot` | string | Onde equipa, se aplicável (`main_hand`, `off_hand`, `two_hands`, `body`, `none`) |
| `bonusDamage` | number | Bônus somado ao `MoS` no acerto (`0` se não der dano bônus) |
| `diceBonus` | number | Quantidade de `d6` extras concedidos (`0` se não der dados extras) |
| `diceBonusTarget` | string | Perícia, atributo ou contexto onde `diceBonus` se aplica (ex: `furtividade`, `ataque`, `defesa`, `none`) |
| `tags` | string[] | Lista separada por `\|` (ex: `leve\|ocultavel\|perfurante`) |
| `icon` | string | Chave ou caminho do ícone/sprite (ex: `icon_dagger_iron`) |
| `description` | string | Descrição curta e limpa para tooltip/inventário |
| `stackable` | boolean | `true` ou `false` |
| `maxStack` | number | Limite de pilha (`1` para não empilhável) |

---

## 3. Importador e Interpretador da Wiki (`scripts/sync-wiki-items.ts`)
- Crie um script executável via npm (ex: `npm run sync:items`) que:
  1. Leia os dados brutos dos itens da Wiki (suporte tanto caminho local do repositório/exportação da Wiki quanto URL/JSON remoto, configurável via argumento ou `.env`).
  2. **Interprete e normalize** os textos/campos da Wiki para o schema acima (ex: extraindo bônus de `+1 dano` para `bonusDamage: 1`, `+1d6 em <perícia>` para `diceBonus: 1` + `diceBonusTarget`, normalizando slugs de `id` e mapeando categorias/tags).
  3. Gere ou atualize o arquivo `data/items.csv` preservando colunas manuais já preenchidas (como `icon`, caso a Wiki ainda não tenha o nome do sprite).
  4. Imprima um resumo no terminal mostrando itens novos importados, itens atualizados e eventuais campos que precisaram de fallback/revisão manual na planilha.

---

## 4. Carregador, Validador e Integração com o Jogo
- Crie um módulo puro `src/systems/items/ItemCatalogLoader.ts` que leia `data/items.csv`, valide tipos, detecte `id`s duplicados ou valores inválidos e exponha o catálogo tipado (`getItemById`, `getItemsByCategory`, `getItemsByTag`).
- **Adaptação no Combate/Perícias:** Atualize/conecte a resolução de ataque e testes de perícia existentes para consumir `bonusDamage` (somado ao `MoS`) e `diceBonus` (somado à pilha de `d6` quando `diceBonusTarget` corresponder à ação), removendo qualquer lógica antiga que tratasse arma como dano base independente.
- Escreva testes unitários cobrindo:
  - Parse e validação da planilha `data/items.csv` (incluindo detecção de erro em linha mal formatada).
  - Interpretação de textos/objetos da Wiki no script de sincronização.
  - Aplicação correta de `bonusDamage` sobre `MoS` e `diceBonus` na pilha de `d6`.