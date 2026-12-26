// Screen coordinates run clockwise from right.
export function facingFromDelta(dx, dy, previous = 0) {
  if (Math.hypot(dx, dy) < 0.01) return previous;
  return (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8;
}
export function knightView(facing) {
  if (facing === 2 || facing === 1 || facing === 3) return { name: 'knight-blue-front', flip: facing === 3 };
  if (facing === 6 || facing === 5 || facing === 7) return { name: 'knight-blue-back', flip: facing === 5 };
  return { name: 'knight-blue', flip: facing === 4 };
}
