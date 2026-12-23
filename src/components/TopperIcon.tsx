import type { BuiltinTopperId } from '../scene/toppers';

export function TopperIcon({ kind }: { kind: BuiltinTopperId }) {
  if (kind === 'nailong') {
    return (
      <svg viewBox="0 0 28 28" className="h-5 w-5 shrink-0" aria-hidden="true">
        <circle cx="14" cy="15" r="9.5" fill="#ffd53d" />
        <ellipse cx="14" cy="18.5" rx="6" ry="4" fill="#fff5cf" />
        <circle cx="10.5" cy="13" r="1.5" fill="#1e1812" />
        <circle cx="17.5" cy="13" r="1.5" fill="#1e1812" />
        <ellipse cx="8" cy="16" rx="2" ry="1.2" fill="#ff8b7b" opacity="0.8" />
        <ellipse cx="20" cy="16" rx="2" ry="1.2" fill="#ff8b7b" opacity="0.8" />
        <path d="M9.5 6.5 L11.5 3.5 L12.5 7 Z M18.5 6.5 L16.5 3.5 L15.5 7 Z" fill="#ffefc1" />
      </svg>
    );
  }
  if (kind === 'omnitrix') {
    return (
      <svg viewBox="0 0 28 28" className="h-5 w-5 shrink-0" aria-hidden="true">
        <circle cx="14" cy="14" r="10.5" fill="#161f1b" stroke="#cbd5e1" strokeWidth="1.5" />
        <circle cx="14" cy="14" r="8" fill="#4ade80" />
        <path d="M6.5 8.5 L12.5 14 L6.5 19.5 Z M21.5 8.5 L15.5 14 L21.5 19.5 Z" fill="#0f1712" />
      </svg>
    );
  }
  if (kind === 'bikini') {
    return (
      <svg viewBox="0 0 28 28" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path d="M14 2 L16.5 7 L14 6 L11.5 7 Z" fill="#22c55e" />
        <rect x="6" y="7" width="16" height="14" rx="2.5" fill="#ffe135" />
        <rect x="6" y="21" width="16" height="3" fill="#fff" />
        <rect x="6" y="23.5" width="16" height="3" rx="1" fill="#854d0e" />
        <circle cx="11" cy="13" r="2.6" fill="#fff" />
        <circle cx="17" cy="13" r="2.6" fill="#fff" />
        <circle cx="11" cy="13" r="1.3" fill="#0ea5e9" />
        <circle cx="17" cy="13" r="1.3" fill="#0ea5e9" />
        <path d="M10.5 17.5 Q14 20.5 17.5 17.5" fill="none" stroke="#dc2626" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className="h-5 w-5 shrink-0" aria-hidden="true">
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
