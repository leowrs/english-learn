/**
 * LuYan — Energetic student portrait with 5 expressions.
 * Broad-shouldered boy with ink-stained fingers, messy uniform.
 */

import type { PortraitProps } from './index';

export const luYanExpressions = ['default', 'excited', 'worried', 'angry', 'grin'] as const;

const HAIR_COLOR = '#1a1a2e';
const SKIN_COLOR = '#e8c8a0';
const SKIN_SHADOW = '#d4b490';
const UNIFORM_COLOR = '#16213e';
const UNIFORM_LIGHT = '#1e2a4a';
const EYE_COLOR = '#2d4a2d';

function getEyeShape(expression: string) {
  switch (expression) {
    case 'excited':
      return { ry: 5.5, pupilScale: 1.2 };
    case 'worried':
      return { ry: 3.5, pupilScale: 0.9 };
    case 'angry':
      return { ry: 3, pupilScale: 1 };
    case 'grin':
      return { d: 'M -6 0 Q 0 3 6 0', closed: true };
    default:
      return { ry: 4, pupilScale: 1 };
  }
}

function getMouth(expression: string) {
  switch (expression) {
    case 'excited':
      return <path d="M -6 0 Q 0 8 6 0 Z" fill="#c07060" />;
    case 'worried':
      return <path d="M -5 3 Q 0 -1 5 3" fill="none" stroke="#c07060" strokeWidth="1.5" />;
    case 'angry':
      return (
        <>
          <path d="M -5 0 L 5 0" stroke="#c07060" strokeWidth="2" />
          <path d="M -4 2 L 4 2" stroke="#c07060" strokeWidth="1" opacity="0.5" />
        </>
      );
    case 'grin':
      return <path d="M -7 0 Q 0 8 7 0" fill="none" stroke="#c07060" strokeWidth="2" />;
    default:
      return <path d="M -4 0 Q 0 3 4 0" fill="none" stroke="#c07060" strokeWidth="1.5" />;
  }
}

function getBrows(expression: string) {
  switch (expression) {
    case 'excited':
      return (
        <>
          <path d="M -8 -4 Q -5 -7 -2 -5" fill="none" stroke={HAIR_COLOR} strokeWidth="2" />
          <path d="M 2 -5 Q 5 -7 8 -4" fill="none" stroke={HAIR_COLOR} strokeWidth="2" />
        </>
      );
    case 'angry':
      return (
        <>
          <line x1="-8" y1="-1" x2="-2" y2="-4" stroke={HAIR_COLOR} strokeWidth="2.5" />
          <line x1="2" y1="-4" x2="8" y2="-1" stroke={HAIR_COLOR} strokeWidth="2.5" />
        </>
      );
    case 'worried':
      return (
        <>
          <path d="M -8 -3 Q -5 -1 -2 -3" fill="none" stroke={HAIR_COLOR} strokeWidth="1.5" />
          <path d="M 2 -3 Q 5 -1 8 -3" fill="none" stroke={HAIR_COLOR} strokeWidth="1.5" />
        </>
      );
    default:
      return (
        <>
          <line x1="-8" y1="-2" x2="-2" y2="-3" stroke={HAIR_COLOR} strokeWidth="1.5" />
          <line x1="2" y1="-3" x2="8" y2="-2" stroke={HAIR_COLOR} strokeWidth="1.5" />
        </>
      );
  }
}

export function LuYan({ expression = 'default' }: PortraitProps) {
  const eyes = getEyeShape(expression);

  return (
    <svg viewBox="0 0 200 400" className="w-full h-full" aria-label="Lu Yan portrait">
      {/* Body / student uniform - broader shoulders */}
      <path d="M 50 235 L 35 400 L 165 400 L 150 235 Q 100 215 50 235" fill={UNIFORM_COLOR} />
      {/* Collar */}
      <path d="M 75 235 L 100 255 L 125 235" fill="none" stroke={UNIFORM_LIGHT} strokeWidth="2" />
      {/* Tie, slightly askew */}
      <path d="M 98 255 L 95 300 L 100 310 L 105 300 L 102 255" fill="#4a2c6e" />

      {/* Neck */}
      <rect x="88" y="195" width="24" height="45" fill={SKIN_COLOR} rx="6" />

      {/* Face - slightly squarer jaw */}
      <ellipse cx="100" cy="148" rx="44" ry="53" fill={SKIN_COLOR} />

      {/* Hair - spiky, messy */}
      <path d="M 56 135 Q 55 85 75 65 Q 100 45 125 65 Q 145 85 144 135" fill={HAIR_COLOR} />
      {/* Spiky fringe */}
      <path d="M 62 120 L 70 85 L 80 115" fill={HAIR_COLOR} />
      <path d="M 78 110 L 90 75 L 98 108" fill={HAIR_COLOR} />
      <path d="M 96 108 L 108 72 L 118 108" fill={HAIR_COLOR} />
      <path d="M 115 112 L 128 80 L 138 120" fill={HAIR_COLOR} />

      {/* Eyes */}
      <g transform="translate(80, 145)">
        {getBrows(expression)}
      </g>
      <g transform="translate(78, 153)">
        {'closed' in eyes ? (
          <path d={eyes.d!} fill="none" stroke={EYE_COLOR} strokeWidth="2" strokeLinecap="round" />
        ) : (
          <>
            <ellipse rx="6" ry={eyes.ry!} fill="white" />
            <ellipse rx={4 * (eyes.pupilScale ?? 1)} ry={(eyes.ry! - 1) * (eyes.pupilScale ?? 1)} fill={EYE_COLOR} />
            <ellipse cx="1.5" cy="-1" rx="1.5" ry="1.5" fill="white" />
          </>
        )}
      </g>
      <g transform="translate(122, 153)">
        {'closed' in eyes ? (
          <path d={eyes.d!} fill="none" stroke={EYE_COLOR} strokeWidth="2" strokeLinecap="round" />
        ) : (
          <>
            <ellipse rx="6" ry={eyes.ry!} fill="white" />
            <ellipse rx={4 * (eyes.pupilScale ?? 1)} ry={(eyes.ry! - 1) * (eyes.pupilScale ?? 1)} fill={EYE_COLOR} />
            <ellipse cx="1.5" cy="-1" rx="1.5" ry="1.5" fill="white" />
          </>
        )}
      </g>

      {/* Nose */}
      <path d="M 100 158 L 96 170 L 104 170" fill="none" stroke={SKIN_SHADOW} strokeWidth="1.2" />

      {/* Mouth */}
      <g transform="translate(100, 182)">
        {getMouth(expression)}
      </g>

      {/* Ink stains on fingers (visible on right hand area) */}
      <circle cx="148" cy="350" r="2" fill="#1a1a2e" opacity="0.6" />
      <circle cx="152" cy="355" r="1.5" fill="#1a1a2e" opacity="0.5" />
    </svg>
  );
}
