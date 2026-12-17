export function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 220" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="mnn-ribbon-stroke" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#B85214" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#D46A1E" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#E5A14B" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="mnn-cobalt-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2254A1" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#0B1F44" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <path
        className="ribbon-draw-path"
        d="M-12 182C38 118 68 48 112 52C154 56 172 152 222 154C266 156 292 84 334 32"
        stroke="url(#mnn-cobalt-stroke)"
        strokeWidth="22"
        strokeLinecap="round"
      />
      <path
        className="ribbon-draw-path ribbon-draw-delayed"
        d="M42 132C82 178 128 186 168 134C208 82 246 46 312 24"
        stroke="url(#mnn-ribbon-stroke)"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <path
        d="M-8 144C44 92 84 82 128 114C178 150 224 114 316 58"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="1.4"
        strokeDasharray="6 8"
      />
    </svg>
  );
}
