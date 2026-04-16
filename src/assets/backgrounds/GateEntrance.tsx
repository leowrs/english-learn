/**
 * GateEntrance — Academy gate entrance scene.
 * CSS gradient + SVG silhouette background.
 */

export function GateEntrance() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Sky gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, #1a1a3e 0%, #2d1b4e 30%, #4a2c6e 60%, #6b3a7d 80%, #d4856a 95%, #e8a87c 100%)',
        }}
      />

      {/* Stars */}
      <svg className="absolute inset-0 w-full h-full opacity-40" aria-hidden="true">
        {[
          [15, 8], [25, 12], [40, 5], [55, 15], [70, 7], [85, 10],
          [10, 20], [30, 18], [60, 22], [80, 16], [92, 25],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={`${cx}%`} cy={`${cy}%`} r="1.5" fill="#fff" opacity={0.3 + (i % 3) * 0.2} />
        ))}
      </svg>

      {/* Gate silhouette */}
      <svg
        className="absolute bottom-0 left-0 w-full"
        viewBox="0 0 1200 500"
        preserveAspectRatio="xMidYMax meet"
        aria-hidden="true"
      >
        {/* Ground */}
        <rect x="0" y="440" width="1200" height="60" fill="#0d0d1a" />

        {/* Left pillar */}
        <rect x="300" y="100" width="60" height="340" fill="#1a1a2e" />
        <rect x="290" y="80" width="80" height="30" fill="#1a1a2e" />
        <rect x="280" y="60" width="100" height="25" fill="#1a1a2e" rx="3" />

        {/* Right pillar */}
        <rect x="840" y="100" width="60" height="340" fill="#1a1a2e" />
        <rect x="830" y="80" width="80" height="30" fill="#1a1a2e" />
        <rect x="820" y="60" width="100" height="25" fill="#1a1a2e" rx="3" />

        {/* Arch */}
        <path
          d="M 360 100 Q 600 -20 840 100"
          fill="none"
          stroke="#1a1a2e"
          strokeWidth="20"
        />
        <path
          d="M 370 110 Q 600 0 830 110"
          fill="none"
          stroke="#2d2d4e"
          strokeWidth="8"
        />

        {/* Glowing inscriptions on arch */}
        <path
          d="M 420 85 Q 600 20 780 85"
          fill="none"
          stroke="#e2b340"
          strokeWidth="2"
          opacity="0.6"
        >
          <animate attributeName="opacity" values="0.3;0.8;0.3" dur="3s" repeatCount="indefinite" />
        </path>

        {/* Gate doors (slightly open) */}
        <rect x="340" y="200" width="80" height="240" fill="#12122a" rx="2" />
        <rect x="780" y="200" width="80" height="240" fill="#12122a" rx="2" />

        {/* Door handles */}
        <circle cx="410" cy="320" r="5" fill="#e2b340" opacity="0.7" />
        <circle cx="790" cy="320" r="5" fill="#e2b340" opacity="0.7" />

        {/* Trees silhouettes */}
        <ellipse cx="120" cy="380" rx="100" ry="80" fill="#0d0d1a" />
        <rect x="115" y="380" width="10" height="60" fill="#0d0d1a" />
        <ellipse cx="1080" cy="380" rx="100" ry="80" fill="#0d0d1a" />
        <rect x="1075" y="380" width="10" height="60" fill="#0d0d1a" />

        {/* Path leading to gate */}
        <path
          d="M 500 440 L 450 500 L 750 500 L 700 440 Z"
          fill="#1a1a30"
          opacity="0.5"
        />
      </svg>

      {/* Ambient glow at gate */}
      <div
        className="absolute bottom-[30%] left-1/2 -translate-x-1/2 w-64 h-32 rounded-full"
        style={{
          background: 'radial-gradient(ellipse, rgba(226, 179, 64, 0.15) 0%, transparent 70%)',
        }}
      />
    </div>
  );
}
