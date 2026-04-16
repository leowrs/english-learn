/**
 * Library SVG background — warm interior with bookshelves and reading lamps.
 */

export function Library() {
  return (
    <svg viewBox="0 0 1280 720" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <linearGradient id="lib-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3d2b1f" />
          <stop offset="100%" stopColor="#2a1f15" />
        </linearGradient>
        <linearGradient id="lib-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a3728" />
          <stop offset="100%" stopColor="#362518" />
        </linearGradient>
        <linearGradient id="lib-lamp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd700" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ffd700" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Wall */}
      <rect x="0" y="0" width="1280" height="520" fill="url(#lib-wall)" />

      {/* Floor */}
      <rect x="0" y="520" width="1280" height="200" fill="url(#lib-floor)" />

      {/* Left bookshelf */}
      <rect x="40" y="80" width="200" height="440" rx="4" fill="#5c3d2e" />
      {[0, 1, 2, 3, 4].map((row) => (
        <g key={`left-shelf-${row}`}>
          <rect x="50" y={95 + row * 85} width="180" height="70" fill="#4a2f20" />
          {/* Books */}
          {[0, 1, 2, 3, 4, 5, 6].map((book) => (
            <rect
              key={`lb-${row}-${book}`}
              x={55 + book * 25}
              y={100 + row * 85}
              width={18}
              height={60}
              rx="1"
              fill={['#8b4513', '#a0522d', '#cd853f', '#daa520', '#6b3a2a', '#8b6914', '#4a6741'][book]}
              opacity={0.82 + (book % 5) * 0.04}
            />
          ))}
        </g>
      ))}

      {/* Right bookshelf */}
      <rect x="1040" y="80" width="200" height="440" rx="4" fill="#5c3d2e" />
      {[0, 1, 2, 3, 4].map((row) => (
        <g key={`right-shelf-${row}`}>
          <rect x="1050" y={95 + row * 85} width="180" height="70" fill="#4a2f20" />
          {[0, 1, 2, 3, 4, 5, 6].map((book) => (
            <rect
              key={`rb-${row}-${book}`}
              x={1055 + book * 25}
              y={100 + row * 85}
              width={18}
              height={60}
              rx="1"
              fill={['#6b3a2a', '#daa520', '#8b4513', '#4a6741', '#cd853f', '#a0522d', '#8b6914'][book]}
              opacity={0.84 + (book % 4) * 0.04}
            />
          ))}
        </g>
      ))}

      {/* Center window / arch */}
      <rect x="480" y="100" width="320" height="300" rx="8" fill="#1a1a3e" opacity="0.6" />
      <rect x="490" y="110" width="300" height="280" rx="6" fill="#2a2a5e" opacity="0.4" />

      {/* Reading desk */}
      <rect x="420" y="430" width="440" height="20" rx="3" fill="#6b4423" />
      <rect x="440" y="450" width="10" height="70" fill="#5c3d2e" />
      <rect x="810" y="450" width="10" height="70" fill="#5c3d2e" />

      {/* Desk lamp glow */}
      <ellipse cx="640" cy="420" rx="120" ry="60" fill="url(#lib-lamp)" />

      {/* Lamp */}
      <rect x="630" y="380" width="20" height="50" fill="#8b7355" />
      <polygon points="610,380 670,380 650,360 630,360" fill="#daa520" opacity="0.8" />

      {/* Open book on desk */}
      <rect x="580" y="415" width="50" height="12" rx="1" fill="#f5f0e8" transform="rotate(-5, 605, 421)" />
      <rect x="632" y="415" width="50" height="12" rx="1" fill="#f5f0e8" transform="rotate(5, 657, 421)" />

      {/* Warm ambient light overlay */}
      <rect x="0" y="0" width="1280" height="720" fill="#ffd700" opacity="0.03" />
    </svg>
  );
}
