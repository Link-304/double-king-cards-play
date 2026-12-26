// Screen coordinates run clockwise from right.
export function facingFromDelta(dx, dy, previous = 0) {
  if (Math.hypot(dx, dy) < 0.01) return previous;
  return (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8;
}
export function heroView(facing) {
  const flip = facing >= 3 && facing <= 5;
  const angle = flip ? (12 - facing) % 8 : facing;
  return { flip, profile: angle === 0, rear: angle >= 6, diagonal: angle === 1 || angle === 7 };
}
