/**
 * StudyHall — Academy study room with bookshelves and desks.
 * CSS gradient + SVG silhouette background.
 */

export function StudyHall() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Warm interior gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, #1a1a2e 0%, #2a2040 40%, #2d2545 70%, #1a1a2e 100%)',
        }}
      />

      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        {/* Floor */}
        <rect x="0" y="550" width="1200" height="150" fill="#1a1530" />

        {/* Back wall bookshelf - left */}
        <rect x="50" y="80" width="350" height="470" fill="#2a2040" />
        {[0, 1, 2, 3, 4].map((row) => (
          <g key={`shelf-l-${row}`}>
            <rect x="55" y={90 + row * 95} width="340" height="8" fill="#3a2d50" />
            {/* Books */}
            {Array.from({ length: 12 }, (_, i) => {
              const colors = ['#4a3060', '#603050', '#305060', '#504030', '#403060', '#605040'];
              const w = 18 + (i % 3) * 4;
              const h = 70 + (i % 4) * 8;
              return (
                <rect
                  key={i}
                  x={60 + i * 28}
                  y={98 + row * 95 + (80 - h)}
                  width={w}
                  height={h}
                  fill={colors[i % colors.length]}
                  rx="1"
                />
              );
            })}
          </g>
        ))}

        {/* Back wall bookshelf - right */}
        <rect x="800" y="80" width="350" height="470" fill="#2a2040" />
        {[0, 1, 2, 3, 4].map((row) => (
          <g key={`shelf-r-${row}`}>
            <rect x="805" y={90 + row * 95} width="340" height="8" fill="#3a2d50" />
            {Array.from({ length: 12 }, (_, i) => {
              const colors = ['#503060', '#603040', '#305050', '#504035', '#403055', '#605045'];
              const w = 18 + (i % 3) * 4;
              const h = 70 + (i % 4) * 8;
              return (
                <rect
                  key={i}
                  x={810 + i * 28}
                  y={98 + row * 95 + (80 - h)}
                  width={w}
                  height={h}
                  fill={colors[i % colors.length]}
                  rx="1"
                />
              );
            })}
          </g>
        ))}

        {/* Window between shelves */}
        <rect x="480" y="100" width="240" height="200" fill="#1a3050" rx="5" />
        <rect x="490" y="110" width="100" height="180" fill="#2a4a6a" rx="3" />
        <rect x="610" y="110" width="100" height="180" fill="#2a4a6a" rx="3" />
        {/* Window cross bar */}
        <rect x="480" y="195" width="240" height="5" fill="#2a2040" />

        {/* Study desk - center */}
        <rect x="400" y="480" width="400" height="15" fill="#3d2d1d" rx="2" />
        <rect x="410" y="495" width="10" height="55" fill="#3d2d1d" />
        <rect x="780" y="495" width="10" height="55" fill="#3d2d1d" />

        {/* Open book on desk */}
        <rect x="550" y="460" width="50" height="18" fill="#d4c4a0" rx="1" />
        <rect x="600" y="460" width="50" height="18" fill="#e0d0b0" rx="1" />
        <line x1="600" y1="460" x2="600" y2="478" stroke="#3d2d1d" strokeWidth="1" />

        {/* Glowing study stone */}
        <ellipse cx="520" cy="470" rx="12" ry="8" fill="#e2b340" opacity="0.4">
          <animate attributeName="opacity" values="0.3;0.6;0.3" dur="2.5s" repeatCount="indefinite" />
        </ellipse>

        {/* Candle on desk */}
        <rect x="680" y="450" width="8" height="30" fill="#d4c4a0" />
        <ellipse cx="684" cy="448" rx="5" ry="7" fill="#e2b340" opacity="0.7">
          <animate attributeName="opacity" values="0.5;0.9;0.5" dur="1.8s" repeatCount="indefinite" />
        </ellipse>

        {/* Chair */}
        <rect x="560" y="520" width="80" height="10" fill="#3d2d1d" rx="2" />
        <rect x="560" y="530" width="5" height="20" fill="#3d2d1d" />
        <rect x="635" y="530" width="5" height="20" fill="#3d2d1d" />
        <rect x="555" y="490" width="90" height="5" fill="#3d2d1d" rx="2" />
      </svg>

      {/* Warm candle glow */}
      <div
        className="absolute bottom-[35%] left-1/2 -translate-x-1/2 w-80 h-48 rounded-full"
        style={{
          background: 'radial-gradient(ellipse, rgba(226, 179, 64, 0.1) 0%, transparent 70%)',
        }}
      />
    </div>
  );
}
