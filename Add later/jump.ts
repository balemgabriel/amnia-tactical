function calculateParabolicArc(
  start: Vector2,
  end: Vector2,
  capacity: number,
  cost: number
): Vector2[] {
  const points: Vector2[] = [];
  const steps = 20;
  
  // Altura do pico = capacidade excedente (quanto "sobra" de energia)
  // Quanto maior o excedente, mais alto o arco
  const excess = capacity - cost;
  const peakHeight = 0.5 + (excess * 0.3); // altura base + bônus
  
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = start.x + (end.x - start.x) * t;
    
    // Parábola: sobe e desce suavemente
    const y = start.y + (end.y - start.y) * t 
              - peakHeight * Math.sin(Math.PI * t);
    
    points.push({ x, y });
  }
  
  return points;
}