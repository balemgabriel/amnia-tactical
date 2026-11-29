Quero implementar um sistema de **partes do corpo / called shots** (integrado à ação de mirar) para os alvos no projeto, mantendo a lógica desacoplada das cenas/UI do Phaser em módulos puros de TypeScript.

### 1. Inspeção inicial
- Inspecione como atributos (especialmente `FOR` / Força, variando de `1` a `5`), rolagem de dados (`d6`, onde `1–3` é falha e `4–6` é sucesso), margem de sucessos, dano, defesa, deslocamento/movimento e estados/condições (como atordoado) estão estruturados no projeto.
- Mostre brevemente quais arquivos você vai usar como base antes de implementar o sistema.

### 2. Regras base das partes do corpo
- **Partes do corpo suportadas:** `head` (Cabeça), `arm` (Braço — suporte para um ou mais braços, ex: esquerdo/direito ou lista), `leg` (Perna — suporte para duas pernas, ex: esquerda/direita) e `torso` (Torso).
- **HP máximo de cada membro:** `maxHp = FOR + 1` (com `FOR` entre `1` e `5`, resultando em `2` a `6` de vida por membro).
- **Resistência natural:** Todo membro reduz o dano recebido pela metade (`Math.floor(dano / 2)`), **mas sempre aplica pelo menos `1` de dano** quando houver dano a ser aplicado (nunca zera dano válido por causa da metade, a menos que o ataque tenha falhado/não tenha causado dano).
- **Dificuldade ao mirar (`called shot`):** Mirar especificamente na `head` aplica penalidade de **`-1d6`** na rolagem de ataque. (Deixe a estrutura pronta caso outras partes recebam modificadores de mira no futuro).

### 3. Limiares e efeitos de cada membro
Calcule os estados de cada membro com base no HP atual vs. `maxHp` (`metade = Math.floor(maxHp / 2)` ou `<= maxHp / 2` — deixe claro e consistente no código):

1. **Cabeça (`head`):**
   - **Ao cair para/abaixo da metade da vida:** aplica estado **Atordoado** (ao menos uma vez ao cruzar o limiar, ou conforme a regra de condições do jogo).
   - **Ao chegar a `0` de vida:** alvo é **derrotado**.
   - **Ao mirar nela:** ataque sofre **`-1d6`**.

2. **Braço (`arm`):**
   - **Ao cair para/abaixo da metade da vida:** aplica **`-1d6`** ao usar algo/realizar ações com aquele braço específico.
   - **Ao chegar a `0` de vida:** o membro fica **desativado** (não pode ser usado para ações/empunhadura daquele braço).

3. **Perna (`leg`):**
   - **Ao cair para/abaixo da metade da vida:** reduz o **deslocamento em `-1`**.
   - **Ao chegar a `0` de vida:** aplica **`-1` extra** no deslocamento daquela perna (totalizando `-2` por perna zerada, ou acumulação clara).
   - **Regra das duas pernas desabilitadas:** se **ambas as pernas** estiverem desabilitadas (`0` de HP), o **deslocamento cai para `1`** (sobrepondo reduções normais enquanto ambas estiverem zeradas).

4. **Torso (`torso`):**
   - **Ao cair para/abaixo da metade da vida:** aplica **`-1d6`** nas rolagens de **defesa**.
   - **Ao chegar a `0` de vida:** alvo é **derrotado**.

### 4. Integração com rolagem (`d6`) e dano por margem de sucessos
- Respeite a regra de dados do jogo: `1–3` = falha, `4–6` = sucesso, e dano derivado da margem de sucessos (`MoS`) conforme o sistema já existente no projeto.
- Ao aplicar dano em uma parte do corpo:
  1. Aplique a redução natural da parte (`Math.max(1, Math.floor(danoRecebido / 2))` quando o ataque acertar/causar dano).
  2. Subtraia do HP daquela parte (sem baixar de `0`).
  3. Reavalie/dispare os efeitos de limiar (metade e zerado) e retorne um resultado estruturado (dano bruto, dano após metade/mínimo 1, novo HP do membro, efeitos ativados/alterados e se o alvo foi derrotado).

### 5. Testes unitários
- Escreva testes cobrindo cálculo de `FOR + 1` (atributos 1 a 5), resistência natural com mínimo `1` de dano, penalidade de `-1d6` ao mirar na cabeça, efeitos de metade e `0` de HP de cada membro, e a regra de ambas as pernas zeradas reduzindo o deslocamento a `1`.