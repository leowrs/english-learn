/**
 * Garden SVG background — outdoor scene with greenery, flowers, and paths.
 */

export function Garden() {
  return (
    <svg viewBox="0 0 1280 720" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <linearGradient id="garden-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#87ceeb" />
          <stop offset="60%" stopColor="#b0e0e6" />
          <stop offset="100%" stopColor="#e0f0e8" />
        </linearGradient>
        <linearGradient id="garden-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a8c3f" />
          <stop offset="100%" stopColor="#3a6f30" />
        </linearGradient>
        <linearGradient id="garden-path" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d4b896" />
          <stop offset="100%" stopColor="#c4a882" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect x="0" y="0" width="1280" height="400" fill="url(#garden-sky)" />

      {/* Clouds */}
      <ellipse cx="200" cy="120" rx="80" ry="30" fill="white" opacity="0.7" />
      <ellipse cx="260" cy="110" rx="60" ry="25" fill="white" opacity="0.7" />
      <ellipse cx="900" cy="80" rx="90" ry="35" fill="white" opacity="0.6" />
      <ellipse cx="960" cy="70" rx="70" ry="28" fill="white" opacity="0.6" />

      {/* Distant trees */}
      <ellipse cx="100" cy="360" rx="60" ry="80" fill="#2d6a2d" opacity="0.6" />
      <ellipse cx="300" cy="340" rx="70" ry="90" fill="#2d7a2d" opacity="0.5" />
      <ellipse cx="1100" cy="350" rx="65" ry="85" fill="#2d6a2d" opacity="0.6" />
      <ellipse cx="1200" cy="360" rx="55" ry="70" fill="#2d7a2d" opacity="0.5" />

      {/* Ground */}
      <rect x="0" y="380" width="1280" height="340" fill="url(#garden-grass)" />

      {/* Stone path */}
      <path d="M 500,720 Q 550,600 640,500 Q 730,420 750,380"
            stroke="url(#garden-path)" strokeWidth="60" fill="none" strokeLinecap="round" />
      {/* Path stones */}
      <ellipse cx="520" cy="680" rx="25" ry="12" fill="#c4a882" opacity="0.6" />
      <ellipse cx="560" cy="630" rx="22" ry="10" fill="#c4a882" opacity="0.6" />
      <ellipse cx="600" cy="570" rx="20" ry="10" fill="#c4a882" opacity="0.6" />
      <ellipse cx="640" cy="510" rx="18" ry="9" fill="#c4a882" opacity="0.6" />

      {/* Left flower bed */}
      <ellipse cx="200" cy="500" rx="120" ry="30" fill="#3a7a30" opacity="0.7" />
      {/* Flowers */}
      <circle cx="150" cy="490" r="6" fill="#ff6b9d" />
      <circle cx="170" cy="485" r="5" fill="#ff9ccc" />
      <circle cx="200" cy="488" r="7" fill="#ff6b9d" />
      <circle cx="230" cy="492" r="5" fill="#ffb3d9" />
      <circle cx="250" cy="487" r="6" fill="#ff6b9d" />
      <circle cx="180" cy="500" r="5" fill="#ffd700" />
      <circle cx="220" cy="502" r="4" fill="#ffd700" />

      {/* Right flower bed */}
      <ellipse cx="1000" cy="480" rx="100" ry="25" fill="#3a7a30" opacity="0.7" />
      <circle cx="950" cy="473" r="6" fill="#9b59b6" />
      <circle cx="980" cy="470" r="5" fill="#8e44ad" />
      <circle cx="1010" cy="475" r="7" fill="#9b59b6" />
      <circle cx="1040" cy="472" r="5" fill="#bb8fce" />
      <circle cx="1000" cy="485" r="4" fill="#ffd700" />

      {/* Garden bench */}
      <rect x="780" y="520" width="120" height="8" rx="2" fill="#8b6914" />
      <rect x="790" y="528" width="8" height="40" fill="#6b4423" />
      <rect x="882" y="528" width="8" height="40" fill="#6b4423" />
      <rect x="780" y="505" width="120" height="6" rx="2" fill="#8b6914" />
      <rect x="785" y="498" width="4" height="30" fill="#6b4423" />
      <rect x="891" y="498" width="4" height="30" fill="#6b4423" />

      {/* Butterfly (small decorative) */}
      <g transform="translate(400, 350)">
        <ellipse cx="-8" cy="0" rx="8" ry="5" fill="#ff9ccc" opacity="0.7" />
        <ellipse cx="8" cy="0" rx="8" ry="5" fill="#ff9ccc" opacity="0.7" />
        <rect x="-1" y="-4" width="2" height="8" rx="1" fill="#333" />
      </g>

      {/* Sun */}
      <circle cx="1100" cy="100" r="50" fill="#ffd700" opacity="0.3" />
      <circle cx="1100" cy="100" r="30" fill="#fff8dc" opacity="0.5" />

      {/* Light overlay */}
      <rect x="0" y="0" width="1280" height="720" fill="#ffd700" opacity="0.02" />
    </svg>
  );
}
