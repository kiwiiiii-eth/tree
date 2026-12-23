import type { CustomThemePalette, TopperKind } from '../scene/toppers';
import type { ThemeMode } from '../scene/treeScene';

export interface WishPreset {
  id: string;
  label: string;
  badge: string;
  text: string;
}

export interface WishMatch {
  id: 'wish_ring' | 'wish_car' | 'wish_wealth' | 'nailong' | 'omnitrix' | 'bikini';
  topper: Exclude<TopperKind, 'star' | 'custom'>;
  badge: string;
  label: string;
  theme: ThemeMode;
  palette: CustomThemePalette | null;
  lastIndex: number;
}

export interface WishMatchResult {
  primary: WishMatch | null;
  matches: WishMatch[];
}

export const WISH_PRESETS: WishPreset[] = [
  {
    id: 'rich_lady',
    label: '超級富婆',
    badge: '💍',
    text: '我要找一個不是80歲的超級富婆',
  },
  {
    id: 'porsche_718',
    label: '超跑 718',
    badge: '🏎️',
    text: '有一台超貴超跑 718',
  },
  {
    id: 'wealth_system',
    label: '萬倍返還',
    badge: '💰',
    text: '永遠一個財富系統，花錢萬倍返還',
  },
];

export const WISH_RING_PALETTE: CustomThemePalette = {
  bgTop: '#fff9fb',
  bgMid: '#fceaf0',
  bgBottom: '#f2d3dc',
  inkPrimary: '#47182b',
  inkSecondary: '#7c344f',
  inkMuted: '#a05d76',
  surface: 'rgba(255, 250, 252, 0.93)',
  surfaceSubtle: '#fae6ed',
  surfaceHover: '#f5d4e0',
  hairline: 'rgba(124, 52, 79, 0.14)',
  glowInner: 'rgba(255, 252, 254, 0.96)',
  glowMid: 'rgba(244, 143, 177, 0.34)',
  glowOuter: 'rgba(242, 211, 220, 0)',
  btnActiveBg: '#be185d',
  btnActiveFg: '#fff5f8',
  accentBg: '#fce7f3',
  accentFg: '#9d174d',
  wireColor: 'rgba(124, 52, 79, 0.18)',
  bulbs: ['#f472b6', '#fbbf24', '#fb7185', '#fde68a'],
  bulbsHex: [0xf472b6, 0xfbbf24, 0xfb7185, 0xfde68a],
  baublesHex: [0xf472b6, 0xfbbf24, 0xf43f5e, 0xfce7f3, 0xe8b4a0],
  fogHex: 0xfceaf0,
  haloInner: 'rgba(255, 255, 255, 0.95)',
  haloOuter: 'rgba(244, 114, 182, 0.45)',
  ringHex: 0xf472b6,
  garlandHex: 0xfbbf24,
  starLightHex: 0xfce7f3,
  snowHex: 0xffffff,
  treeTint: [1.06, 0.98, 1.02],
  isDark: false,
};

export const WISH_CAR_PALETTE: CustomThemePalette = {
  bgTop: '#0d1118',
  bgMid: '#18202c',
  bgBottom: '#232c3b',
  inkPrimary: '#f1f5f9',
  inkSecondary: '#cbd5e1',
  inkMuted: '#94a3b8',
  surface: 'rgba(18, 24, 34, 0.9)',
  surfaceSubtle: 'rgba(42, 52, 68, 0.78)',
  surfaceHover: 'rgba(58, 70, 90, 0.88)',
  hairline: 'rgba(226, 232, 240, 0.18)',
  glowInner: 'rgba(239, 68, 68, 0.28)',
  glowMid: 'rgba(148, 163, 184, 0.16)',
  glowOuter: 'rgba(35, 44, 59, 0)',
  btnActiveBg: '#ef4444',
  btnActiveFg: '#fff5f5',
  accentBg: 'rgba(239, 68, 68, 0.2)',
  accentFg: '#fca5a5',
  wireColor: 'rgba(226, 232, 240, 0.22)',
  bulbs: ['#ef4444', '#e2e8f0', '#38bdf8', '#f97316'],
  bulbsHex: [0xef4444, 0xe2e8f0, 0x38bdf8, 0xf97316],
  baublesHex: [0xef4444, 0xcbd5e1, 0x64748b, 0x38bdf8, 0xfef2f2],
  fogHex: 0x18202c,
  haloInner: 'rgba(255, 255, 255, 0.94)',
  haloOuter: 'rgba(239, 68, 68, 0.5)',
  ringHex: 0xef4444,
  garlandHex: 0xcbd5e1,
  starLightHex: 0xef4444,
  snowHex: 0xe2e8f0,
  treeTint: [0.95, 0.98, 1.04],
  isDark: true,
};

export const WISH_WEALTH_PALETTE: CustomThemePalette = {
  bgTop: '#061a14',
  bgMid: '#0b2e22',
  bgBottom: '#104431',
  inkPrimary: '#fef9e7',
  inkSecondary: '#d1fae5',
  inkMuted: '#86efac',
  surface: 'rgba(9, 32, 24, 0.9)',
  surfaceSubtle: 'rgba(20, 62, 46, 0.78)',
  surfaceHover: 'rgba(28, 82, 60, 0.88)',
  hairline: 'rgba(251, 191, 36, 0.24)',
  glowInner: 'rgba(251, 191, 36, 0.34)',
  glowMid: 'rgba(16, 185, 129, 0.2)',
  glowOuter: 'rgba(16, 68, 49, 0)',
  btnActiveBg: '#f59e0b',
  btnActiveFg: '#1f1300',
  accentBg: 'rgba(251, 191, 36, 0.22)',
  accentFg: '#fde68a',
  wireColor: 'rgba(253, 230, 138, 0.26)',
  bulbs: ['#fbbf24', '#34d399', '#fde047', '#f59e0b'],
  bulbsHex: [0xfbbf24, 0x34d399, 0xfde047, 0xf59e0b],
  baublesHex: [0xfbbf24, 0xf59e0b, 0x10b981, 0xfef08a, 0x34d399],
  fogHex: 0x0b2e22,
  haloInner: 'rgba(255, 251, 235, 0.95)',
  haloOuter: 'rgba(251, 191, 36, 0.5)',
  ringHex: 0xfbbf24,
  garlandHex: 0xfde047,
  starLightHex: 0xfbbf24,
  snowHex: 0xfef9c3,
  treeTint: [1.05, 1.06, 0.92],
  isDark: true,
};

interface WishRule {
  id: WishMatch['id'];
  topper: WishMatch['topper'];
  badge: string;
  label: string;
  theme: ThemeMode;
  palette: CustomThemePalette | null;
  keywords: string[];
}

const WISH_RULES: WishRule[] = [
  {
    id: 'wish_ring',
    topper: 'wish_ring',
    badge: '💍',
    label: '鑽戒皇冠',
    theme: 'custom',
    palette: WISH_RING_PALETTE,
    keywords: [
      '超級富婆',
      '富婆',
      '不是80歲',
      '不要80歲',
      '不要老',
      '別太老',
      '年輕富婆',
      '高富帥',
      '白富美',
      '女朋友',
      '男朋友',
      '女友',
      '男友',
      '對象',
      '脫單',
      '戀愛',
      '交往',
      '求婚',
      '結婚',
      '嫁',
      '娶',
      '真愛',
      '鑽戒',
      '皇冠',
      '另一半',
      '女神',
    ],
  },
  {
    id: 'wish_car',
    topper: 'wish_car',
    badge: '🏎️',
    label: '超跑 718',
    theme: 'custom',
    palette: WISH_CAR_PALETTE,
    keywords: [
      '超跑',
      '跑車',
      '718',
      'porsche',
      '保時捷',
      'boxster',
      'cayman',
      '法拉利',
      '藍寶堅尼',
      '豪車',
      '賽車',
      'gtr',
      '車子',
      '開車',
      '買車',
    ],
  },
  {
    id: 'wish_wealth',
    topper: 'wish_wealth',
    badge: '💰',
    label: '萬倍返還',
    theme: 'custom',
    palette: WISH_WEALTH_PALETTE,
    keywords: [
      '財富系統',
      '萬倍返還',
      '返還',
      '暴富',
      '發大財',
      '發財',
      '有錢',
      '賺大錢',
      '財富自由',
      '財富',
      '中樂透',
      '樂透',
      '彩券',
      '股票',
      '翻倍',
      '億萬',
      '千萬',
      '百萬',
      '現金',
      '加薪',
      '年終',
      '花錢',
      '錢',
    ],
  },
  {
    id: 'nailong',
    topper: 'nailong',
    badge: '🐉',
    label: '奶龍風格',
    theme: 'nailong',
    palette: null,
    keywords: ['奶龍', '小黃龍', '龍龍'],
  },
  {
    id: 'omnitrix',
    topper: 'omnitrix',
    badge: '⌚',
    label: '外星英雄',
    theme: 'omnitrix',
    palette: null,
    keywords: ['ben10', 'ben 10', '外星英雄', 'omnitrix', '外星手錶', '變身手錶'],
  },
  {
    id: 'bikini',
    topper: 'bikini',
    badge: '🧽',
    label: '比奇堡風',
    theme: 'bikini',
    palette: null,
    keywords: ['比奇堡', '海綿寶寶', '派大星', '章魚哥', '蟹老闆', '鳳梨屋'],
  },
];

function hasYouthfulRichCue(normalized: string): boolean {
  return (
    normalized.includes('不是80') ||
    normalized.includes('不要80') ||
    normalized.includes('不要老') ||
    normalized.includes('別太老') ||
    normalized.includes('年輕')
  );
}

/**
 * Matches wish text locally to tree-top 3D icons and harmonious background themes.
 * Returns all distinct matches sorted by last occurrence (most recently typed wins).
 */
export function matchWishToppers(text: string): WishMatchResult {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return { primary: null, matches: [] };

  const found: WishMatch[] = [];

  for (const rule of WISH_RULES) {
    let bestIdx = -1;
    for (const kw of rule.keywords) {
      const idx = normalized.lastIndexOf(kw.toLowerCase());
      if (idx > bestIdx) {
        bestIdx = idx;
      }
    }
    if (bestIdx >= 0) {
      let label = rule.label;
      if (rule.id === 'wish_ring') {
        label = hasYouthfulRichCue(normalized) ? '年輕富婆 · 鑽戒皇冠' : '鑽戒皇冠';
      }
      found.push({
        id: rule.id,
        topper: rule.topper,
        badge: rule.badge,
        label,
        theme: rule.theme,
        palette: rule.palette,
        lastIndex: bestIdx,
      });
    }
  }

  found.sort((a, b) => b.lastIndex - a.lastIndex);
  return {
    primary: found[0] ?? null,
    matches: found,
  };
}
