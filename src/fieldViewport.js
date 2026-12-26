import { FIELD_WIDTH, FIELD_HEIGHT } from './battleField.js';

// The rendered play surface has the same aspect ratio as the logical field.
export function clientToField(rect, clientX, clientY) {
  if (!rect.width || !rect.height) return null;
  const x = (clientX - rect.left) / rect.width * FIELD_WIDTH;
  const y = (clientY - rect.top) / rect.height * FIELD_HEIGHT;
  if (x < 0 || x > FIELD_WIDTH || y < 0 || y > FIELD_HEIGHT) return null;
  return { x, y };
}
