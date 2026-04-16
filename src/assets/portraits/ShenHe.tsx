/**
 * ShenHe — Instructor portrait with 4 expressions.
 * Warm, youthful female instructor with kind eyes.
 */

import type { PortraitProps } from './index';

export const shenHeExpressions = ['default', 'smile', 'serious', 'surprised'] as const;

const HAIR_COLOR = '#2a1a3a';
const SKIN_COLOR = '#f0d5b8';
const SKIN_SHADOW = '#e0c0a0';
const COAT_COLOR = '#e2b340';
const COAT_DARK = '#c49a30';
const EYE_COLOR = '#4a2c6e';

function getEyeShape(expression: string) {
  switch (expression) {
    case 'smile':
      return { d: 'M -6 0 Q 0 4 6 0', filled: false };
    case 'surprised':
      return { ry: 5, filled: true };
    case 'serious':
      return { ry: 3.5, filled: true };
    default:
      return { ry: 4, filled: true };
  }
}

function getMouth(expression: string) {
  switch (expression) {
    case 'smile':
      return <path d="M -5 0 Q 0 6 5 0" fill="none" stroke="#c07060" strokeWidth="1.5" />;
    case 'surprised':
      return <ellipse cx="0" cy="2" rx="3" ry="4" fill="#c07060" />;
    case 'serious':
      return <line x1="-4" y1="0" x2="4" y2="0" stroke="#c07060" strokeWidth="1.5" />;
    default:
      return <path d="M -4 0 Q 0 3 4 0" fill="none" stroke="#c07060" strokeWidth="1.5" />;
  }
}

function getBrows(expression: string) {
  switch (expression) {
    case 'serious':
      return (
        <>
          <line x1="-8" y1="-2" x2="-2" y2="-3" stroke={HAIR_COLOR} strokeWidth="1.5" />
          <line x1="2" y1="-3" x2="8" y2="-2" stroke={HAIR_COLOR} strokeWidth="1.5" />
        </>
      );
    case 'surprised':
      return (
        <>
          <path d="M -8 -3 Q -5 -6 -2 -4" fill="none" stroke={HAIR_COLOR} strokeWidth="1.5" />
          <path d="M 2 -4 Q 5 -6 8 -3" fill="none" stroke={HAIR_COLOR} strokeWidth="1.5" />
        </>
      );
    default:
      return (
        <>
          <line x1="-8" y1="-1" x2="-2" y2="-2" stroke={HAIR_COLOR} strokeWidth="1.2" />
          <line x1="2" y1="-2" x2="8" y2="-1" stroke={HAIR_COLOR} strokeWidth="1.2" />
        </>
      );
  }
}

export function ShenHe({ expression = 'default' }: PortraitProps) {
  const eyes = getEyeShape(expression);

  return (
    <svg viewBox="0 0 200 400" className="w-full h-full" aria-label="Shen He portrait">
      {/* Body / instructor coat */}
      <path d="M 60 240 L 50 400 L 150 400 L 140 240 Q 100 220 60 240" fill={COAT_COLOR} />
      <path d="M 75 240 L 100 260 L 125 240" fill="none" stroke={COAT_DARK} strokeWidth="2" />
      <line x1="100" y1="260" x2="100" y2="400" stroke={COAT_DARK} strokeWidth="1" />

      {/* Neck */}
      <rect x="90" y="195" width="20" height="50" fill={SKIN_COLOR} rx="5" />

      {/* Face */}
      <ellipse cx="100" cy="150" rx="45" ry="55" fill={SKIN_COLOR} />
      <ellipse cx="100" cy="155" rx="43" ry="50" fill={SKIN_SHADOW} opacity="0.3" />

      {/* Hair - long, dark */}
      <path d="M 55 130 Q 50 80 70 60 Q 100 40 130 60 Q 150 80 145 130" fill={HAIR_COLOR} />
      <path d="M 55 130 Q 45 180 50 240" fill={HAIR_COLOR} />
      <path d="M 145 130 Q 155 180 150 240" fill={HAIR_COLOR} />
      {/* Bangs */}
      <path d="M 65 120 Q 75 95 90 105" fill={HAIR_COLOR} />
      <path d="M 135 120 Q 125 95 110 105" fill={HAIR_COLOR} />

      {/* Eyes */}
      <g transform="translate(80, 148)">
        {getBrows(expression)}
      </g>
      <g transform="translate(80, 155)">
        {eyes.filled !== false ? (
          <>
            <ellipse rx="6" ry={eyes.ry ?? 4} fill="white" />
            <ellipse rx="4" ry={(eyes.ry ?? 4) - 1} fill={EYE_COLOR} />
            <ellipse cx="1" cy="-1" rx="1.5" ry="1.5" fill="white" />
          </>
        ) : (
          <path d={eyes.d} fill="none" stroke={EYE_COLOR} strokeWidth="2" strokeLinecap="round" />
        )}
      </g>
      <g transform="translate(120, 155)">
        {eyes.filled !== false ? (
          <>
            <ellipse rx="6" ry={eyes.ry ?? 4} fill="white" />
            <ellipse rx="4" ry={(eyes.ry ?? 4) - 1} fill={EYE_COLOR} />
            <ellipse cx="1" cy="-1" rx="1.5" ry="1.5" fill="white" />
          </>
        ) : (
          <path d={eyes.d} fill="none" stroke={EYE_COLOR} strokeWidth="2" strokeLinecap="round" />
        )}
      </g>

      {/* Nose */}
      <path d="M 100 160 L 97 172 L 103 172" fill="none" stroke={SKIN_SHADOW} strokeWidth="1" />

      {/* Mouth */}
      <g transform="translate(100, 182)">
        {getMouth(expression)}
      </g>

      {/* Instructor badge */}
      <rect x="80" y="250" width="16" height="12" fill="#e2b340" rx="2" opacity="0.8" />
    </svg>
  );
}
