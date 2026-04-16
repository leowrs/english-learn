/**
 * Dormitory — Student dormitory room.
 * CSS gradient + SVG silhouette background.
 */

export function Dormitory() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Warm evening interior */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, #1a1a2e 0%, #252040 50%, #201a35 100%)',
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

        {/* Back wall */}
        <rect x="0" y="0" width="1200" height="550" fill="#201a35" opacity="0.3" />

        {/* Window with night sky */}
        <rect x="450" y="80" width="300" height="220" fill="#0d1020" rx="5" />
        <rect x="460" y="90" width="130" height="200" fill="#1a1a3e" rx="3" />
        <rect x="610" y="90" width="130" height="200" fill="#1a1a3e" rx="3" />
        {/* Moon */}
        <circle cx="680" cy="140" r="20" fill="#e8e0c0" opacity="0.8" />
        <circle cx="686" cy="136" r="18" fill="#1a1a3e" opacity="0.6" />
        {/* Stars through window */}
        {[[490, 120], [520, 150], [550, 110], [640, 170], [700, 200]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1" fill="#fff" opacity={0.4 + (i % 3) * 0.2} />
        ))}
        {/* Curtains */}
        <path d="M 450 80 L 450 300 Q 480 280 460 80" fill="#3d2d50" opacity="0.7" />
        <path d="M 750 80 L 750 300 Q 720 280 740 80" fill="#3d2d50" opacity="0.7" />

        {/* Bed - right side */}
        <rect x="800" y="420" width="300" height="130" fill="#2a2545" rx="5" />
        <rect x="795" y="410" width="310" height="15" fill="#3a3055" rx="3" />
        {/* Pillow */}
        <rect x="1020" y="425" width="70" height="40" fill="#4a4060" rx="8" />
        {/* Blanket */}
        <rect x="800" y="430" width="200" height="110" fill="#2d2050" rx="3" />

        {/* Desk - left side */}
        <rect x="50" y="380" width="280" height="15" fill="#3d2d1d" rx="2" />
        <rect x="55" y="395" width="10" height="60" fill="#3d2d1d" />
        <rect x="315" y="395" width="10" height="60" fill="#3d2d1d" />

        {/* Items on desk */}
        {/* Lamp */}
        <rect x="80" y="340" width="8" height="40" fill="#5a5a6a" />
        <path d="M 60 340 L 84 340 L 104 340 Q 84 320 60 340" fill="#4a4a5a" />
        <ellipse cx="84" cy="337" rx="15" ry="5" fill="#e2b340" opacity="0.4">
          <animate attributeName="opacity" values="0.3;0.5;0.3" dur="3s" repeatCount="indefinite" />
        </ellipse>

        {/* Notebook */}
        <rect x="140" y="360" width="60" height="18" fill="#d4c4a0" rx="1" />
        <rect x="145" y="363" width="50" height="1" fill="#aaa" />
        <rect x="145" y="368" width="40" height="1" fill="#aaa" />

        {/* Pen */}
        <line x1="220" y1="362" x2="250" y2="375" stroke="#3a3a5a" strokeWidth="3" />

        {/* Chair at desk */}
        <rect x="150" y="440" width="70" height="8" fill="#3d2d1d" rx="2" />
        <rect x="155" y="448" width="5" height="20" fill="#3d2d1d" />
        <rect x="210" y="448" width="5" height="20" fill="#3d2d1d" />

        {/* Rug on floor */}
        <ellipse cx="600" cy="600" rx="200" ry="60" fill="#2d2050" opacity="0.5" />
        <ellipse cx="600" cy="600" rx="170" ry="45" fill="#3d3060" opacity="0.4" />
      </svg>

      {/* Desk lamp glow */}
      <div
        className="absolute top-[45%] left-[8%] w-48 h-48 rounded-full"
        style={{
          background: 'radial-gradient(ellipse, rgba(226, 179, 64, 0.08) 0%, transparent 70%)',
        }}
      />
    </div>
  );
}
