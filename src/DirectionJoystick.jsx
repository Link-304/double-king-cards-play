import React, { useEffect, useRef, useState } from 'react';
import { joystickVector } from './joystick.js';

const neutral = { x: 0, y: 0, offsetX: 0, offsetY: 0 };
export function DirectionJoystick({ disabled, onChange }) {
  const pointer = useRef(null);
  const [vector, setVector] = useState(neutral);
  useEffect(() => {
    function reset() {
      pointer.current = null;
      setVector(neutral);
      onChange(0, 0);
    }
    if (disabled) reset();
    window.addEventListener('blur', reset);
    return () => window.removeEventListener('blur', reset);
  }, [disabled, onChange]);
  function move(e) {
    if (disabled || pointer.current !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect();
    const next = joystickVector(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r.width * 0.32);
    setVector(next);
    onChange(next.x, next.y);
  }
  function release(e) {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    setVector(neutral);
    onChange(0, 0);
  }
  return <div className={`direction-joystick ${disabled ? 'disabled' : ''}`} role="group" aria-label="移动方向轮盘" title="拖动移动" aria-disabled={disabled}>
    <div className="joystick-pad" onPointerDown={e => {
      if (disabled || pointer.current !== null || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      pointer.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      move(e);
    }} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      <span className="joystick-arrows" aria-hidden="true"><i>▲</i><i>▶</i><i>▼</i><i>◀</i></span>
      <span className="joystick-knob" style={{ transform: `translate(calc(-50% + ${vector.offsetX}px), calc(-50% + ${vector.offsetY}px))` }}/>
    </div>
  </div>;
}
