export function computeMarqueeOffset(
  scrollY: number,
  sectionTop: number,
  innerHeight: number
): number {
  return (scrollY - sectionTop + innerHeight) * 0.3;
}

export function computeMarqueeRowTransforms(offset: number): {
  row1X: number;
  row2X: number;
} {
  return {
    row1X: offset - 200,
    row2X: -(offset - 200),
  };
}

export interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function computeMagnetOffset(
  mouseX: number,
  mouseY: number,
  rect: RectBox,
  padding = 150,
  strength = 3
): { active: boolean; x: number; y: number } {
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const distX = Math.abs(centerX - mouseX);
  const distY = Math.abs(centerY - mouseY);

  if (distX < rect.width / 2 + padding && distY < rect.height / 2 + padding) {
    return {
      active: true,
      x: (mouseX - centerX) / strength,
      y: (mouseY - centerY) / strength,
    };
  }
  return { active: false, x: 0, y: 0 };
}

export function computeCardTargetScale(index: number, totalCards: number): number {
  return 1 - (totalCards - 1 - index) * 0.03;
}

export function computeCardTopOffset(index: number): number {
  return index * 28;
}

export function computeCharOpacityRange(
  charIndex: number,
  totalChars: number
): [number, number] {
  const safeTotal = Math.max(1, totalChars);
  const start = charIndex / safeTotal;
  const end = start + 1 / safeTotal;
  return [start, end];
}
