/**
 * AcademyHall — Grand hall of the academy.
 * CSS gradient + SVG silhouette background.
 */

export function AcademyHall() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Interior gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, #1a1a2e 0%, #1e2240 30%, #242850 60%, #1a1a2e 100%)',
        }}
      />

      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        {/* Floor */}
        <rect x="0" y="550" width="1200" height="150" fill="#16213e" />
        <path d="M 200 550 L 0 700 L 1200 700 L 1000 550 Z" fill="#1a2545" />

        {/* Floor tiles pattern */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line
            key={`h${i}`}
            x1={100 + i * 30}
            y1="550"
            x2={-100 + i * 50}
            y2="700"
            stroke="#1e2a4a"
            strokeWidth="1"
            opacity="0.5"
          />
        ))}

        {/* Left pillars */}
        {[200, 400].map((x, i) => (
          <g key={`lp${i}`}>
            <rect x={x} y="100" width="40" height="450" fill="#1a2040" />
            <rect x={x - 5} y="90" width="50" height="15" fill="#1e2545" />
            <rect x={x - 5} y="545" width="50" height="10" fill="#1e2545" />
          </g>
        ))}

        {/* Right pillars */}
        {[760, 960].map((x, i) => (
          <g key={`rp${i}`}>
            <rect x={x} y="100" width="40" height="450" fill="#1a2040" />
            <rect x={x - 5} y="90" width="50" height="15" fill="#1e2545" />
            <rect x={x - 5} y="545" width="50" height="10" fill="#1e2545" />
          </g>
        ))}

        {/* Arched ceiling */}
        <path
          d="M 200 100 Q 600 -50 1000 100"
          fill="none"
          stroke="#1e2545"
          strokeWidth="15"
        />

        {/* Chandelier */}
        <line x1="600" y1="0" x2="600" y2="120" stroke="#3a3a5a" strokeWidth="2" />
        <ellipse cx="600" cy="130" rx="40" ry="15" fill="#2a2a4a" />
        {[-30, -10, 10, 30].map((dx, i) => (
          <g key={`candle${i}`}>
            <rect x={598 + dx} y="115" width="4" height="15" fill="#3a3a5a" />
            <ellipse cx={600 + dx} cy="112" rx="4" ry="6" fill="#e2b340" opacity="0.8">
              <animate attributeName="opacity" values="0.6;0.9;0.6" dur={`${1.5 + i * 0.3}s`} repeatCount="indefinite" />
            </ellipse>
          </g>
        ))}

        {/* Banner on back wall */}
        <rect x="540" y="120" width="120" height="180" fill="#2d1b4e" rx="3" />
        <rect x="545" y="125" width="110" height="170" fill="#3d2b5e" rx="2" />
        {/* Emblem on banner */}
        <circle cx="600" cy="200" r="25" fill="none" stroke="#e2b340" strokeWidth="2" opacity="0.7" />
        <text x="600" y="208" textAnchor="middle" fill="#e2b340" fontSize="20" fontFamily="serif" opacity="0.7">W</text>

        {/* Side windows with glow */}
        {[120, 880].map((x) => (
          <g key={`win${x}`}>
            <rect x={x} y="150" width="50" height="120" fill="#2a4a6a" rx="25" />
            <rect x={x + 5} y="155" width="40" height="110" fill="#3a6a8a" rx="20" opacity="0.5" />
          </g>
        ))}

        {/* Ambient light from windows */}
        <ellipse cx="145" cy="300" rx="80" ry="120" fill="#3a6a8a" opacity="0.05" />
        <ellipse cx="905" cy="300" rx="80" ry="120" fill="#3a6a8a" opacity="0.05" />
      </svg>

      {/* Ambient warm glow from chandelier */}
      <div
        className="absolute top-[15%] left-1/2 -translate-x-1/2 w-96 h-64 rounded-full"
        style={{
          background: 'radial-gradient(ellipse, rgba(226, 179, 64, 0.08) 0%, transparent 70%)',
        }}
      />
    </div>
  );
}
