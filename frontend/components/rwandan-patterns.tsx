'use client';

/**
 * Rwandan Pattern Component
 * Inspired by traditional cow dung art (ubwenge) and geometric patterns
 * used in Rwandan culture and design
 */

export function RwandanDiamondPattern() {
  return (
    <svg
      viewBox="0 0 400 400"
      className="w-full h-full opacity-20"
      preserveAspectRatio="xMidYMid slice"
    >
      {/* Main diamond pattern - traditional Rwandan geometric motif */}
      <defs>
        <pattern id="diamond-pattern" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="100" fill="none" />
          {/* Outer diamond */}
          <polygon points="50,10 90,50 50,90 10,50" fill="none" stroke="currentColor" strokeWidth="2" />
          {/* Inner diamond */}
          <polygon points="50,30 70,50 50,70 30,50" fill="currentColor" opacity="0.3" />
          {/* Decorative lines */}
          <line x1="50" y1="10" x2="50" y2="30" stroke="currentColor" strokeWidth="1" />
          <line x1="50" y1="70" x2="50" y2="90" stroke="currentColor" strokeWidth="1" />
          <line x1="10" y1="50" x2="30" y2="50" stroke="currentColor" strokeWidth="1" />
          <line x1="70" y1="50" x2="90" y2="50" stroke="currentColor" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="400" height="400" fill="url(#diamond-pattern)" />
    </svg>
  );
}

export function RwandanZigzagPattern() {
  return (
    <svg
      viewBox="0 0 400 200"
      className="w-full h-full opacity-25"
      preserveAspectRatio="none"
    >
      {/* Zigzag pattern - ubwenge traditional design */}
      <defs>
        <pattern id="zigzag" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <polyline points="0,20 10,0 20,20 30,0 40,20" fill="none" stroke="currentColor" strokeWidth="2" />
          <polyline points="0,40 10,20 20,40 30,20 40,40" fill="none" stroke="currentColor" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="400" height="200" fill="url(#zigzag)" />
    </svg>
  );
}

export function RwandanSunPattern() {
  return (
    <svg
      viewBox="0 0 200 200"
      className="w-full h-full opacity-30"
      preserveAspectRatio="xMidYMid meet"
    >
      {/* Sun/circle pattern with rays - representing unity and prosperity */}
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Outer rays */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 360) / 12;
        return (
          <g key={`ray-${i}`} transform={`rotate(${angle} 100 100)`}>
            <line
              x1="100"
              y1="20"
              x2="100"
              y2="40"
              stroke="currentColor"
              strokeWidth="3"
              filter="url(#glow)"
            />
          </g>
        );
      })}

      {/* Center circle */}
      <circle cx="100" cy="100" r="30" fill="currentColor" opacity="0.4" filter="url(#glow)" />
      <circle cx="100" cy="100" r="20" fill="currentColor" opacity="0.2" />

      {/* Decorative rings */}
      <circle cx="100" cy="100" r="50" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <circle cx="100" cy="100" r="65" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.2" />
    </svg>
  );
}

export function RwandanHexagonPattern() {
  return (
    <svg
      viewBox="0 0 400 400"
      className="w-full h-full opacity-20"
      preserveAspectRatio="xMidYMid slice"
    >
      {/* Hexagonal pattern - symbolizing unity and community */}
      <defs>
        <pattern id="hexagon-pattern" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">

          <polygon points="40,20 60,32 60,56 40,68 20,56 20,32" fill="currentColor" opacity="0.2" />
        </pattern>
      </defs>
      <rect width="400" height="400" fill="url(#hexagon-pattern)" />

      {/* Note: SVG doesn't have native hexagon, using polygon approximation */}
      <defs>
        <g id="hex">
          <polygon points="40,0 70,20 70,60 40,80 10,60 10,20" />
        </g>
      </defs>
    </svg>
  );
}

export function RwandanBackdrop() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Multiple layered patterns for depth */}
      <div className="absolute inset-0 opacity-30">
        <RwandanDiamondPattern />
      </div>
      <div className="absolute inset-0 opacity-20">
        <RwandanZigzagPattern />
      </div>
      <div className="absolute top-1/4 right-1/4 w-96 h-96 opacity-25">
        <RwandanSunPattern />
      </div>
    </div>
  );
}
