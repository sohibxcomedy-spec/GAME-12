import { EmblemType, PowerUpType } from '../game/types';

export function CoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
      <circle cx="12" cy="12" r="6.5" fill="#fde047" stroke="#d97706" strokeWidth="1.2" />
      <path d="M12 8.2l1.1 2.4 2.5.3-1.8 1.8.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.8 2.5-.3L12 8.2z" fill="#b45309" />
    </svg>
  );
}

export function MysteryBoxIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="3" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
      <rect x="5.5" y="5.5" width="13" height="13" rx="1.5" stroke="#fef9c3" strokeWidth="1.1" />
      <path d="M9.6 9.3a2.5 2.5 0 0 1 4.9.8c0 1.4-2.5 1.8-2.5 3.3" stroke="#ffffff" strokeWidth="2.3" strokeLinecap="round" />
      <circle cx="12" cy="16.4" r="1.25" fill="#ffffff" />
    </svg>
  );
}

export function EmblemIcon({
  type,
  color = '#f8fafc',
  className = 'w-5 h-5',
}: {
  type: EmblemType;
  color?: string;
  className?: string;
}) {
  if (type === 'crown') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={color} aria-hidden="true">
        <path d="M3 16L2 7l5.5 4L12 4l4.5 7L22 7l-1 9H3zm1 2h16v2H4v-2z" />
      </svg>
    );
  }
  if (type === 'flame') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={color} aria-hidden="true">
        <path d="M12.5 2c.2 3.2-2.2 4.9-2.1 7.6 0 1.1.7 1.9 1.7 1.9 1.3 0 2.1-1.3 1.9-3.1 2.5 1.6 4 4.1 4 7.1a6 6 0 1 1-12 0c0-3.3 2.1-5.6 3.5-7.4C11.1 6.2 12 4.3 12.5 2z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill={color} aria-hidden="true">
      <path d="M13 2L4.5 13H11l-1 9 8.5-11H12l1-9z" />
    </svg>
  );
}

export function PowerUpIcon({ type, className = 'w-4 h-4' }: { type: PowerUpType; className?: string }) {
  if (type === 'jetpack') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <rect x="5" y="4" width="6" height="12" rx="3" fill="#ef4444" stroke="#fee2e2" strokeWidth="1.5" />
        <rect x="13" y="4" width="6" height="12" rx="3" fill="#ef4444" stroke="#fee2e2" strokeWidth="1.5" />
        <path d="M8 16l-1.5 5 3-2 1.5 2M16 16l-1.5 5 3-2 1.5 2" stroke="#fde047" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === 'magnet') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M6 5v6a6 6 0 0 0 12 0V5" stroke="#3b82f6" strokeWidth="4" strokeLinecap="butt" />
        <rect x="4" y="4" width="4" height="4" fill="#f8fafc" />
        <rect x="16" y="4" width="4" height="4" fill="#f8fafc" />
      </svg>
    );
  }
  if (type === 'sneakers') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M4 15l3-7h4l2 4 6 2a2 2 0 0 1 1 3H4v-2z" fill="#10b981" stroke="#ecfdf5" strokeWidth="1.5" />
        <path d="M4 18h16" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.8" />
      <text x="12" y="16" textAnchor="middle" fill="#1e293b" fontSize="11" fontWeight="900">2X</text>
    </svg>
  );
}

export function GameTitleLockup() {
  return (
    <svg
      viewBox="0 0 460 126"
      className="w-[310px] sm:w-[410px] h-auto drop-shadow-[0_6px_0_rgba(15,23,42,0.85)]"
      role="img"
      aria-label="Rail Rush Adventure"
    >
      <defs>
        <linearGradient id="rrGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="52%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id="rrBlue" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="50%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
      </defs>
      {/* Dynamic track ribbon backdrop */}
      <path d="M22 88 L440 72 L430 112 L34 118 Z" fill="url(#rrBlue)" stroke="#f8fafc" strokeWidth="4" strokeLinejoin="round" />
      {/* Speed chevrons */}
      <path d="M38 96 L52 103 L38 110 M416 83 L428 90 L416 97" stroke="#fde047" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* RAIL RUSH display lettering */}
      <text
        x="230"
        y="68"
        textAnchor="middle"
        fontFamily="Barlow Condensed, sans-serif"
        fontWeight="800"
        fontStyle="italic"
        fontSize="74"
        letterSpacing="2"
        fill="url(#rrGold)"
        stroke="#0f172a"
        strokeWidth="9"
        paintOrder="stroke fill"
      >
        RAIL RUSH
      </text>
      {/* ADVENTURE subtitle bar */}
      <text
        x="230"
        y="104"
        textAnchor="middle"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontWeight="800"
        fontSize="24"
        letterSpacing="7.5"
        fill="#f8fafc"
      >
        ADVENTURE
      </text>
    </svg>
  );
}
