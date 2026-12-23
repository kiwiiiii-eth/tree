export const MAX_WISH_LENGTH = 60;
const WISH_STORAGE_KEY = 'gesture-tree-wish-v1';

export function countChars(text) {
  return Array.from(text).length;
}

export function clampWishText(text) {
  return Array.from(text).slice(0, MAX_WISH_LENGTH).join('');
}

export function loadSavedWish() {
  try {
    const raw = window.localStorage.getItem(WISH_STORAGE_KEY);
    return raw ? clampWishText(raw) : '';
  } catch {
    return '';
  }
}

export function saveWish(wish) {
  try {
    const clean = clampWishText(wish.trim());
    if (clean) window.localStorage.setItem(WISH_STORAGE_KEY, clean);
    else window.localStorage.removeItem(WISH_STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}

const CARD_PALETTES = {
  classic: {
    bgTop: '#ffffff', bgMid: '#eef5fd', bgBot: '#d6e7f7',
    inkMain: '#10233d', inkSub: '#355070', inkMuted: '#5a7496',
    wire: 'rgba(16, 35, 61, 0.2)',
    bulbs: ['#4285F4', '#EA4335', '#FBBC04', '#34A853'],
    glowInner: 'rgba(255, 255, 255, 0.96)', glowOuter: 'rgba(214, 231, 247, 0)',
    cardBorder: 'rgba(16, 35, 61, 0.08)',
    wishBg: 'rgba(255, 255, 255, 0.86)', wishBorder: 'rgba(66, 133, 244, 0.2)',
    flakeColor: 'rgba(255, 255, 255, 0.92)',
  },
  champagne: {
    bgTop: '#fffdf8', bgMid: '#f7efe0', bgBot: '#e8d7bb',
    inkMain: '#2f2419', inkSub: '#634d36', inkMuted: '#806950',
    wire: 'rgba(99, 77, 54, 0.22)',
    bulbs: ['#F7D070', '#FFEBB3', '#E6A85C', '#D4A373'],
    glowInner: 'rgba(255, 250, 232, 0.95)', glowOuter: 'rgba(232, 215, 187, 0)',
    cardBorder: 'rgba(99, 77, 54, 0.14)',
    wishBg: 'rgba(255, 252, 246, 0.88)', wishBorder: 'rgba(212, 163, 115, 0.35)',
    flakeColor: 'rgba(255, 250, 236, 0.88)',
  },
  aurora: {
    bgTop: '#0b1830', bgMid: '#102644', bgBot: '#12364d',
    inkMain: '#eef6ff', inkSub: '#b8d2ee', inkMuted: '#8eb0d6',
    wire: 'rgba(190, 222, 255, 0.28)',
    bulbs: ['#38BDF8', '#34D399', '#818CF8', '#BAE6FD'],
    glowInner: 'rgba(52, 211, 153, 0.28)', glowOuter: 'rgba(18, 54, 77, 0)',
    cardBorder: 'rgba(186, 220, 255, 0.18)',
    wishBg: 'rgba(15, 31, 56, 0.72)', wishBorder: 'rgba(56, 189, 248, 0.32)',
    flakeColor: 'rgba(224, 242, 254, 0.86)',
  },
  nailong: {
    bgTop: '#fffef5', bgMid: '#fff2c4', bgBot: '#f9db8e',
    inkMain: '#452809', inkSub: '#7c4d12', inkMuted: '#9a6d2e',
    wire: 'rgba(124, 77, 18, 0.22)',
    bulbs: ['#FACC15', '#FB923C', '#FEF08A', '#F472B6'],
    glowInner: 'rgba(255, 252, 232, 0.96)', glowOuter: 'rgba(249, 219, 142, 0)',
    cardBorder: 'rgba(124, 77, 18, 0.14)',
    wishBg: 'rgba(255, 253, 244, 0.88)', wishBorder: 'rgba(250, 204, 21, 0.4)',
    flakeColor: 'rgba(255, 255, 245, 0.9)',
  },
  omnitrix: {
    bgTop: '#06100b', bgMid: '#0c2217', bgBot: '#103722',
    inkMain: '#ecfdf5', inkSub: '#a7f3d0', inkMuted: '#6ee7b7',
    wire: 'rgba(134, 239, 172, 0.26)',
    bulbs: ['#4ADE80', '#22C55E', '#BBF7D0', '#38BDF8'],
    glowInner: 'rgba(74, 222, 128, 0.3)', glowOuter: 'rgba(16, 55, 34, 0)',
    cardBorder: 'rgba(74, 222, 128, 0.22)',
    wishBg: 'rgba(10, 26, 18, 0.78)', wishBorder: 'rgba(74, 222, 128, 0.36)',
    flakeColor: 'rgba(209, 250, 229, 0.84)',
  },
  bikini: {
    bgTop: '#f1fdff', bgMid: '#c8f3fa', bgBot: '#83dced',
    inkMain: '#0b3a4d', inkSub: '#155e75', inkMuted: '#297c94',
    wire: 'rgba(11, 58, 77, 0.2)',
    bulbs: ['#FFE135', '#FB7185', '#38BDF8', '#4ADE80'],
    glowInner: 'rgba(255, 254, 236, 0.95)', glowOuter: 'rgba(131, 220, 237, 0)',
    cardBorder: 'rgba(11, 58, 77, 0.14)',
    wishBg: 'rgba(244, 253, 255, 0.88)', wishBorder: 'rgba(56, 189, 248, 0.35)',
    flakeColor: 'rgba(255, 255, 255, 0.9)',
  },
  angry: {
    bgTop: '#180305', bgMid: '#3a070d', bgBot: '#630c14',
    inkMain: '#fff1f2', inkSub: '#fecdd3', inkMuted: '#fda4af',
    wire: 'rgba(255, 130, 115, 0.34)',
    bulbs: ['#FF3B30', '#FF6B4A', '#DC2626', '#FBBF24'],
    glowInner: 'rgba(255, 59, 48, 0.45)', glowOuter: 'rgba(99, 12, 20, 0)',
    cardBorder: 'rgba(255, 100, 90, 0.28)',
    wishBg: 'rgba(42, 8, 12, 0.82)', wishBorder: 'rgba(255, 59, 48, 0.42)',
    flakeColor: 'rgba(255, 210, 210, 0.85)',
  },
};

function drawWrappedText(ctx, text, cx, startY, maxWidth, lineHeight, maxLines) {
  const chars = Array.from(text);
  const lines = [];
  let line = '';
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (line && lines.length < maxLines) lines.push(line);
  let y = startY - (lines.length * lineHeight) / 2 + lineHeight * 0.78;
  for (const l of lines) {
    ctx.fillText(l, cx, y);
    y += lineHeight;
  }
}

export async function generateChristmasCardPng({ treeDataUrl, theme, wish, ornamentCount, customPalette = null }) {
  const W = 1200;
  const H = 1500;
  const pal = theme === 'custom' && customPalette
    ? {
        bgTop: customPalette.bgTop,
        bgMid: customPalette.bgMid,
        bgBot: customPalette.bgBottom,
        inkMain: customPalette.inkPrimary,
        inkSub: customPalette.inkSecondary,
        inkMuted: customPalette.inkMuted,
        wire: customPalette.wireColor,
        bulbs: customPalette.bulbs,
        glowInner: customPalette.glowInner,
        glowOuter: customPalette.glowOuter,
        cardBorder: customPalette.hairline,
        wishBg: customPalette.surface,
        wishBorder: customPalette.hairline,
        flakeColor: customPalette.isDark ? 'rgba(240, 248, 255, 0.86)' : 'rgba(255, 255, 255, 0.92)',
      }
    : (CARD_PALETTES[theme] || CARD_PALETTES.classic);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, pal.bgTop);
  bg.addColorStop(0.55, pal.bgMid);
  bg.addColorStop(1, pal.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, H * 0.5, 40, W / 2, H * 0.5, 460);
  glow.addColorStop(0, pal.glowInner);
  glow.addColorStop(1, pal.glowOuter);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  let seed = 1225;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  ctx.fillStyle = pal.flakeColor;
  for (let i = 0; i < 42; i++) {
    ctx.globalAlpha = 0.28 + rand() * 0.5;
    ctx.beginPath();
    ctx.arc(50 + rand() * (W - 100), 110 + rand() * (H - 220), 2 + rand() * 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = pal.wire;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.bezierCurveTo(280, 110, 560, 22, 600, 38);
  ctx.bezierCurveTo(640, 54, 920, 108, 1200, 28);
  ctx.stroke();

  for (let i = 0; i < 13; i++) {
    const t = (i + 0.5) / 13;
    const bx = t * W;
    const wave = Math.sin(t * Math.PI * 2) * 26 + 52;
    const color = pal.bulbs[i % pal.bulbs.length];
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(bx, wave + 12, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(bx, wave + 12, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = '600 42px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = pal.bulbs[0]; ctx.fillText('< />', 160, 340);
  ctx.fillStyle = pal.bulbs[1]; ctx.fillText('{ }', W - 150, 380);
  ctx.fillStyle = pal.bulbs[3]; ctx.fillText('( )', 175, 960);
  ctx.fillStyle = pal.bulbs[2]; ctx.fillText('[ ]', W - 165, 920);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(44, 44, W - 88, H - 88, 42);
  ctx.stroke();

  ctx.fillStyle = pal.inkSub;
  ctx.font = '600 24px "Noto Sans TC", sans-serif';
  ctx.fillText('掌 心 聖 誕', W / 2, 160);
  ctx.fillStyle = pal.inkMain;
  ctx.font = '800 76px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
  ctx.fillText('Gesture Tree', W / 2, 240);
  ctx.fillStyle = pal.inkSub;
  ctx.font = '500 30px "Noto Sans TC", sans-serif';
  ctx.fillText('Merry Christmas · 願冬日暖光與程式碼同行', W / 2, 294);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = treeDataUrl;
  });
  const scale = Math.min(940 / img.width, 760 / img.height);
  ctx.drawImage(img, (W - img.width * scale) / 2, 315 + (760 - img.height * scale) / 2, img.width * scale, img.height * scale);

  const boxX = 110;
  const boxY = 1095;
  const boxW = W - 220;
  const boxH = 220;
  ctx.fillStyle = pal.wishBg;
  ctx.strokeStyle = pal.wishBorder;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 28);
  ctx.fill();
  ctx.stroke();

  const cleanWish = clampWishText(wish.trim());
  ctx.fillStyle = pal.inkMuted;
  ctx.font = '600 22px "Noto Sans TC", sans-serif';
  ctx.fillText(cleanWish ? '我的聖誕願望' : '聖誕祝福', W / 2, boxY + 46);
  ctx.fillStyle = pal.inkMain;
  ctx.font = '500 32px "Noto Sans TC", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  drawWrappedText(ctx, cleanWish || '祝你聖誕快樂，願每一個靈感與心願都在新的一年發光。', W / 2, boxY + 132, boxW - 96, 46, 3);

  const d = new Date();
  const dateStr = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  ctx.fillStyle = pal.inkMuted;
  ctx.font = '500 22px ui-monospace, "Noto Sans TC", monospace';
  ctx.fillText(ornamentCount > 0 ? `${dateStr}  ·  ${ornamentCount} 件專屬掛飾` : `${dateStr}  ·  Gesture Tree`, W / 2, 1396);
  return canvas.toDataURL('image/png');
}
