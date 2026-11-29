## Implementar sistema de verticalidade no Amnia

**Contexto:** jogo 2D Phaser + TypeScript. Personagens e inimigos precisam interagir com 
obstáculos verticais (caixas, plataformas, paredes). Usar o sistema de dados do Amnia 
(pilha de d6, MoS) para testes quando necessário.

### Conceitos
- **Altura (Z):** cada entidade e obstáculo tem `height` (em pixels ou tiles).
  - Chão = 0. Caixa pequena = 1. Plataforma alta = 2. Parede = 3+.
- **Alcance vertical do jogador:** padrão = 1 (pula 1 unidade de altura sem teste).
- **Diferença de altura (Δh):** `hAlvo − hAtual`. Determina ação necessária.

### Ações disponíveis
1. **Subir (Δh = 1):** automático, gasta 1 PA de movimento. Sem rolagem.
2. **Pular (Δh = 2):** gasta 1 PA. Teste de `FOR + Atletismo` vs DC 2.
   - Sucesso: chega ao topo.
   - MoS 3+: pulo heroico, pode atacar no ar (bônus +1d6).
   - Falha: fica na metade (preso no obstáculo) ou cai (1 de dano).
3. **Escalar (Δh ≥ 2, superfície escalável):** gasta 1 PA por unidade de altura.
   - Teste de `FOR + Atletismo` vs DC 2 + (Δh − 1).
   - Cada sucesso acima do DC = sobe 1 unidade extra sem custo adicional de PA.
   - Falha: cai (dano = Δh).
   - Superfícies não-escaláveis (vidro, metal liso) exigem equipamento (ganchos, corda).

### Implementação Phaser
- Criar classe `Obstacle extends Phaser.GameObjects.Container` com:
  - `height: number`
  - `climbable: boolean`
  - `bounds: Phaser.Geom.Rectangle` (hitbox do topo)
- Player ganha método `getHeight(): number` e `canReach(target: Obstacle): boolean`.
- Ao colidir com obstáculo:
  - Se Δh ≤ 1 → snap automático pro topo (tween Y de 150ms).
  - Se Δh = 2 e jogador pressionar "pular" → abrir modal de teste de dados.
  - Se Δh > 2 e `climbable` → entrar em `ClimbingState` (movimento vertical livre, 
    gravidade desligada, consumir PA por tile subido).
- Renderizar sombra projetada no chão para feedback visual de altura.
- Inimigos com IA: só pulam se Δh ≤ 1. Escalam só se forem do tier ELITE+ ou tiverem flag `canClimb`.

### Sugestão de estrutura TS
```ts
interface VerticalAction {
  type: 'step_up' | 'jump' | 'climb';
  deltaHeight: number;
  paCost: number;
  dc?: number;
  requiresSkill?: 'athletics' | 'acrobatics';
}

function resolveVerticalAction(
  actor: Entity, 
  obstacle: Obstacle
): VerticalAction | null