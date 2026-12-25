import React from 'react';
import { artUrl } from './art.jsx';

// The same small engraved sprites are used at every UI size.
function pixelIcon(name) {
  return function PixelIcon({ size = 24, className = '', ...props }) {
    return <svg {...props} width={size} height={size} viewBox="0 0 64 64"
      className={`pixel-icon ${className}`} aria-hidden="true" focusable="false">
      <image href={artUrl('icon-' + name)} width="64" height="64"/>
    </svg>;
  };
}
export const ArrowRight = pixelIcon('arrowRight');
export const BookOpen = pixelIcon('bookOpen');
export const ChevronRight = pixelIcon('chevronRight');
export const CircleHelp = pixelIcon('circleHelp');
export const Clipboard = pixelIcon('clipboard');
export const Copy = pixelIcon('copy');
export const Crown = pixelIcon('crown');
export const Layers3 = pixelIcon('layers3');
export const LockKeyhole = pixelIcon('lockKeyhole');
export const PackageOpen = pixelIcon('cards');
export const Search = pixelIcon('search');
export const Settings2 = pixelIcon('more');
export const SlidersHorizontal = pixelIcon('more');
export const Target = pixelIcon('target');
export const Users = pixelIcon('users');
export const X = pixelIcon('x');
export const Archive = pixelIcon('archive');
export const Shield = pixelIcon('shield');
export const Sparkles = pixelIcon('sparkles');
export const Swords = pixelIcon('swords');
export const Timer = pixelIcon('timer');
export const Check = pixelIcon('check');
export const Minus = pixelIcon('minus');
export const Plus = pixelIcon('plus');
export const Save = pixelIcon('save');
export const Flag = pixelIcon('flag');
export const Pause = pixelIcon('pause');
export const Play = pixelIcon('play');
export const RotateCcw = pixelIcon('rotateCcw');
export const Zap = pixelIcon('zap');
