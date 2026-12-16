export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <defs>
        <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5fc2b9" />
          <stop offset="1" stopColor="#7aa7e6" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="15" fill="url(#lg1)" />
      <circle cx="22" cy="24" r="11" fill="none" stroke="#fff" strokeWidth="2.6" opacity="0.9" />
      <circle cx="22" cy="24" r="5" fill="none" stroke="#fff" strokeWidth="2.6" />
      <circle cx="22" cy="24" r="1.8" fill="#fff" />
      <path d="M36 9v10M31 14h10" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ size = 40, sub }: { size?: number; sub?: string }) {
  return (
    <span className="inline-flex items-center gap-3">
      <LogoMark size={size} />
      <span className="leading-tight">
        <span className="block text-xl font-black tracking-tight text-primary-dark">
          Fokus<span className="text-lav">plus</span>
        </span>
        {sub && <span className="block text-[11px] font-semibold text-ink-soft">{sub}</span>}
      </span>
    </span>
  );
}
