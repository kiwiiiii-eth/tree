export const BLIND_BOX_STORAGE_KEY = 'gesture-tree:blind-box-collection:v1';

export const BLIND_BOX_GIFTS = [
  {
    id: 'git-branch',
    index: 1,
    title: '永不衝突的 Git 分支',
    blessing: '祝你每一次 merge，都剛剛好。',
    tag: 'CODE & CHEER',
    accent: '#4285F4',
    accentSoft: '#E8F1FE',
  },
  {
    id: 'vanishing-bug',
    index: 2,
    title: '自動消失的 Bug',
    blessing: '今天的錯誤，明天自己請假。',
    tag: 'ZERO ERROR',
    accent: '#34A853',
    accentSoft: '#E6F4EA',
  },
  {
    id: 'deploy-bell',
    index: 3,
    title: '一次就過的部署鈴鐺',
    blessing: '願每次發布，都亮起綠燈。',
    tag: 'SHIP IT',
    accent: '#FBBC04',
    accentSoft: '#FEF7E0',
  },
  {
    id: 'inspiration-candy',
    index: 4,
    title: '靈感補充糖果',
    blessing: '卡住的時候，先補一點甜。',
    tag: 'SWEET IDEA',
    accent: '#EA4335',
    accentSoft: '#FCE8E6',
  },
  {
    id: 'no-overtime-sock',
    index: 5,
    title: '自動拒絕加班襪',
    blessing: '所有「方便嗎」，都變成「明年再說」。',
    tag: 'OFF DUTY',
    accent: '#EA4335',
    accentSoft: '#FCE8E6',
  },
  {
    id: 'infinite-cocoa',
    index: 6,
    title: '無限續杯熱可可',
    blessing: '給每一個還在努力的深夜。',
    tag: 'WARM NIGHT',
    accent: '#8D5524',
    accentSoft: '#F6ECE2',
  },
  {
    id: 'lucky-star',
    index: 7,
    title: '聖誕幸運星',
    blessing: '願你的下一個點子，比想像中更閃亮。',
    tag: 'SHINE BRIGHT',
    accent: '#FBBC04',
    accentSoft: '#FEF7E0',
  },
];

export const BLIND_BOX_WISH_PRESETS = [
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

const VALID_IDS = new Set(BLIND_BOX_GIFTS.map((g) => g.id));
const VALID_ARTWORK_IDS = new Set([
  ...BLIND_BOX_GIFTS.map((g) => g.id),
  'wish-ring',
  'wish-car',
  'wish-wealth',
  'wish-nailong',
]);
const MAX_CUSTOM_WISHES = 20;

export function getGiftArtworkId(gift) {
  if (gift?.artworkId && VALID_ARTWORK_IDS.has(gift.artworkId)) return gift.artworkId;
  if (gift?.id && VALID_ARTWORK_IDS.has(gift.id)) return gift.id;
  return 'lucky-star';
}

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function sanitizeCustomWish(raw, fallbackIndex) {
  if (!raw || typeof raw !== 'object') return null;
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : `wish-${fallbackIndex}`;
  const artworkId =
    typeof raw.artworkId === 'string' && VALID_ARTWORK_IDS.has(raw.artworkId)
      ? raw.artworkId
      : 'lucky-star';
  return {
    id,
    artworkId,
    index: typeof raw.index === 'number' && Number.isFinite(raw.index) ? raw.index : fallbackIndex,
    title: title.slice(0, 120),
    blessing: typeof raw.blessing === 'string' ? raw.blessing.slice(0, 120) : '願你的聖誕願望加速實現！',
    tag: typeof raw.tag === 'string' ? raw.tag.slice(0, 32) : 'WISH EDITION',
    accent: typeof raw.accent === 'string' ? raw.accent : '#4285F4',
    accentSoft: typeof raw.accentSoft === 'string' ? raw.accentSoft : '#E8F1FE',
    isCustom: true,
    wishText: typeof raw.wishText === 'string' ? raw.wishText : title,
  };
}

export function loadCollection(storage) {
  const store = storage === undefined ? getStorage() : storage;
  if (!store) return { collectedIds: [], openCount: 0, lastOpenedId: null, customWishes: [] };
  try {
    const raw = store.getItem(BLIND_BOX_STORAGE_KEY);
    if (!raw) return { collectedIds: [], openCount: 0, lastOpenedId: null, customWishes: [] };
    const parsed = JSON.parse(raw);
    const collectedIds = Array.isArray(parsed.collectedIds)
      ? Array.from(new Set(parsed.collectedIds.filter((id) => typeof id === 'string' && VALID_IDS.has(id))))
      : [];
    const openCount =
      typeof parsed.openCount === 'number' && Number.isFinite(parsed.openCount) && parsed.openCount >= 0
        ? Math.floor(parsed.openCount)
        : collectedIds.length;
    const lastOpenedId = typeof parsed.lastOpenedId === 'string' ? parsed.lastOpenedId : null;
    const customWishes = Array.isArray(parsed.customWishes)
      ? parsed.customWishes
          .map((item, idx) => sanitizeCustomWish(item, idx + 1))
          .filter((item) => item !== null)
          .slice(0, MAX_CUSTOM_WISHES)
      : [];
    return { collectedIds, openCount, lastOpenedId, customWishes };
  } catch {
    return { collectedIds: [], openCount: 0, lastOpenedId: null, customWishes: [] };
  }
}

export function saveCollection(collection, storage) {
  const store = storage === undefined ? getStorage() : storage;
  if (!store) return;
  try {
    store.setItem(BLIND_BOX_STORAGE_KEY, JSON.stringify(collection));
  } catch {
    // Ignore quota errors
  }
}

export function resolveWishBlindBoxGift(wishText) {
  const clean = String(wishText ?? '').trim();
  const normalized = clean.toLowerCase();

  const rules = [
    {
      artworkId: 'wish-wealth',
      tag: 'WEALTH ×10000',
      accent: '#D97706',
      accentSoft: '#FEF3C7',
      blessing: '系統已綁定：每一筆花費自動觸發萬倍返還！',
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
      artworkId: 'wish-car',
      tag: 'SUPERCAR 718',
      accent: '#DC2626',
      accentSoft: '#FEE2E2',
      blessing: '願你早日手握 718 鑰匙，踩下油門就是自由！',
      keywords: [
        '718',
        '超跑',
        '跑車',
        'porsche',
        '保時捷',
        'boxster',
        'cayman',
        '法拉利',
        '藍寶堅尼',
        '豪車',
        '賽車',
        'gtr',
        '買車',
        '車子',
        '開車',
      ],
    },
    {
      artworkId: 'wish-ring',
      tag: 'TRUE LOVE',
      accent: '#DB2777',
      accentSoft: '#FCE7F3',
      blessing: '願你遇見對的人，幸福與驚喜一起到位！',
      keywords: [
        '超級富婆',
        '富婆',
        '不是80歲',
        '不要80歲',
        '不要老',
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
        '另一半',
        '女神',
      ],
    },
    {
      artworkId: 'wish-nailong',
      tag: 'CUTE DRAGON',
      accent: '#D97706',
      accentSoft: '#FEF9C3',
      blessing: '小奶龍帶著滿滿好運與快樂降臨你的聖誕夜！',
      keywords: ['奶龍', '小黃龍', '龍龍'],
    },
    {
      artworkId: 'no-overtime-sock',
      tag: 'OFF DUTY',
      accent: '#EA4335',
      accentSoft: '#FCE8E6',
      blessing: '所有「方便嗎」都自動轉接給明天，安心放假吧！',
      keywords: ['不加班', '拒絕加班', '下班', '準時下班', '放假', '休假', '睡覺', '睡飽'],
    },
    {
      artworkId: 'deploy-bell',
      tag: 'ALL GREEN',
      accent: '#D97706',
      accentSoft: '#FEF7E0',
      blessing: '願你的每一次出發與發布，都亮起最閃亮的綠燈！',
      keywords: ['部署', '上線', '過關', '考試', 'all pass', '順利'],
    },
    {
      artworkId: 'vanishing-bug',
      tag: 'ZERO BUG',
      accent: '#34A853',
      accentSoft: '#E6F4EA',
      blessing: '所有麻煩與錯誤，明天都自動請假消失！',
      keywords: ['bug', '錯誤', '臭蟲', '修好'],
    },
    {
      artworkId: 'git-branch',
      tag: 'CLEAN MERGE',
      accent: '#4285F4',
      accentSoft: '#E8F1FE',
      blessing: '祝你每一次合作與 merge，都像魔法一樣剛剛好。',
      keywords: ['git', 'merge', '程式碼', '程式', 'code', '開發'],
    },
    {
      artworkId: 'infinite-cocoa',
      tag: 'WARM NIGHT',
      accent: '#8D5524',
      accentSoft: '#F6ECE2',
      blessing: '敬每一個閃閃發光的夜晚，溫暖永遠無限續杯。',
      keywords: ['可可', '咖啡', '奶茶', '喝', '暖', '保暖'],
    },
    {
      artworkId: 'inspiration-candy',
      tag: 'SWEET IDEA',
      accent: '#EA4335',
      accentSoft: '#FCE8E6',
      blessing: '願你的生活永遠充滿靈感與剛剛好的甜。',
      keywords: ['糖果', '靈感', '創意', '甜', '甜點'],
    },
  ];

  let bestRule = null;
  let bestIdx = -1;
  for (const rule of rules) {
    for (const kw of rule.keywords) {
      const idx = normalized.lastIndexOf(kw.toLowerCase());
      if (idx > bestIdx) {
        bestIdx = idx;
        bestRule = rule;
      }
    }
  }

  const chosen = bestRule ?? {
    artworkId: 'lucky-star',
    tag: 'WISH STAR',
    accent: '#4285F4',
    accentSoft: '#E8F1FE',
    blessing: '願你寫下的每個心願，都在這個聖誕節實現！',
    keywords: [],
  };

  let blessing = chosen.blessing;
  if (chosen.artworkId === 'wish-ring') {
    const isYouthfulRich =
      normalized.includes('不是80') ||
      normalized.includes('不要80') ||
      normalized.includes('不要老') ||
      normalized.includes('年輕');
    if (isYouthfulRich) {
      blessing = '願你遇見年輕又寵你的神仙富婆，愛情財富雙豐收！';
    }
  }

  const slug = Array.from(clean)
    .slice(0, 12)
    .map((ch) => ch.codePointAt(0)?.toString(36) ?? '')
    .join('');

  return {
    id: `wish-${chosen.artworkId}-${slug || 'custom'}`,
    artworkId: chosen.artworkId,
    index: 0,
    title: clean || '聖誕許願驚喜卡',
    blessing,
    tag: chosen.tag,
    accent: chosen.accent,
    accentSoft: chosen.accentSoft,
    isCustom: true,
    wishText: clean,
  };
}

export function recordCustomWishOpen(current, gift, storage) {
  const existing = current.customWishes ?? [];
  const deduped = existing.filter((g) => g.wishText !== gift.wishText);
  const numberedGift = { ...gift, index: deduped.length + 1 };
  const nextCustom = [numberedGift, ...deduped].slice(0, MAX_CUSTOM_WISHES);
  const next = {
    collectedIds: [...current.collectedIds],
    openCount: current.openCount + 1,
    lastOpenedId: numberedGift.id,
    customWishes: nextCustom,
  };
  saveCollection(next, storage);
  return next;
}

export function removeCustomWish(current, wishId, storage) {
  const nextCustom = (current.customWishes ?? []).filter((g) => g.id !== wishId);
  const next = { ...current, customWishes: nextCustom };
  saveCollection(next, storage);
  return next;
}

export function pickNextGift(collectedIds, rng = Math.random) {
  const collectedSet = new Set(collectedIds);
  const uncollected = BLIND_BOX_GIFTS.filter((g) => !collectedSet.has(g.id));
  const pool = uncollected.length > 0 ? uncollected : BLIND_BOX_GIFTS;
  const rawIdx = Math.floor(rng() * pool.length);
  const safeIdx = Math.max(0, Math.min(pool.length - 1, rawIdx));
  const gift = pool[safeIdx];
  const isNew = !collectedSet.has(gift.id);
  const completedSetNow = isNew && uncollected.length === 1;
  return { gift, isNew, completedSetNow };
}

export function recordGiftOpen(current, giftId, storage) {
  const nextCollected = current.collectedIds.includes(giftId)
    ? [...current.collectedIds]
    : [...current.collectedIds, giftId];
  const next = {
    collectedIds: nextCollected,
    openCount: current.openCount + 1,
    lastOpenedId: giftId,
    customWishes: current.customWishes ?? [],
  };
  saveCollection(next, storage);
  return next;
}

export function getGiftSvgMarkup(id, className = 'gift-art-svg') {
  switch (id) {
    case 'git-branch':
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><path d="M40 96 L40 24" stroke="#4285F4" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M40 80 C70 76 86 64 86 48 C86 32 68 28 40 26" stroke="#34A853" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="40" cy="92" r="11" fill="#fff" stroke="#4285F4" stroke-width="5.5"/><circle cx="40" cy="60" r="11" fill="#fff" stroke="#FBBC04" stroke-width="5.5"/><circle cx="86" cy="48" r="11" fill="#34A853" stroke="#fff" stroke-width="3.5"/><path d="M81 48 L85 52 L92 44" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="40" cy="26" r="11" fill="#fff" stroke="#EA4335" stroke-width="5.5"/></svg>`;
    case 'vanishing-bug':
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><path d="M36 52 L20 48 M84 52 L100 48 M35 68 L18 65 M85 68 L102 65 M38 84 L22 81 M82 84 L98 81 M48 34 L38 18 M72 34 L82 18" stroke="#14532D" stroke-width="5" stroke-linecap="round"/><ellipse cx="60" cy="66" rx="26" ry="33" fill="#34A853"/><path d="M43 42 A17 17 0 0 1 77 42 Z" fill="#166534"/><circle cx="53" cy="36" r="3.5" fill="#fff"/><circle cx="67" cy="36" r="3.5" fill="#fff"/><rect x="88" y="20" width="9" height="9" rx="2" fill="#FBBC04"/><rect x="98" y="34" width="7" height="7" rx="2" fill="#4285F4"/><rect x="18" y="26" width="8" height="8" rx="2" fill="#EA4335"/></svg>`;
    case 'deploy-bell':
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><circle cx="60" cy="92" r="10" fill="#F59E0B"/><path d="M60 22 C34 22 30 56 20 84 L100 84 C90 56 86 22 60 22 Z" fill="#FBBC04"/><circle cx="60" cy="58" r="10" fill="#34A853"/><circle cx="57" cy="55" r="3.2" fill="#BBF7D0"/><ellipse cx="48" cy="24" rx="11" ry="7" transform="rotate(-18 48 24)" fill="#EA4335"/><ellipse cx="72" cy="24" rx="11" ry="7" transform="rotate(18 72 24)" fill="#EA4335"/><circle cx="60" cy="25" r="5.5" fill="#B91C1C"/></svg>`;
    case 'inspiration-candy':
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><g transform="rotate(-12 60 60)"><path d="M50 96 L50 42 A19 19 0 0 1 88 42" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round"/><path d="M50 96 L50 42 A19 19 0 0 1 88 42" fill="none" stroke="#EA4335" stroke-width="16" stroke-dasharray="10 12" stroke-linecap="round"/></g><path d="M26 26 Q26 36 36 36 Q26 36 26 46 Q26 36 16 36 Q26 36 26 26 Z" fill="#FBBC04"/><path d="M96 64 Q96 72 104 72 Q96 72 96 80 Q96 72 88 72 Q96 72 96 64 Z" fill="#4285F4"/><circle cx="88" cy="24" r="5" fill="#34A853"/></svg>`;
    case 'no-overtime-sock':
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><rect x="38" y="30" width="36" height="58" rx="14" fill="#EA4335"/><ellipse cx="74" cy="84" rx="26" ry="17" fill="#EA4335"/><circle cx="88" cy="84" r="8" fill="#FBBC04"/><rect x="33" y="18" width="46" height="19" rx="9" fill="#fff" stroke="#E2E8F0" stroke-width="3"/><rect x="40" y="48" width="32" height="16" rx="8" fill="#34A853"/><text x="56" y="60" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="800">OFF</text></svg>`;
    case 'infinite-cocoa':
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><path d="M84 56 A15 15 0 0 1 84 86" fill="none" stroke="#4285F4" stroke-width="8" stroke-linecap="round"/><path d="M44 36 C38 26 50 20 44 12 M60 36 C54 26 66 20 60 12 M76 36 C70 26 82 20 76 12" fill="none" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/><rect x="28" y="44" width="60" height="54" rx="14" fill="#4285F4"/><ellipse cx="58" cy="48" rx="26" ry="7.5" fill="#6B3E26"/><rect x="42" y="41" width="12" height="9" rx="3" fill="#fff"/><rect x="60" y="42" width="12" height="9" rx="3" fill="#fff"/><circle cx="51" cy="74" r="7" fill="none" stroke="#FBBC04" stroke-width="4"/><circle cx="65" cy="74" r="7" fill="none" stroke="#FBBC04" stroke-width="4"/></svg>`;
    case 'wish-ring':
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><circle cx="60" cy="70" r="24" fill="none" stroke="#F4A9A8" stroke-width="10"/><path d="M43 52 A24 24 0 0 1 77 52" fill="none" stroke="#FBBF24" stroke-width="4"/><polygon points="60,14 78,32 60,48 42,32" fill="#E0F2FE" stroke="#38BDF8" stroke-width="2.8" stroke-linejoin="round"/><polygon points="60,22 69,32 60,40 51,32" fill="#F472B6"/><path d="M26 24 Q26 32 34 32 Q26 32 26 40 Q26 32 18 32 Q26 32 26 24 Z" fill="#FBBC04"/><path d="M94 34 Q94 40 100 40 Q94 40 94 46 Q94 40 88 40 Q94 40 94 34 Z" fill="#F472B6"/></svg>`;
    case 'wish-car':
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><path d="M14 66 L17 52 Q28 40 48 36 Q66 35 80 48 Q100 52 108 62 L106 72 L14 72 Z" fill="#E2E8F0" stroke="#475569" stroke-width="2.5" stroke-linejoin="round"/><path d="M38 49 Q49 39 66 40 L76 49 Z" fill="#0F172A"/><rect x="16" y="59" width="90" height="4.5" rx="2" fill="#EF4444"/><rect x="10" y="44" width="18" height="4.5" rx="2" fill="#EF4444"/><rect x="18" y="48" width="4" height="8" fill="#334155"/><circle cx="34" cy="72" r="11" fill="#111827"/><circle cx="34" cy="72" r="5.5" fill="#CBD5E1"/><circle cx="88" cy="72" r="11" fill="#111827"/><circle cx="88" cy="72" r="5.5" fill="#CBD5E1"/><rect x="34" y="88" width="52" height="20" rx="6" fill="#0F172A" stroke="#EF4444" stroke-width="2.5"/><text x="60" y="102" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="900" font-family="ui-monospace, Menlo, monospace">718</text></svg>`;
    case 'wish-wealth':
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><circle cx="60" cy="52" r="38" fill="rgba(251, 191, 36, 0.24)"/><circle cx="60" cy="52" r="31" fill="#FBBF24" stroke="#FEF08A" stroke-width="3.5"/><circle cx="60" cy="52" r="22" fill="#064E3B" stroke="#34D399" stroke-width="2.5"/><text x="60" y="61" text-anchor="middle" fill="#FDE047" font-size="27" font-weight="900">¥</text><rect x="24" y="82" width="72" height="22" rx="7" fill="#064E3B" stroke="#FBBF24" stroke-width="2.5"/><text x="60" y="97" text-anchor="middle" fill="#FEF08A" font-size="12.5" font-weight="900" font-family="ui-monospace, Menlo, monospace">×10000</text></svg>`;
    case 'wish-nailong':
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><path d="M44 36 L50 18 L56 36 Z M76 36 L70 18 L64 36 Z" fill="#FFEFC1"/><circle cx="60" cy="64" r="32" fill="#FFD53D"/><ellipse cx="60" cy="76" rx="20" ry="13" fill="#FFF5CF"/><circle cx="48" cy="56" r="5" fill="#1E1812"/><circle cx="72" cy="56" r="5" fill="#1E1812"/><ellipse cx="40" cy="67" rx="6" ry="3.5" fill="#FF8B7B" opacity="0.85"/><ellipse cx="80" cy="67" rx="6" ry="3.5" fill="#FF8B7B" opacity="0.85"/></svg>`;
    default:
      return `<svg viewBox="0 0 120 120" class="${className}" aria-hidden="true"><circle cx="60" cy="60" r="44" fill="rgba(251, 188, 4, 0.2)"/><path d="M60 18 L71 45 L100 47 L78 66 L85 95 L60 79 L35 95 L42 66 L20 47 L49 45 Z" fill="#FBBC04" stroke="#D97706" stroke-width="3.5" stroke-linejoin="round"/><circle cx="22" cy="30" r="5.5" fill="#4285F4"/><circle cx="98" cy="32" r="5" fill="#EA4335"/><circle cx="24" cy="90" r="5" fill="#34A853"/><circle cx="96" cy="88" r="5" fill="#4285F4"/></svg>`;
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawGiftArtwork(ctx, id, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (id === 'git-branch') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#4285F4';
    ctx.beginPath();
    ctx.moveTo(-48, 74);
    ctx.lineTo(-48, -74);
    ctx.stroke();

    ctx.strokeStyle = '#34A853';
    ctx.beginPath();
    ctx.moveTo(-48, 42);
    ctx.bezierCurveTo(10, 36, 52, 16, 52, -16);
    ctx.bezierCurveTo(52, -46, 12, -56, -48, -60);
    ctx.stroke();

    const nodes = [
      { x: -48, y: 66, c: '#4285F4' },
      { x: -48, y: 6, c: '#FBBC04' },
      { x: 52, y: -14, c: '#34A853' },
      { x: -48, y: -62, c: '#EA4335' },
    ];
    for (const n of nodes) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(n.x, n.y, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = n.c;
      ctx.lineWidth = 9;
      ctx.stroke();
    }
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(43, -14);
    ctx.lineTo(50, -7);
    ctx.lineTo(63, -22);
    ctx.stroke();
  } else if (id === 'vanishing-bug') {
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    for (const y of [-14, 16, 46]) {
      ctx.beginPath();
      ctx.moveTo(-42, y);
      ctx.lineTo(-70, y - 6);
      ctx.moveTo(42, y);
      ctx.lineTo(70, y - 6);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-22, -46);
    ctx.lineTo(-42, -74);
    ctx.moveTo(22, -46);
    ctx.lineTo(42, -74);
    ctx.stroke();

    ctx.fillStyle = '#34A853';
    ctx.beginPath();
    ctx.ellipse(0, 14, 46, 58, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.arc(0, -34, 30, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-11, -40, 6, 0, Math.PI * 2);
    ctx.arc(11, -40, 6, 0, Math.PI * 2);
    ctx.fill();

    for (const p of [
      { x: 64, y: -56, c: '#FBBC04', s: 12 },
      { x: 82, y: -32, c: '#4285F4', s: 9 },
      { x: -72, y: -44, c: '#EA4335', s: 10 },
      { x: 46, y: -78, c: '#34A853', s: 8 },
    ]) {
      ctx.fillStyle = p.c;
      drawRoundedRect(ctx, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s, 3);
      ctx.fill();
    }
  } else if (id === 'deploy-bell') {
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(0, 56, 16, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createLinearGradient(-50, -60, 50, 50);
    grad.addColorStop(0, '#FFE066');
    grad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.bezierCurveTo(-48, -62, -52, -4, -68, 42);
    ctx.lineTo(68, 42);
    ctx.bezierCurveTo(52, -4, 48, -62, 0, -62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#34A853';
    ctx.beginPath();
    ctx.arc(0, -2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#BBF7D0';
    ctx.beginPath();
    ctx.arc(-4, -6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EA4335';
    ctx.beginPath();
    ctx.ellipse(-20, -62, 18, 11, -0.3, 0, Math.PI * 2);
    ctx.ellipse(20, -62, 18, 11, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.arc(0, -60, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'inspiration-candy') {
    ctx.save();
    ctx.rotate(-0.22);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(-14, 72);
    ctx.lineTo(-14, -28);
    ctx.arc(20, -28, 34, Math.PI, 0, false);
    ctx.stroke();
    ctx.strokeStyle = '#EA4335';
    ctx.setLineDash([18, 22]);
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.moveTo(-14, 72);
    ctx.lineTo(-14, -28);
    ctx.arc(20, -28, 34, Math.PI, 0, false);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    for (const s of [
      { x: -64, y: -48, c: '#FBBC04', r: 16 },
      { x: 66, y: 20, c: '#4285F4', r: 13 },
      { x: 52, y: -64, c: '#34A853', r: 11 },
    ]) {
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - s.r);
      ctx.quadraticCurveTo(s.x, s.y, s.x + s.r, s.y);
      ctx.quadraticCurveTo(s.x, s.y, s.x, s.y + s.r);
      ctx.quadraticCurveTo(s.x, s.y, s.x - s.r, s.y);
      ctx.quadraticCurveTo(s.x, s.y, s.x, s.y - s.r);
      ctx.fill();
    }
  } else if (id === 'no-overtime-sock') {
    ctx.fillStyle = '#EA4335';
    drawRoundedRect(ctx, -38, -56, 60, 108, 22);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(22, 42, 46, 30, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, -46, -74, 76, 32, 14);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#34A853';
    drawRoundedRect(ctx, -28, -22, 56, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OFF', 0, -9);
    ctx.fillStyle = '#FBBC04';
    ctx.beginPath();
    ctx.arc(44, 42, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'infinite-cocoa') {
    ctx.strokeStyle = '#4285F4';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(46, 18, 28, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const sx of [-24, 0, 24]) {
      ctx.beginPath();
      ctx.moveTo(sx, -34);
      ctx.bezierCurveTo(sx - 10, -52, sx + 10, -64, sx, -80);
      ctx.stroke();
    }
    ctx.fillStyle = '#4285F4';
    drawRoundedRect(ctx, -56, -24, 106, 94, 24);
    ctx.fill();
    ctx.fillStyle = '#6B3E26';
    ctx.beginPath();
    ctx.ellipse(-3, -18, 48, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, -26, -28, 20, 14, 5);
    ctx.fill();
    drawRoundedRect(ctx, 2, -26, 20, 14, 5);
    ctx.fill();
    ctx.strokeStyle = '#FBBC04';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(-18, 26, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(10, 26, 12, 0, Math.PI * 2);
    ctx.stroke();
  } else if (id === 'wish-ring') {
    ctx.strokeStyle = '#F4A9A8';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(0, 18, 42, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 18, 42, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(30, -40);
    ctx.lineTo(0, -16);
    ctx.lineTo(-30, -40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(14, -40);
    ctx.lineTo(0, -28);
    ctx.lineTo(-14, -40);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FBBC04';
    for (const [sx, sy, sr] of [[-58, -46, 10], [56, -34, 9], [46, 56, 7]]) {
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr);
      ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + sr);
      ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - sr);
      ctx.fill();
    }
  } else if (id === 'wish-car') {
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(-80, 16);
    ctx.lineTo(-76, -4);
    ctx.quadraticCurveTo(-56, -24, -22, -32);
    ctx.quadraticCurveTo(10, -34, 34, -12);
    ctx.quadraticCurveTo(70, -6, 82, 10);
    ctx.lineTo(80, 22);
    ctx.lineTo(-80, 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-36, -10);
    ctx.quadraticCurveTo(-18, -28, 12, -26);
    ctx.lineTo(30, -10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#EF4444';
    drawRoundedRect(ctx, -78, 2, 156, 7, 3);
    ctx.fill();
    drawRoundedRect(ctx, -84, -20, 26, 7, 3);
    ctx.fill();
    ctx.fillRect(-72, -13, 6, 12);

    for (const wx of [-48, 48]) {
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(wx, 24, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.arc(wx, 24, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    drawRoundedRect(ctx, -40, 48, 80, 32, 10);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 20px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('718', 0, 65);
  } else if (id === 'wish-wealth') {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.beginPath();
    ctx.arc(0, -8, 66, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(-16, -24, 8, 0, -8, 56);
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.6, '#FBBF24');
    grad.addColorStop(1, '#B45309');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -8, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#064E3B';
    ctx.beginPath();
    ctx.arc(0, -8, 39, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#FDE047';
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('¥', 0, -6);

    drawRoundedRect(ctx, -56, 38, 112, 34, 12);
    ctx.fillStyle = '#064E3B';
    ctx.fill();
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 20px ui-monospace, Menlo, monospace';
    ctx.fillText('×10000', 0, 56);
  } else if (id === 'wish-nailong') {
    ctx.fillStyle = '#FFD53D';
    ctx.beginPath();
    ctx.arc(0, 6, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF5CF';
    ctx.beginPath();
    ctx.ellipse(0, 24, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFEFC1';
    ctx.beginPath();
    ctx.moveTo(-22, -36);
    ctx.lineTo(-10, -60);
    ctx.lineTo(-4, -34);
    ctx.closePath();
    ctx.moveTo(22, -36);
    ctx.lineTo(10, -60);
    ctx.lineTo(4, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1E1812';
    ctx.beginPath();
    ctx.arc(-16, -2, 7, 0, Math.PI * 2);
    ctx.arc(16, -2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF8B7B';
    ctx.beginPath();
    ctx.ellipse(-28, 14, 9, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(28, 14, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(251, 188, 4, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createLinearGradient(-40, -60, 40, 60);
    grad.addColorStop(0, '#FFF1A8');
    grad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 68 : 30;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    for (const d of [
      { x: -66, y: -44, c: '#4285F4' },
      { x: 68, y: -38, c: '#EA4335' },
      { x: -62, y: 50, c: '#34A853' },
      { x: 60, y: 52, c: '#4285F4' },
    ]) {
      ctx.fillStyle = d.c;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export async function generateGiftCardPng(gift, collectedCount, totalCount = BLIND_BOX_GIFTS.length) {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(0.55, '#F0F6FD');
  bg.addColorStop(1, '#DBEAF8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  drawRoundedRect(ctx, 56, 56, width - 112, height - 112, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(16, 35, 61, 0.1)';
  ctx.lineWidth = 4;
  ctx.stroke();

  const gdgColors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  const segW = (width - 112) / 4;
  ctx.save();
  drawRoundedRect(ctx, 56, 56, width - 112, height - 112, 48);
  ctx.clip();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = gdgColors[i];
    ctx.fillRect(56 + i * segW, 56, segW + 2, 20);
  }
  ctx.restore();

  ctx.font = '700 42px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = 'rgba(66, 133, 244, 0.22)';
  ctx.textAlign = 'left';
  ctx.fillText('< />', 110, 178);
  ctx.fillStyle = 'rgba(234, 67, 53, 0.2)';
  ctx.textAlign = 'right';
  ctx.fillText('{ }', width - 110, 178);
  ctx.fillStyle = 'rgba(52, 168, 83, 0.22)';
  ctx.textAlign = 'left';
  ctx.fillText('( )', 110, height - 135);
  ctx.fillStyle = 'rgba(251, 188, 4, 0.34)';
  ctx.textAlign = 'right';
  ctx.fillText('[ ]', width - 110, height - 135);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#355070';
  ctx.font = '700 28px "Noto Sans TC", "PingFang TC", sans-serif';
  ctx.fillText(
    gift.isCustom ? '聖誕許願盲盒 · 專屬願望卡' : `聖誕驚喜盲盒 · 第 0${gift.index} 號`,
    width / 2,
    186,
  );

  ctx.font = '700 24px ui-monospace, Menlo, monospace';
  const badgeW = 300;
  drawRoundedRect(ctx, (width - badgeW) / 2, 218, badgeW, 48, 24);
  ctx.fillStyle = gift.accentSoft;
  ctx.fill();
  ctx.fillStyle = gift.accent;
  ctx.textBaseline = 'middle';
  ctx.fillText(gift.tag, width / 2, 243);

  ctx.fillStyle = gift.accentSoft;
  ctx.beginPath();
  ctx.arc(width / 2, 540, 210, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `${gift.accent}44`;
  ctx.lineWidth = 6;
  ctx.setLineDash([14, 14]);
  ctx.beginPath();
  ctx.arc(width / 2, 540, 232, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  drawGiftArtwork(ctx, getGiftArtworkId(gift), width / 2, 540, 1.9);

  const wrapTextLines = (text, maxWidth, maxLines) => {
    const chars = Array.from(String(text ?? ''));
    const lines = [];
    let current = '';
    for (const ch of chars) {
      if (ch === '\n') {
        if (current) lines.push(current);
        current = '';
        continue;
      }
      const next = current + ch;
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current);
        current = ch;
        if (lines.length >= maxLines - 1) break;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    return lines.slice(0, maxLines);
  };

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#10233D';
  const titleFontSize = Array.from(gift.title).length > 14 ? 46 : 58;
  ctx.font = `800 ${titleFontSize}px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;
  const titleLines = wrapTextLines(gift.title, width - 220, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, width / 2, 868 + i * (titleFontSize + 14));
  });

  ctx.fillStyle = '#355070';
  ctx.font = '500 34px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  const blessStartY = 868 + titleLines.length * (titleFontSize + 14) + 26;
  const blessLines = wrapTextLines(gift.blessing, width - 220, 2);
  blessLines.forEach((line, i) => {
    ctx.fillText(line, width / 2, blessStartY + i * 48);
  });

  ctx.strokeStyle = 'rgba(16, 35, 61, 0.1)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(220, 1080);
  ctx.lineTo(width - 220, 1080);
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = gdgColors[i];
    ctx.beginPath();
    ctx.arc(width / 2 - 42 + i * 28, 1080, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#5A7496';
  ctx.font = '700 28px "Noto Sans TC", sans-serif';
  ctx.fillText('Gesture Tree｜掌心聖誕', width / 2, 1152);
  ctx.font = '600 24px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#64748B';
  ctx.fillText(`COLLECTION ${collectedCount}/${totalCount} · MERRY CHRISTMAS`, width / 2, 1200);

  return canvas.toDataURL('image/png');
}
