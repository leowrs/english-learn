/**
 * Courtyard — Academy courtyard with fountain and pathways.
 * CSS gradient + SVG silhouette background.
 */

export function Courtyard() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Sky gradient - daytime */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, #1e3a5f 0%, #2a5f8f 30%, #4a8ab5 60%, #7ab8d4 85%, #a5d4e8 100%)',
        }}
      />

      {/* Clouds */}
      <svg className="absolute top-0 left-0 w-full h-[40%] opacity-30" aria-hidden="true">
        <ellipse cx="20%" cy="25%" rx="120" ry="30" fill="#fff" />
        <ellipse cx="25%" cy="22%" rx="80" ry="25" fill="#fff" />
        <ellipse cx="70%" cy="18%" rx="100" ry="28" fill="#fff" />
        <ellipse cx="75%" cy="15%" rx="70" ry="22" fill="#fff" />
      </svg>

      {/* Scene */}
      <svg
        className="absolute bottom-0 left-0 w-full"
        viewBox="0 0 1200 500"
        preserveAspectRatio="xMidYMax meet"
        aria-hidden="true"
      >
        {/* Ground */}
        <rect x="0" y="380" width="1200" height="120" fill="#2d4a2d" />
        <rect x="0" y="380" width="1200" height="5" fill="#3d5a3d" />

        {/* Stone path */}
        <path d="M 500 500 L 480 380 L 720 380 L 700 500 Z" fill="#4a4a5a" opacity="0.7" />
        {[390, 410, 430, 450, 470].map((y, i) => (
          <line
            key={i}
            x1={485 + (500 - y) * 0.15}
            y1={y}
            x2={715 - (500 - y) * 0.15}
            y2={y}
            stroke="#3a3a4a"
            strokeWidth="1"
          />
        ))}

        {/* Fountain base */}
        <ellipse cx="600" cy="340" rx="80" ry="25" fill="#3a3a5a" />
        <ellipse cx="600" cy="335" rx="75" ry="22" fill="#4a4a6a" />
        <rect x="585" y="280" width="30" height="55" fill="#4a4a6a" />
        <ellipse cx="600" cy="280" rx="40" ry="12" fill="#3a3a5a" />

        {/* Water */}
        <ellipse cx="600" cy="340" rx="70" ry="18" fill="#3a7a9a" opacity="0.6">
          <animate attributeName="rx" values="68;72;68" dur="2s" repeatCount="indefinite" />
        </ellipse>

        {/* Trees */}
        <rect x="80" y="280" width="15" height="100" fill="#3d2d1d" />
        <ellipse cx="87" cy="260" rx="60" ry="50" fill="#1d3d1d" />
        <ellipse cx="87" cy="240" rx="45" ry="40" fill="#2d4d2d" />

        <rect x="1080" y="280" width="15" height="100" fill="#3d2d1d" />
        <ellipse cx="1087" cy="260" rx="60" ry="50" fill="#1d3d1d" />
        <ellipse cx="1087" cy="240" rx="45" ry="40" fill="#2d4d2d" />

        {/* Benches */}
        <rect x="200" y="370" width="60" height="5" fill="#5a4a3a" />
        <rect x="205" y="375" width="5" height="10" fill="#5a4a3a" />
        <rect x="250" y="375" width="5" height="10" fill="#5a4a3a" />

        <rect x="940" y="370" width="60" height="5" fill="#5a4a3a" />
        <rect x="945" y="375" width="5" height="10" fill="#5a4a3a" />
        <rect x="990" y="375" width="5" height="10" fill="#5a4a3a" />

        {/* Building silhouettes in background */}
        <rect x="0" y="200" width="180" height="180" fill="#1a2a3a" opacity="0.4" />
        <polygon points="0,200 90,150 180,200" fill="#1a2a3a" opacity="0.4" />
        <rect x="1020" y="200" width="180" height="180" fill="#1a2a3a" opacity="0.4" />
        <polygon points="1020,200 1110,150 1200,200" fill="#1a2a3a" opacity="0.4" />
      </svg>
    </div>
  );
}
