---
name: tactical-ui
description: Diretrizes de arquitetura e design visual clean, autoral e minimalista para a UI e o HUD de combate tático do Amnia Tactical (Phaser + TypeScript). Use sempre que criar, refatorar ou estilizar telas, painéis, tooltips ou componentes de interface.
---

# Tactical UI — Guia de Design e Arquitetura

## 1. Filosofia Visual (Anti-Estética Genérica de IA)
O visual deve lembrar interfaces táticas funcionais e editoriais (como *Into the Breach*, *Shadowrun*, *Battle Brothers* ou CRPGs modernos limpos), com foco total em leitura rápida e baixo ruído visual.

### Regras Obrigatórias
- **Paleta contida:** Use no máximo 2 tons neutros escuros/foscos para painéis (ex: `#111315` e `#191C20`), 1 cor de texto principal (`#E6E8EB`), 1 cor de texto secundário (`#8B929A`) e 1 cor de destaque funcional (ex: âmbar/ouro velho `#D49B35` para seleção/turno ativo, vermelho seco `#C94A4A` para dano/alerta).
- **Geometria seca:** Use bordas finas de `1px` sólidas (`rgba(255,255,255,0.10)` ou `#2A2F36`) e `border-radius` mínimo (`0px` a `3px`).
- **Tipografia disciplinada:** Use números tabulares (`font-variant-numeric: tabular-nums`) para HP, PA, relógios e chances. Labels devem ter no máximo 1 a 3 palavras.
- **Hierarquia espacial:** O centro da tela pertence ao mapa/combate. HUDs devem ficar ancorados nas bordas (topo para status/iniciativa, base para PA/habilidades/ações) com altura compacta.

### Proibições Estritas (Nunca Fazer)
- **NUNCA** use gradientes roxos, azuis neon ou fundo arco-íris.
- **NUNCA** use `box-shadow` difuso gigante, brilho neon (`glow`) ou `backdrop-filter: blur()` exagerado estilo "glassmorphism" genérico.
- **NUNCA** use `border-radius` arredondado (`8px+` ou pílulas) em painéis e slots táticos.
- **NUNCA** escreva frases explicativas dentro de botões, headers ou cards (sem subtítulos decorativos como *"Gerencie suas ações táticas abaixo"*).
- **NUNCA** polua botões com ícones genéricos quando texto curto ou número resolve melhor.

## 2. Arquitetura e Separação de Responsabilidades
- **Desacoplamento total:** Componentes de UI nunca calculam dano, rolagem de `d6`, margem de sucessos (`MoS`) ou regras de combate. A UI apenas recebe um estado imutável/snapshot e dispara callbacks/eventos de intenção (ex: `onSelectSkill(id)`, `onEndTurn()`).
- **Componentização:** Quebre o HUD em blocos pequenos e independentes (ex: `TopStatusBar`, `InitiativeTrack`, `ActionPointsBar`, `SkillHotbar`, `TargetClockPanel`, `CombatTooltip`).
- **Estados explícitos:** Todo elemento interativo deve estilizar claramente:
  - `default` (repouso discreto)
  - `hover` (borda mais clara, sem pular/escalar exageradamente)
  - `selected / active` (borda e indicador na cor de destaque)
  - `disabled / insufficient-ap` (opacidade reduzida `0.4` + `cursor: not-allowed`)

## 3. Padrões Específicos do Amnia Tactical
- **Relógio de Ameaça (Inimigos):** Exibir em segmentos discretos e geométricos (nunca barra de PV verde/vermelha tradicional para inimigos), mostrando claramente segmentos preenchidos vs. totais e ícones/tags curtas para flags ativas (`Resiliência`, `Armadura`, `Fase`).
- **Partes do Corpo (Called Shots):** Exibir em diagrama ou lista compacta com estado visual limpo (`Intacto`, `Ferido <= 50%`, `Desativado 0`), destacando penalidades ativas (`-1d6`, `-1 Mov`).
- **Tooltips:** Aparecem apenas no hover/foco, ancorados de forma previsível (sem seguir o cursor causando tremor), mostrando: Nome, Custo de PA, Modificador/Alcance e 1 linha objetiva de efeito.

## 4. Checklist Antes de Finalizar Qualquer Tarefa de UI
1. Existe alguma regra de combate dentro do arquivo de UI? Se sim, mova para `src/rules/`.
2. Todos os números de status usam `tabular-nums` para não "dançar" quando mudam?
3. A interface continua legível em `1280x720` e `1920x1080` sem cobrir o campo de batalha?
4. Removi sombras pesadas, gradientes artificiais e textos redundantes?