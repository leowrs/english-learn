/**
 * PeiZheng — Mysterious auditor portrait with 2 expressions.
 * Enigmatic figure, watches everything, reveals nothing.
 */

import type { PortraitProps } from './index';

export const peiZhengExpressions = ['default', 'enigmatic'] as const;

const HAIR_COLOR = '#2a2a3a';
const SKIN_COLOR = '#e8d0b8';
const SKIN_SHADOW = '#d8c0a8';
const COAT_COLOR = '#1a1a2e';
const COAT_ACCENT = '#2d2d4e';
const EYE_COLOR = '#3a3a3a';

function getMouth(expression: string) {
  switch (expression) {
    case 'enigmatic':
      return <path d="M -3 0 Q 0 2 3 0" fill="none" stroke="#a08070" strokeWidth="1" />;
    default:
      return <line x1="-3" y1="0" x2="3" y2="0" stroke="#a08070" strokeWidth="1.2" />;
  }
}

function getEyeRy(expression: string) {
  return expression === 'enigmatic' ? 3 : 3.5;
}

export function PeiZheng({ expression = 'default' }: PortraitProps) {
  const ry = getEyeRy(expression);
  const isEnigmatic = expression === 'enigmatic';

  return (
    <svg viewBox="0 0 200 400" className="w-full h-full" aria-label="Pei Zheng portrait">
      {/* Body / long dark coat */}
      <path d="M 52 232 L 38 400 L 162 400 L 148 232 Q 100 212 52 232" fill={COAT_COLOR} />
      {/* Coat collar - turned up */}
      <path d="M 70 232 L 80 218 L 100 228 L 120 218 L 130 232" fill={COAT_ACCENT} />
      {/* Coat line */}
      <line x1="100" y1="228" x2="100" y2="400" stroke={COAT_ACCENT} strokeWidth="1" />

      {/* Neck - partially hidden by collar */}
      <rect x="90" y="200" width="20" height="30" fill={SKIN_COLOR} rx="5" />

      {/* Face - mature, composed */}
      <ellipse cx="100" cy="148" rx="42" ry="52" fill={SKIN_COLOR} />

      {/* Hair - dark, neatly groomed, slightly longer */}
      <path d="M 58 135 Q 55 82 78 62 Q 100 48 122 62 Q 145 82 142 135" fill={HAIR_COLOR} />
      <path d="M 58 135 Q 52 170 55 200" fill={HAIR_COLOR} />
      <path d="M 142 135 Q 148 170 145 200" fill={HAIR_COLOR} />
      {/* Neat fringe */}
      <path d="M 62 118 Q 80 105 100 108 Q 120 105 138 118" fill={HAIR_COLOR} />

      {/* Eyes - narrow, observant */}
      <g transform="translate(80, 145)">
        <line x1="-7" y1="-1" x2="-2" y2="-2" stroke={HAIR_COLOR} strokeWidth="1.2" />
        <line x1="2" y1="-2" x2="7" y2="-1" stroke={HAIR_COLOR} strokeWidth="1.2" />
      </g>
      <g transform="translate(80, 152)">
        <ellipse rx="5.5" ry={ry} fill="white" />
        <ellipse rx="3" ry={ry - 0.8} fill={EYE_COLOR} />
        {isEnigmatic && (
          <ellipse cx="0" cy="0" rx="5.5" ry={ry} fill="rgba(0,0,0,0.15)" />
        )}
        <ellipse cx="0.5" cy="-0.5" rx="1" ry="1" fill="white" />
      </g>
      <g transform="translate(120, 152)">
        <ellipse rx="5.5" ry={ry} fill="white" />
        <ellipse rx="3" ry={ry - 0.8} fill={EYE_COLOR} />
        {isEnigmatic && (
          <ellipse cx="0" cy="0" rx="5.5" ry={ry} fill="rgba(0,0,0,0.15)" />
        )}
        <ellipse cx="0.5" cy="-0.5" rx="1" ry="1" fill="white" />
      </g>

      {/* Nose */}
      <path d="M 100 157 L 98 167 L 102 167" fill="none" stroke={SKIN_SHADOW} strokeWidth="0.8" />

      {/* Mouth */}
      <g transform="translate(100, 178)">
        {getMouth(expression)}
      </g>

      {/* Subtle shadow beneath - mysterious aura */}
      {isEnigmatic && (
        <ellipse cx="100" cy="395" rx="60" ry="10" fill="#0d0d1a" opacity="0.3" />
      )}
    </svg>
  );
}
