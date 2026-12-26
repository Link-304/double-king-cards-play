// Return a direction and a bounded knob offset in screen pixels.
export function joystickVector(dx, dy, radius) {
  if (!(radius > 0)) return { x: 0, y: 0, offsetX: 0, offsetY: 0 };
  const length = Math.hypot(dx, dy);
  if (length < radius * 0.15) return { x: 0, y: 0, offsetX: 0, offsetY: 0 };
  const scale = Math.min(1, radius / length);
  return { x: dx / length, y: dy / length, offsetX: dx * scale, offsetY: dy * scale };
}
