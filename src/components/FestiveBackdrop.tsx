import { useMemo } from 'react';
import type { LightBrightness, ThemeMode } from '../scene/treeScene';
import type { CustomThemePalette } from '../scene/toppers';

interface FestiveBackdropProps {
  snowEnabled: boolean;
  theme: ThemeMode;
  brightness: LightBrightness;
  customPalette?: CustomThemePalette | null;
}

const BULB_PALETTES: Record<Exclude<ThemeMode, 'custom'>, string[]> = {
  classic: ['#4285F4', '#EA4335', '#FBBC04', '#34A853'],
  champagne: ['#F7D070', '#FFEBB3', '#E6A85C', '#FFF5D6'],
  aurora: ['#38BDF8', '#34D399', '#818CF8', '#BAE6FD'],
  nailong: ['#FACC15', '#FB923C', '#FEF08A', '#F472B6'],
  omnitrix: ['#4ADE80', '#22C55E', '#BBF7D0', '#38BDF8'],
  bikini: ['#FFE135', '#FB7185', '#38BDF8', '#4ADE80'],
  angry: ['#FF3B30', '#FF6B4A', '#DC2626', '#FBBF24'],
};

const BULB_COORDS = [
  { x: 64, y: 20, delay: '' },
  { x: 148, y: 31, delay: 'string-bulb-delay-1' },
  { x: 236, y: 35, delay: 'string-bulb-delay-2' },
  { x: 326, y: 30, delay: 'string-bulb-delay-3' },
  { x: 420, y: 20, delay: 'string-bulb-delay-1' },
  { x: 520, y: 15, delay: 'string-bulb-delay-2' },
  { x: 620, y: 21, delay: '' },
  { x: 720, y: 31, delay: 'string-bulb-delay-3' },
  { x: 820, y: 34, delay: 'string-bulb-delay-1' },
  { x: 920, y: 27, delay: '' },
  { x: 1020, y: 19, delay: 'string-bulb-delay-2' },
  { x: 1120, y: 18, delay: 'string-bulb-delay-1' },
  { x: 1216, y: 28, delay: 'string-bulb-delay-3' },
  { x: 1308, y: 34, delay: '' },
  { x: 1388, y: 25, delay: 'string-bulb-delay-2' },
];

export function FestiveBackdrop({
  snowEnabled,
  theme,
  brightness,
  customPalette,
}: FestiveBackdropProps) {
  const isDarkTheme =
    theme === 'aurora' ||
    theme === 'omnitrix' ||
    theme === 'angry' ||
    (theme === 'custom' && !!customPalette?.isDark);
  const palette =
    theme === 'custom' && customPalette
      ? customPalette.bulbs
      : BULB_PALETTES[theme === 'custom' ? 'classic' : theme];
  const haloOpacity = brightness === 'bright' ? 0.42 : brightness === 'normal' ? 0.2 : 0.1;
  const haloRadius = brightness === 'bright' ? 14 : brightness === 'normal' ? 10 : 7;

  // Lighter DOM snowflake count for smooth mobile performance
  const snowflakes = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${((i * 7.1 + 3.5) % 95).toFixed(1)}%`,
        size: 10 + (i % 4) * 3,
        duration: `${(12 + (i % 5) * 2.5).toFixed(1)}s`,
        delay: `-${((i * 2.1) % 14).toFixed(1)}s`,
        opacity: 0.34 + (i % 3) * 0.16,
      })),
    [],
  );

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {/* Theme-synced soft glow pool behind the central 3D tree */}
      <div
        className="absolute left-1/2 top-1/2 h-[72vh] w-[72vh] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle, var(--glow-inner) 0%, var(--glow-mid) 44%, var(--glow-outer) 74%)',
          transition: 'background 0.55s ease',
        }}
      />

      {/* Top themed Christmas string lights */}
      <svg
        viewBox="0 0 1440 56"
        preserveAspectRatio="none"
        className="absolute left-0 top-0 h-12 w-full sm:h-14"
      >
        <path
          d="M0,12 Q236,52 500,15 Q780,50 1060,17 Q1270,48 1440,14"
          fill="none"
          stroke="var(--wire-color)"
          strokeWidth="1.6"
        />
        {BULB_COORDS.map((bulb, idx) => {
          const color = palette[idx % 4];
          return (
            <g key={idx} className={`string-bulb ${bulb.delay}`}>
              <rect
                x={bulb.x - 2.6}
                y={bulb.y - 3.5}
                width="5.2"
                height="4.5"
                rx="1"
                fill={isDarkTheme ? '#9bd2c4' : '#2b4566'}
              />
              <circle
                cx={bulb.x}
                cy={bulb.y + 5.5}
                r={haloRadius}
                fill={color}
                opacity={haloOpacity}
                style={{ transition: 'opacity 0.35s ease, fill 0.45s ease' }}
              />
              <ellipse
                cx={bulb.x}
                cy={bulb.y + 5.5}
                rx="4.2"
                ry="5.6"
                fill={color}
                style={{ transition: 'fill 0.45s ease' }}
              />
              <ellipse
                cx={bulb.x - 1.3}
                cy={bulb.y + 3.8}
                rx="1.2"
                ry="1.9"
                fill="#ffffff"
                opacity="0.72"
              />
            </g>
          );
        })}
      </svg>

      {/* Delicate floating geometric code brackets in outer corners */}
      <span
        className="float-bracket font-code hidden select-none text-3xl font-semibold md:block"
        style={{
          position: 'absolute',
          left: '21%',
          top: '20%',
          color: palette[0],
          opacity: 0.3,
        }}
      >
        {'< />'}
      </span>
      <span
        className="float-bracket-slow font-code hidden select-none text-2xl font-semibold md:block"
        style={{
          position: 'absolute',
          right: '21.5%',
          top: '24%',
          color: palette[1],
          opacity: 0.28,
        }}
      >
        {'{ }'}
      </span>
      <span
        className="float-bracket-slow font-code hidden select-none text-2xl font-semibold lg:block"
        style={{
          position: 'absolute',
          left: '24%',
          bottom: '22%',
          color: palette[3],
          opacity: 0.28,
        }}
      >
        {'( )'}
      </span>
      <span
        className="float-bracket font-code hidden select-none text-2xl font-semibold lg:block"
        style={{
          position: 'absolute',
          right: '23.5%',
          bottom: '25%',
          color: palette[2],
          opacity: 0.34,
        }}
      >
        {'[ ]'}
      </span>

      {/* Gentle foreground ambient CSS snowflakes with smooth opacity fade */}
      <div
        className="absolute inset-0"
        style={{ opacity: snowEnabled ? 1 : 0, transition: 'opacity 0.55s ease' }}
      >
        {snowflakes.map((f) => (
          <span
            key={f.id}
            className="ui-snowflake"
            style={{
              left: f.left,
              fontSize: `${f.size}px`,
              animationDuration: f.duration,
              animationDelay: f.delay,
              color: isDarkTheme
                ? 'rgba(224, 242, 254, 0.85)'
                : f.id % 4 === 0
                  ? 'rgba(130, 178, 228, 0.65)'
                  : 'rgba(255, 255, 255, 0.92)',
              textShadow: isDarkTheme
                ? '0 0 8px rgba(125, 211, 252, 0.45)'
                : '0 0 6px rgba(155, 196, 238, 0.45)',
              opacity: f.opacity,
            }}
          >
            ❄
          </span>
        ))}
      </div>
    </div>
  );
}
