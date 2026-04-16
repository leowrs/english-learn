/**
 * SuWan — Cool senior portrait with 4 expressions.
 * Cold exterior, sharp analytical look, precise posture.
 */

import type { PortraitProps } from './index';

export const suWanExpressions = ['default', 'thinking', 'smirk', 'stern'] as const;

const HAIR_COLOR = '#0d0d1a';
const SKIN_COLOR = '#f5e0cc';
const SKIN_SHADOW = '#e5d0b8';
const UNIFORM_COLOR = '#1a1a2e';
const UNIFORM_ACCENT = '#2d1b4e';
const EYE_COLOR = '#1a3050';

function getEyeShape(expression: string) {
  switch (expression) {
    case 'thinking':
      return { ry: 3, lookDir: 2 };
    case 'smirk':
      return { ry: 3.5, lookDir: 0 };
    case 'stern':
      return { ry: 3, lookDir: 0 };
    default:
      return { ry: 4, lookDir: 0 };
  }
}

function getMouth(expression: string) {
  switch (expression) {
    case 'thinking':
      return <path d="M -3 0 Q 0 1 3 -1" fill="none" stroke="#b07060" strokeWidth="1.2" />;
    case 'smirk':
      return <path d="M -4 1 Q -1 -1 2 0 Q 4 1 5 -1" fill="none" stroke="#b07060" strokeWidth="1.3" />;
    case 'stern':
      return <line x1="-4" y1="0" x2="4" y2="0" stroke="#b07060" strokeWidth="1.5" />;
    default:
      return <line x1="-3" y1="0" x2="3" y2="0" stroke="#b07060" strokeWidth="1.2" />;
  }
}

function getBrows(expression: string) {
  switch (expression) {
    case 'stern':
      return (
        <>
          <line x1="-8" y1="0" x2="-2" y2="-3" stroke={HAIR_COLOR} strokeWidth="1.5" />
          <line x1="2" y1="-3" x2="8" y2="0" stroke={HAIR_COLOR} strokeWidth="1.5" />
        </>
      );
    case 'thinking':
      return (
        <>
          <path d="M -8 -1 Q -5 -3 -2 -2" fill="none" stroke={HAIR_COLOR} strokeWidth="1.3" />
          <line x1="2" y1="-2" x2="8" y2="-1" stroke={HAIR_COLOR} strokeWidth="1.3" />
        </>
      );
    default:
      return (
        <>
          <line x1="-7" y1="-1" x2="-2" y2="-2" stroke={HAIR_COLOR} strokeWidth="1.2" />
          <line x1="2" y1="-2" x2="7" y2="-1" stroke={HAIR_COLOR} strokeWidth="1.2" />
        </>
      );
  }
}

export function SuWan({ expression = 'default' }: PortraitProps) {
  const eyes = getEyeShape(expression);

  return (
    <svg viewBox="0 0 200 400" className="w-full h-full" aria-label="Su Wan portrait">
      {/* Body / senior uniform */}
      <path d="M 58 238 L 48 400 L 152 400 L 142 238 Q 100 220 58 238" fill={UNIFORM_COLOR} />
      {/* Collar - high, precise */}
      <rect x="82" y="225" width="36" height="18" fill={UNIFORM_ACCENT} rx="2" />
      {/* Accent stripe on uniform */}
      <line x1="100" y1="255" x2="100" y2="400" stroke={UNIFORM_ACCENT} strokeWidth="1" opacity="0.5" />

      {/* Neck */}
      <rect x="90" y="193" width="20" height="40" fill={SKIN_COLOR} rx="5" />

      {/* Face - more angular, sharp chin */}
      <path d="M 56 140 Q 56 100 100 95 Q 144 100 144 140 L 140 170 Q 130 200 100 205 Q 70 200 60 170 Z" fill={SKIN_COLOR} />

      {/* Hair - sleek, straight, shoulder-length */}
      <path d="M 56 135 Q 52 85 75 65 Q 100 50 125 65 Q 148 85 144 135" fill={HAIR_COLOR} />
      {/* Straight bangs */}
      <rect x="62" y="105" width="76" height="25" fill={HAIR_COLOR} rx="2" />
      {/* Side hair */}
      <path d="M 56 135 Q 48 180 52 250" fill={HAIR_COLOR} />
      <path d="M 144 135 Q 152 180 148 250" fill={HAIR_COLOR} />

      {/* Eyes - sharper, narrower */}
      <g transform="translate(80, 145)">
        {getBrows(expression)}
      </g>
      <g transform="translate(80, 153)">
        <ellipse rx="6" ry={eyes.ry} fill="white" />
        <ellipse cx={eyes.lookDir} ry={eyes.ry - 1} rx="3.5" fill={EYE_COLOR} />
        <ellipse cx={eyes.lookDir + 1} cy="-1" rx="1" ry="1" fill="white" />
      </g>
      <g transform="translate(120, 153)">
        <ellipse rx="6" ry={eyes.ry} fill="white" />
        <ellipse cx={eyes.lookDir} ry={eyes.ry - 1} rx="3.5" fill={EYE_COLOR} />
        <ellipse cx={eyes.lookDir + 1} cy="-1" rx="1" ry="1" fill="white" />
      </g>

      {/* Glasses (thin rimless) */}
      <ellipse cx="80" cy="153" rx="10" ry="7" fill="none" stroke="#6a6a8a" strokeWidth="0.8" opacity="0.6" />
      <ellipse cx="120" cy="153" rx="10" ry="7" fill="none" stroke="#6a6a8a" strokeWidth="0.8" opacity="0.6" />
      <line x1="90" y1="153" x2="110" y2="153" stroke="#6a6a8a" strokeWidth="0.5" opacity="0.6" />

      {/* Nose - delicate */}
      <path d="M 100 158 L 98 168 L 102 168" fill="none" stroke={SKIN_SHADOW} strokeWidth="0.8" />

      {/* Mouth */}
      <g transform="translate(100, 180)">
        {getMouth(expression)}
      </g>

      {/* Senior badge */}
      <circle cx="142" cy="248" r="5" fill={UNIFORM_ACCENT} stroke="#e2b340" strokeWidth="1" />
    </svg>
  );
}
