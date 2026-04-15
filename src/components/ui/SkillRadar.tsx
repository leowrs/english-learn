/**
 * SkillRadar -- hexagonal radar chart for the six skill dimensions.
 * Pure SVG, no chart library. Academy-themed styling.
 */

import type { SkillProfile, SkillDimension } from '../../types/game';

/** Ordered dimension config for hex vertices (clockwise from top). */
const DIMENSIONS: readonly { key: SkillDimension; label: string }[] = [
  { key: 'hearing', label: 'Hearing' },
  { key: 'reading', label: 'Reading' },
  { key: 'grammar', label: 'Grammar' },
  { key: 'lexicon', label: 'Lexicon' },
  { key: 'expression', label: 'Expression' },
  { key: 'synthesis', label: 'Synthesis' },
] as const;

const GRID_RINGS = 5;
const CX = 150;
const CY = 150;
const MAX_RADIUS = 100;
const LABEL_RADIUS = MAX_RADIUS + 24;

interface SkillRadarProps {
  readonly skills: SkillProfile;
  /** Maximum level shown on the chart (default 10). */
  readonly maxLevel?: number;
  /** SVG width/height in px (default 300). */
  readonly size?: number;
  readonly className?: string;
}

/** Compute (x, y) for a hex vertex at the given index and radius. */
function vertex(index: number, radius: number): { x: number; y: number } {
  const angle = (Math.PI * 2 * index) / 6 - Math.PI / 2;
  return {
    x: CX + radius * Math.cos(angle),
    y: CY + radius * Math.sin(angle),
  };
}

/** Build an SVG polygon points string for a hexagon at a given radius. */
function hexPoints(radius: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const v = vertex(i, radius);
    return `${v.x},${v.y}`;
  }).join(' ');
}

/** Build polygon points for the skill data shape. */
function dataPoints(skills: SkillProfile, maxLevel: number): string {
  return DIMENSIONS.map((dim, i) => {
    const skill = skills[dim.key];
    const ratio = Math.min(skill.level, maxLevel) / maxLevel;
    const v = vertex(i, MAX_RADIUS * ratio);
    return `${v.x},${v.y}`;
  }).join(' ');
}

/** Compute text-anchor based on vertex position relative to center. */
function textAnchor(index: number): 'start' | 'middle' | 'end' {
  const v = vertex(index, LABEL_RADIUS);
  if (Math.abs(v.x - CX) < 2) return 'middle';
  return v.x > CX ? 'start' : 'end';
}

/** Compute dominant-baseline for vertical alignment. */
function dominantBaseline(index: number): 'auto' | 'hanging' | 'central' {
  const v = vertex(index, LABEL_RADIUS);
  if (v.y < CY - 10) return 'auto';
  if (v.y > CY + 10) return 'hanging';
  return 'central';
}

export function SkillRadar({
  skills,
  maxLevel = 10,
  size = 300,
  className,
}: SkillRadarProps) {
  return (
    <svg
      viewBox="0 0 300 300"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Skill radar chart showing six learning dimensions"
    >
      <defs>
        {/* Gradient for the data polygon fill */}
        <radialGradient id="radar-fill-gradient" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e2b340" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#53a8b6" stopOpacity="0.18" />
        </radialGradient>

        {/* Glow filter for the data polygon */}
        <filter id="radar-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Grid rings -- concentric hexagons */}
      {Array.from({ length: GRID_RINGS }, (_, i) => {
        const ringRadius = (MAX_RADIUS / GRID_RINGS) * (i + 1);
        return (
          <polygon
            key={`ring-${i}`}
            points={hexPoints(ringRadius)}
            fill="none"
            stroke="#0f3460"
            strokeWidth={i === GRID_RINGS - 1 ? 1.5 : 0.7}
            opacity={0.6}
          />
        );
      })}

      {/* Axis lines from center to each vertex */}
      {DIMENSIONS.map((_, i) => {
        const v = vertex(i, MAX_RADIUS);
        return (
          <line
            key={`axis-${i}`}
            x1={CX}
            y1={CY}
            x2={v.x}
            y2={v.y}
            stroke="#0f3460"
            strokeWidth={0.7}
            opacity={0.5}
          />
        );
      })}

      {/* Data polygon */}
      <polygon
        points={dataPoints(skills, maxLevel)}
        fill="url(#radar-fill-gradient)"
        stroke="#e2b340"
        strokeWidth={2}
        strokeLinejoin="round"
        filter="url(#radar-glow)"
      />

      {/* Data points at vertices */}
      {DIMENSIONS.map((dim, i) => {
        const skill = skills[dim.key];
        const ratio = Math.min(skill.level, maxLevel) / maxLevel;
        const v = vertex(i, MAX_RADIUS * ratio);
        return (
          <circle
            key={`dot-${dim.key}`}
            cx={v.x}
            cy={v.y}
            r={3.5}
            fill="#e2b340"
            stroke="#1a1a2e"
            strokeWidth={1.5}
          />
        );
      })}

      {/* Vertex labels */}
      {DIMENSIONS.map((dim, i) => {
        const v = vertex(i, LABEL_RADIUS);
        return (
          <text
            key={`label-${dim.key}`}
            x={v.x}
            y={v.y}
            textAnchor={textAnchor(i)}
            dominantBaseline={dominantBaseline(i)}
            fill="#a0a0b0"
            fontSize={11}
            fontWeight={500}
            fontFamily="'Segoe UI', system-ui, sans-serif"
          >
            {dim.label}
          </text>
        );
      })}
    </svg>
  );
}
