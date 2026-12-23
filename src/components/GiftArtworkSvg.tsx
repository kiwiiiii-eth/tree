import type { GiftArtworkId } from '../utils/blindBox';

interface GiftArtworkSvgProps {
  id: GiftArtworkId;
  className?: string;
}

export function GiftArtworkSvg({ id, className = 'h-20 w-20' }: GiftArtworkSvgProps) {
  switch (id) {
    case 'git-branch':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path d="M40 96 L40 24" stroke="#4285F4" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path
            d="M40 80 C70 76 86 64 86 48 C86 32 68 28 40 26"
            stroke="#34A853"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="40" cy="92" r="11" fill="#fff" stroke="#4285F4" strokeWidth="5.5" />
          <circle cx="40" cy="60" r="11" fill="#fff" stroke="#FBBC04" strokeWidth="5.5" />
          <circle cx="86" cy="48" r="11" fill="#34A853" stroke="#fff" strokeWidth="3.5" />
          <path d="M81 48 L85 52 L92 44" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="40" cy="26" r="11" fill="#fff" stroke="#EA4335" strokeWidth="5.5" />
        </svg>
      );
    case 'vanishing-bug':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path d="M36 52 L20 48 M84 52 L100 48 M35 68 L18 65 M85 68 L102 65 M38 84 L22 81 M82 84 L98 81 M48 34 L38 18 M72 34 L82 18" stroke="#14532D" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="60" cy="66" rx="26" ry="33" fill="#34A853" />
          <path d="M43 42 A17 17 0 0 1 77 42 Z" fill="#166534" />
          <circle cx="53" cy="36" r="3.5" fill="#fff" />
          <circle cx="67" cy="36" r="3.5" fill="#fff" />
          <rect x="88" y="20" width="9" height="9" rx="2" fill="#FBBC04" />
          <rect x="98" y="34" width="7" height="7" rx="2" fill="#4285F4" />
          <rect x="18" y="26" width="8" height="8" rx="2" fill="#EA4335" />
        </svg>
      );
    case 'deploy-bell':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <circle cx="60" cy="92" r="10" fill="#F59E0B" />
          <path d="M60 22 C34 22 30 56 20 84 L100 84 C90 56 86 22 60 22 Z" fill="#FBBC04" />
          <circle cx="60" cy="58" r="10" fill="#34A853" />
          <circle cx="57" cy="55" r="3.2" fill="#BBF7D0" />
          <ellipse cx="48" cy="24" rx="11" ry="7" transform="rotate(-18 48 24)" fill="#EA4335" />
          <ellipse cx="72" cy="24" rx="11" ry="7" transform="rotate(18 72 24)" fill="#EA4335" />
          <circle cx="60" cy="25" r="5.5" fill="#B91C1C" />
        </svg>
      );
    case 'inspiration-candy':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <g transform="rotate(-12 60 60)">
            <path d="M50 96 L50 42 A19 19 0 0 1 88 42" fill="none" stroke="#fff" strokeWidth="18" strokeLinecap="round" />
            <path d="M50 96 L50 42 A19 19 0 0 1 88 42" fill="none" stroke="#EA4335" strokeWidth="16" strokeDasharray="10 12" strokeLinecap="round" />
          </g>
          <path d="M26 26 Q26 36 36 36 Q26 36 26 46 Q26 36 16 36 Q26 36 26 26 Z" fill="#FBBC04" />
          <path d="M96 64 Q96 72 104 72 Q96 72 96 80 Q96 72 88 72 Q96 72 96 64 Z" fill="#4285F4" />
          <circle cx="88" cy="24" r="5" fill="#34A853" />
        </svg>
      );
    case 'no-overtime-sock':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <rect x="38" y="30" width="36" height="58" rx="14" fill="#EA4335" />
          <ellipse cx="74" cy="84" rx="26" ry="17" fill="#EA4335" />
          <circle cx="88" cy="84" r="8" fill="#FBBC04" />
          <rect x="33" y="18" width="46" height="19" rx="9" fill="#fff" stroke="#E2E8F0" strokeWidth="3" />
          <rect x="40" y="48" width="32" height="16" rx="8" fill="#34A853" />
          <text x="56" y="60" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="800">
            OFF
          </text>
        </svg>
      );
    case 'infinite-cocoa':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path d="M84 56 A15 15 0 0 1 84 86" fill="none" stroke="#4285F4" strokeWidth="8" strokeLinecap="round" />
          <path d="M44 36 C38 26 50 20 44 12 M60 36 C54 26 66 20 60 12 M76 36 C70 26 82 20 76 12" fill="none" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          <rect x="28" y="44" width="60" height="54" rx="14" fill="#4285F4" />
          <ellipse cx="58" cy="48" rx="26" ry="7.5" fill="#6B3E26" />
          <rect x="42" y="41" width="12" height="9" rx="3" fill="#fff" />
          <rect x="60" y="42" width="12" height="9" rx="3" fill="#fff" />
          <circle cx="51" cy="74" r="7" fill="none" stroke="#FBBC04" strokeWidth="4" />
          <circle cx="65" cy="74" r="7" fill="none" stroke="#FBBC04" strokeWidth="4" />
        </svg>
      );
    case 'wish-ring':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <circle cx="60" cy="70" r="24" fill="none" stroke="#F4A9A8" strokeWidth="10" />
          <path d="M43 52 A24 24 0 0 1 77 52" fill="none" stroke="#FBBF24" strokeWidth="4" />
          <polygon points="60,14 78,32 60,48 42,32" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="60,22 69,32 60,40 51,32" fill="#F472B6" />
          <path d="M26 24 Q26 32 34 32 Q26 32 26 40 Q26 32 18 32 Q26 32 26 24 Z" fill="#FBBC04" />
          <path d="M94 34 Q94 40 100 40 Q94 40 94 46 Q94 40 88 40 Q94 40 94 34 Z" fill="#F472B6" />
        </svg>
      );
    case 'wish-car':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path
            d="M14 66 L17 52 Q28 40 48 36 Q66 35 80 48 Q100 52 108 62 L106 72 L14 72 Z"
            fill="#E2E8F0"
            stroke="#475569"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M38 49 Q49 39 66 40 L76 49 Z" fill="#0F172A" />
          <rect x="16" y="59" width="90" height="4.5" rx="2" fill="#EF4444" />
          <rect x="10" y="44" width="18" height="4.5" rx="2" fill="#EF4444" />
          <rect x="18" y="48" width="4" height="8" fill="#334155" />
          <circle cx="34" cy="72" r="11" fill="#111827" />
          <circle cx="34" cy="72" r="5.5" fill="#CBD5E1" />
          <circle cx="88" cy="72" r="11" fill="#111827" />
          <circle cx="88" cy="72" r="5.5" fill="#CBD5E1" />
          <rect x="34" y="88" width="52" height="20" rx="6" fill="#0F172A" stroke="#EF4444" strokeWidth="2.5" />
          <text x="60" y="102" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" fontFamily="ui-monospace, Menlo, monospace">
            718
          </text>
        </svg>
      );
    case 'wish-wealth':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <circle cx="60" cy="52" r="38" fill="rgba(251, 191, 36, 0.24)" />
          <circle cx="60" cy="52" r="31" fill="#FBBF24" stroke="#FEF08A" strokeWidth="3.5" />
          <circle cx="60" cy="52" r="22" fill="#064E3B" stroke="#34D399" strokeWidth="2.5" />
          <text x="60" y="61" textAnchor="middle" fill="#FDE047" fontSize="27" fontWeight="900">
            ¥
          </text>
          <rect x="24" y="82" width="72" height="22" rx="7" fill="#064E3B" stroke="#FBBF24" strokeWidth="2.5" />
          <text x="60" y="97" textAnchor="middle" fill="#FEF08A" fontSize="12.5" fontWeight="900" fontFamily="ui-monospace, Menlo, monospace">
            ×10000
          </text>
        </svg>
      );
    case 'wish-nailong':
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <path d="M44 36 L50 18 L56 36 Z M76 36 L70 18 L64 36 Z" fill="#FFEFC1" />
          <circle cx="60" cy="64" r="32" fill="#FFD53D" />
          <ellipse cx="60" cy="76" rx="20" ry="13" fill="#FFF5CF" />
          <circle cx="48" cy="56" r="5" fill="#1E1812" />
          <circle cx="72" cy="56" r="5" fill="#1E1812" />
          <ellipse cx="40" cy="67" rx="6" ry="3.5" fill="#FF8B7B" opacity="0.85" />
          <ellipse cx="80" cy="67" rx="6" ry="3.5" fill="#FF8B7B" opacity="0.85" />
        </svg>
      );
    case 'lucky-star':
    default:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="44" fill="rgba(251, 188, 4, 0.2)" />
          <path
            d="M60 18 L71 45 L100 47 L78 66 L85 95 L60 79 L35 95 L42 66 L20 47 L49 45 Z"
            fill="#FBBC04"
            stroke="#D97706"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="30" r="5.5" fill="#4285F4" />
          <circle cx="98" cy="32" r="5" fill="#EA4335" />
          <circle cx="24" cy="90" r="5" fill="#34A853" />
          <circle cx="96" cy="88" r="5" fill="#4285F4" />
        </svg>
      );
  }
}
