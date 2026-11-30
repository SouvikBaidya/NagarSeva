// src/components/NagarLensLogo.jsx
// Simple city-skyline mark with a green swoosh. Pass a different `gid` if two
// logos are on the same page so their gradient ids do not clash.
export function LogoMark({ className = 'w-12 h-9', gid = 'nl-grad' }) {
  return (
    <svg viewBox="0 0 64 44" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6EE7B7" />
          <stop offset="1" stopColor="#16A34A" />
        </linearGradient>
      </defs>
      {/* buildings */}
      <rect x="7" y="22" width="7" height="14" rx="1" fill={`url(#${gid})`} opacity="0.8" />
      <rect x="16" y="14" width="8" height="22" rx="1" fill={`url(#${gid})`} opacity="0.9" />
      <rect x="26" y="5" width="10" height="31" rx="1.5" fill={`url(#${gid})`} />
      <rect x="38" y="15" width="8" height="21" rx="1" fill={`url(#${gid})`} opacity="0.9" />
      <rect x="48" y="24" width="7" height="12" rx="1" fill={`url(#${gid})`} opacity="0.8" />
      {/* windows */}
      <g fill="#ECFDF5" opacity="0.55">
        <rect x="29" y="10" width="2" height="2" />
        <rect x="32" y="10" width="2" height="2" />
        <rect x="29" y="15" width="2" height="2" />
        <rect x="32" y="15" width="2" height="2" />
        <rect x="29" y="20" width="2" height="2" />
        <rect x="32" y="20" width="2" height="2" />
      </g>
      {/* swoosh */}
      <path
        d="M2 40 C 18 30, 40 47, 62 31"
        stroke={`url(#${gid})`}
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LogoWordmark({ className = '' }) {
  return (
    <span className={`font-display font-extrabold tracking-tight ${className}`}>
      <span className="text-[#14532d] dark:text-white">Nagar</span>
      <span className="text-emerald-500 dark:text-emerald-400">Lens</span>
    </span>
  );
}
