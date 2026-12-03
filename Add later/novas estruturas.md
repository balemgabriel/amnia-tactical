# Especificação: Estruturas Interativas de Cenário (Balcão, Baú, Barril, Caixote e Escadaria)

## Arquitetura Geral
- **Desacoplamento:** Toda a definição de propriedades físicas, durabilidade, capacidade de armazenamento, agarrão/arremesso e regras de travessia/escalada/elevação deve residir em módulos puros de TypeScript (ex: `src/systems/structures/`), reutilizando os sistemas já existentes no projeto para **janelas (pular/escalar)**, **materiais**, **inventário**, **vida/durabilidade**, **Resiliência** e **agarrão/arremesso (grapple/throw)**.
- **Inspeção Obrigatória:** Antes de implementar, inspecione como janelas, materiais, obstáculos do grid/mapa, inventário, elevação de tiles, a flag `resilience` e a mecânica de agarrar inimigos estão estruturados no projeto para manter 100% de compatibilidade.

---

## 1. Estrutura: Balcão (`Counter`)
- **Dimensão e Altura:** Possui exatamente **metade da altura de uma janela** (`height = windowHeight / 2`).
- **Materiais:** Pode ser instanciado com **qualquer material** suportado pelo sistema de materiais do jogo (ex: madeira, pedra, ferro, etc.), herdando as propriedades físicas/resistência daquele material.
- **Interação e Movimentação:**
  - Reutiliza a mesma mecânica de travessia das **janelas** (permite **pular** por cima e **escalar**).
  - **Diferencial de ocupação:** Diferente de uma janela comum que apenas permite passagem, o jogador/entidade **pode ficar em cima do balcão** (ocupar o tile/superfície elevada dele), ganhando eventuais benefícios ou regras de elevação já existentes no mapa.

---

## 2. Estrutura: Baú (`Chest`)
- **Interação e Movimentação:**
  - Segue a **mesma lógica física e de movimentação do balcão** (metade da altura de uma janela, pode ser pulado, escalado e ocupado por cima).
  - **Restrição de Material:** Diferente do balcão, o baú **não** aceita qualquer material — possui apenas duas variantes fixas: **Madeira** e **Ferro**.
- **Armazenamento (Inventário):**
  - Funciona como contêiner interativo onde o jogador pode guardar, retirar e transferir itens.
  - Possui limite rígido de slots (`capacity`) conforme o material.

### Variantes do Baú
1. **Baú de Madeira (`wood`):**
   - **Capacidade:** `6` espaços (slots).
   - **Durabilidade / Vida:** `6` de vida.
   - **Defesa:** Possui **`resilience`** (divide dano recebido pela metade, mínimo 1, seguindo a regra padrão do sistema).
2. **Baú de Ferro (`iron`):**
   - **Capacidade:** `8` espaços (slots).
   - **Durabilidade / Vida:** Alta durabilidade estrutural (configurável conforme padrão de metal do projeto, ex: `12` ou destrutível apenas com ferramentas/dano elevado) + **`8` de resiliência** (aplica redução de dano/armadura estrutural de valor `8` além da mecânica de resiliência).

---

## 3. Estrutura: Barril de Madeira (`WoodenBarrel`)
- **Material:** Fixo em **Madeira** (herdando propriedades padrão de madeira do projeto).
- **Armazenamento (Inventário):**
  - Funciona como contêiner interativo com limite rígido de **`4` espaços (slots)**.
- **Destruição e Saque:**
  - Ao ter sua vida zerada, é destruído e libera/dropa no chão os itens armazenados dentro dele.

---

## 4. Estrutura: Caixote de Madeira (`WoodenCrate`)
- **Material:** Fixo em **Madeira**.
- **Elevação e Ocupação:**
  - Permite que entidades **subam e fiquem em cima** dele (funcionando como superfície elevada ocupável, seguindo a mesma regra de elevação do balcão).
- **Agarrão, Reposicionamento e Arremesso (reuso da mecânica de agarrar inimigos):**
  - **Agarrar (`grapple`):** O jogador pode agarrar o caixote usando o mesmo fluxo/ação de agarrar um inimigo.
  - **Imunidade durante o agarrão:** Diferente de inimigos agarrados que podem sofrer dano/esmagamento no agarrão, o caixote **não recebe dano ao ser agarrado** nem enquanto está sendo carregado/reposicionado.
  - **Reposicionamento:** Enquanto agarrado, o jogador pode mover/reposicionar o caixote para outro tile válido livre no mapa.
  - **Arremesso (`throw`):** O jogador pode arremessar o caixote agarrado contra um alvo ou tile; **no impacto do arremesso, o caixote sofre dano** (podendo quebrar/ser destruído) e aplica o dano/efeito de impacto correspondente no alvo atingido.

---

## 5. Estrutura: Escadaria (`Staircase`)
- **Comportamento de Travessia e Elevação:**
  - Funciona como transição contínua de nível/altura no mapa: ao caminhar sobre a escadaria, a entidade **sobe (ou desce) naturalmente** para o nível elevado conectado sem precisar gastar ação extra de escalar ou pular.
  - Integra-se diretamente ao sistema de elevação e movimentação do grid/mapa, conectando o piso térreo às plataformas/superfícies elevadas adjacentes.

---

## 6. Regras Gerais de Destruição e Helpers Puros
- Ao ter a vida reduzida a `0`, qualquer estrutura destrutível é removida do tile, libera/dropa itens armazenados (baús e barris) e remove sua superfície elevada.
- Expor helpers puros para:
  - `canClimbOrVault(entity, structure)`
  - `standOnStructure(entity, structure)`
  - `transferItem(fromInventory, toContainer, itemId, quantity)`
  - `grappleStructure(entity, crate)` / `repositionStructure(entity, crate, targetTile)` / `throwStructure(entity, crate, target)`
  - `resolveElevationStep(entity, currentTile, nextTile)` (para subida natural pela escadaria)
  - `damageStructure(structure, rawDamage, damageType)`

---

## 7. Testes Unitários
- **Balcão e Baús:** Validar altura (`windowHeight / 2`), múltiplos materiais no balcão, capacidade de slots (`6` no baú de madeira, `8` no de ferro), `resilience` e drop de itens ao quebrar.
- **Barril de Madeira:** Validar limite de `4` espaços e drop de itens ao ser destruído.
- **Caixote de Madeira:** Validar subir/ficar em cima, agarrar sem causar dano no caixote, reposicionar no mapa, e arremessar aplicando dano no impacto tanto no alvo quanto no próprio caixote.
- **Escadaria:** Validar mudança automática/natural de elevação ao caminhar pelos tiles da escadaria sem exigir ação de escalada.