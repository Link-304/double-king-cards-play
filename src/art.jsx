import React from 'react';

export const artUrl = name => `${import.meta.env.BASE_URL}art/${name}.png`;

function Sprite({ name, className = '' }) {
  return <img className={`pixel-sprite ${className}`} src={artUrl(name)} alt="" aria-hidden="true" draggable="false"/>;
}

export function Crest({ size = 42 }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="pixel-icon">
    <image href={artUrl('crest')} width="64" height="64"/>
  </svg>;
}
export function ArenaArt() {
  return <Sprite name="arena-lobby" className="arena-art"/>;
}
export function HeroSprite() {
  return <Sprite name="knight-blue" className="hero-sprite"/>;
}
export function DragonSprite() {
  return <Sprite name="dragon-blue" className="dragon-sprite"/>;
}
export function DummyArt() {
  return <Sprite name="training-dummy" className="dummy-art"/>;
}
export function MenuEmblem({ name, size = 66 }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="pixel-icon">
    <image href={artUrl('icon-' + name)} width="64" height="64"/>
  </svg>;
}
export function CardArt({ card }) {
  return <img className="card-art pixel-sprite" src={artUrl('card-' + card.id)} alt="" aria-hidden="true" draggable="false"/>;
}
