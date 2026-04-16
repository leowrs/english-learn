/**
 * JiBai — Rival academy ace portrait with 3 expressions.
 * Cold perfectionist, precise appearance.
 */

import type { PortraitProps } from './index';

export const jiBaiExpressions = ['default', 'cold', 'interested'] as const;

const HAIR_COLOR = '#e8e0d0';
const SKIN_COLOR = '#f0e0d0';
const SKIN_SHADOW = '#e0d0c0';
const UNIFORM_COLOR = '#2a2a3a';
const UNIFORM_ACCENT = '#4a4a5a';
const EYE_COLOR = '#4a6080';

function getMouth(expression: string) {
  switch (expression) {
    case 'cold':
      return <line x1="-3" y1="0" x2="3" y2="0" stroke="#a07060" strokeWidth="1.5" />;
    case 'interested':
      return <path d="M -3 0 Q 0 2 3 -1" fill="none" stroke="#a07060" strokeWidth="1.2" />;
    default:
      return <line x1="-4" y1="0" x2="4" y2="0" stroke="#a07060" strokeWidth="1.2" />;
  }
}

function getBrows(expression: string) {
  switch (expression) {
    case 'cold':
      return (
        <>
          <line x1="-8" y1="0" x2="-2" y2="-2" stroke={HAIR_COLOR} strokeWidth="1.5" />
          <line x1="2" y1="-2" x2="8" y2="0" stroke={HAIR_COLOR} strokeWidth="1.5" />
        </>
      );
    case 'interested':
      return (
        <>
          <path d="M -8 -1 Q -5 -4 -2 -2" fill="none" stroke={HAIR_COLOR} strokeWidth="1.3" />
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

function getEyeRy(expression: string) {
  switch (expression) {
    case 'cold': return 3;
    case 'interested': return 4.5;
    default: return 3.5;
  }
}

export function JiBai({ expression = 'default' }: PortraitProps) {
  const ry = getEyeRy(expression);

  return (
    <svg viewBox="0 0 200 400" className="w-full h-full" aria-label="Ji Bai portrait">
      {/* Body / rival academy uniform - darker, sharp */}
      <path d="M 55 235 L 42 400 L 158 400 L 145 235 Q 100 215 55 235" fill={UNIFORM_COLOR} />
      {/* High collar */}
      <rect x="80" y="222" width="40" height="20" fill={UNIFORM_ACCENT} rx="2" />
      {/* Double-breasted buttons */}
      {[260, 290, 320, 350].map((y) => (
        <g key={y}>
          <circle cx="90" cy={y} r="2.5" fill={UNIFORM_ACCENT} />
          <circle cx="110" cy={y} r="2.5" fill={UNIFORM_ACCENT} />
        </g>
      ))}

      {/* Neck */}
      <rect x="90" y="192" width="20" height="38" fill={SKIN_COLOR} rx="5" />

      {/* Face - sharp, angular */}
      <path d="M 58 138 Q 58 95 100 90 Q 142 95 142 138 L 138 168 Q 128 198 100 202 Q 72 198 62 168 Z" fill={SKIN_COLOR} />

      {/* Hair - pale, neat, side-parted */}
      <path d="M 58 132 Q 55 80 80 60 Q 100 50 120 55 Q 145 65 142 132" fill={HAIR_COLOR} />
      {/* Clean side part */}
      <path d="M 75 60 Q 80 55 100 52" fill="none" stroke="#d0c8b8" strokeWidth="1" />
      {/* Neat bangs swept to side */}
      <path d="M 60 120 Q 70 100 80 105 Q 95 108 110 100 Q 125 95 140 105" fill={HAIR_COLOR} />

      {/* Eyes */}
      <g transform="translate(80, 143)">
        {getBrows(expression)}
      </g>
      <g transform="translate(80, 150)">
        <ellipse rx="5.5" ry={ry} fill="white" />
        <ellipse rx="3" ry={ry - 1} fill={EYE_COLOR} />
        <ellipse cx="1" cy="-1" rx="1" ry="1" fill="white" />
      </g>
      <g transform="translate(120, 150)">
        <ellipse rx="5.5" ry={ry} fill="white" />
        <ellipse rx="3" ry={ry - 1} fill={EYE_COLOR} />
        <ellipse cx="1" cy="-1" rx="1" ry="1" fill="white" />
      </g>

      {/* Nose */}
      <path d="M 100 155 L 98 166 L 102 166" fill="none" stroke={SKIN_SHADOW} strokeWidth="0.8" />

      {/* Mouth */}
      <g transform="translate(100, 178)">
        {getMouth(expression)}
      </g>

      {/* Rival academy pin */}
      <path d="M 138 240 L 145 248 L 138 256 L 131 248 Z" fill="#4a6080" opacity="0.8" />
    </svg>
  );
}
