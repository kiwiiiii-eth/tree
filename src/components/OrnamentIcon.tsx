import type { OrnamentKind } from '../scene/ornaments';

export function OrnamentIcon({ kind }: { kind: OrnamentKind }) {
  if (kind === 'bauble') {
    return (
      <svg viewBox="0 0 28 28" className="h-6 w-6 shrink-0" aria-hidden="true">
        <rect x="11" y="3" width="6" height="4" rx="1" fill="#eab308" />
        <circle cx="14" cy="16" r="9" fill="#ea4335" />
        <circle cx="11" cy="13" r="2.2" fill="#fff" opacity="0.65" />
      </svg>
    );
  }
  if (kind === 'star') {
    return (
      <svg viewBox="0 0 28 28" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path
          d="M14 3 L17.3 10 L25 10.9 L19.2 16.2 L20.8 24 L14 20.1 L7.2 24 L8.8 16.2 L3 10.9 L10.7 10 Z"
          fill="#fbbc04"
          stroke="#d97706"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'bell') {
    return (
      <svg viewBox="0 0 28 28" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path d="M14 6 C9 6 7 11 7 16 L5 20 L23 20 L21 16 C21 11 19 6 14 6 Z" fill="#eab308" />
        <circle cx="14" cy="22" r="2.2" fill="#b45309" />
        <path d="M10 6 L14 8 L18 6" fill="none" stroke="#dc2626" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'candyCane') {
    return (
      <svg viewBox="0 0 28 28" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path
          d="M11 24 L11 10 A5 5 0 0 1 21 10"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M11 24 L11 10 A5 5 0 0 1 21 10"
          fill="none"
          stroke="#ea4335"
          strokeWidth="5"
          strokeDasharray="3.5 3.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (kind === 'gingerbread') {
    return (
      <svg viewBox="0 0 28 28" className="h-6 w-6 shrink-0" aria-hidden="true">
        <circle cx="14" cy="8" r="4.5" fill="#b96d35" />
        <path
          d="M6 14 L22 14 M14 12 L14 19 M14 19 L9.5 24 M14 19 L18.5 24"
          stroke="#b96d35"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        <circle cx="12.5" cy="7.5" r="0.9" fill="#fff" />
        <circle cx="15.5" cy="7.5" r="0.9" fill="#fff" />
        <circle cx="14" cy="15.5" r="1.2" fill="#ea4335" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className="h-6 w-6 shrink-0" aria-hidden="true">
      <path
        d="M10 6 L17 6 L17 16 Q23 16 23 20 Q23 24 16 24 L11 24 Q8 24 8 19 L10 6 Z"
        fill="#dc2626"
      />
      <rect x="8.5" y="4" width="10" height="4.5" rx="2" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
    </svg>
  );
}
