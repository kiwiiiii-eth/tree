import { createTreeScene } from './treeScene.js';
import { MAX_ORNAMENTS, ORNAMENT_META } from './ornaments.js';
import { extractPaletteFromImage, TOPPER_META } from './toppers.js';
import { HandTrackerController } from './handTracker.js';
import { ROTATION_MODE_LIST } from './indexKnobController.js';
import {
  BLIND_BOX_GIFTS,
  BLIND_BOX_WISH_PRESETS,
  generateGiftCardPng,
  getGiftArtworkId,
  getGiftSvgMarkup,
  loadCollection,
  pickNextGift,
  recordCustomWishOpen,
  recordGiftOpen,
  removeCustomWish,
  resolveWishBlindBoxGift,
} from './blindBox.js';
import { SoundFxManager } from './soundFx.js';
import {
  clampWishText,
  countChars,
  generateChristmasCardPng,
  loadSavedWish,
  MAX_WISH_LENGTH,
  saveWish,
} from './cardExport.js';
import { matchWishToppers, WISH_PRESETS } from './wishMatcher.js';

const initialWish = loadSavedWish();
const initialWishMatch = matchWishToppers(initialWish);
const soundFx = new SoundFxManager();
let blindBoxCollection = loadCollection();
let wishApplied = false;
let wishDebounceTimer = null;

const state = {
  theme: initialWishMatch.primary ? initialWishMatch.primary.theme : 'classic',
  topper: initialWishMatch.primary ? initialWishMatch.primary.topper : 'star',
  customTopperUrl: null,
  customPalette: initialWishMatch.primary ? initialWishMatch.primary.palette : null,
  brightness: 'normal',
  formation: 'tree',
  autoRotate: true,
  snowEnabled: true,
  selectedOrnament: null,
  ornamentCount: 0,
  wishDraft: initialWish,
  savedWish: initialWish,
  autoWishEnabled: true,
  wishMatches: initialWishMatch.matches,
  panelsOpen: true,
  isExportingCard: false,
  cardPreviewUrl: null,
  angryMode: false,
  sheepCount: 0,
  autoColorCycle: false,
};
if (initialWishMatch.primary) wishApplied = true;

const AUTO_CYCLE_THEMES = ['classic', 'champagne', 'aurora', 'nailong', 'omnitrix', 'bikini'];

const THEMES = [
  { id: 'classic', label: '經典聖誕', dots: ['#4285F4', '#EA4335', '#FBBC04', '#34A853'] },
  { id: 'champagne', label: '香檳星光', dots: ['#F7D070', '#FFEBB3', '#E6A85C', '#D4A373'] },
  { id: 'aurora', label: '極光雪夜', dots: ['#38BDF8', '#34D399', '#818CF8', '#BAE6FD'] },
  { id: 'nailong', label: '奶龍風格', dots: ['#FACC15', '#FB923C', '#FEF08A', '#F472B6'] },
  { id: 'omnitrix', label: '外星英雄', dots: ['#4ADE80', '#22C55E', '#BBF7D0', '#38BDF8'] },
  { id: 'bikini', label: '比奇堡風', dots: ['#FFE135', '#FB7185', '#38BDF8', '#4ADE80'] },
  { id: 'angry', label: '生氣模式', dots: ['#FF3B30', '#FF6B4A', '#DC2626', '#FBBF24'] },
];

const CUSTOM_CSS_VAR_KEYS = [
  '--bg-top',
  '--bg-mid',
  '--bg-bottom',
  '--ink-primary',
  '--ink-secondary',
  '--ink-muted',
  '--surface',
  '--surface-subtle',
  '--surface-hover',
  '--hairline',
  '--glow-inner',
  '--glow-mid',
  '--glow-outer',
  '--btn-active-bg',
  '--btn-active-fg',
  '--accent-bg',
  '--accent-fg',
  '--wire-color',
];

const BRIGHTNESS_ORDER = ['soft', 'normal', 'bright'];
const BRIGHTNESS_LABEL = { soft: '微光', normal: '標準', bright: '璀璨' };

const BULB_COORDS = [
  [64, 20, ''], [148, 31, 'delay-1'], [236, 35, 'delay-2'], [326, 30, 'delay-3'],
  [420, 20, 'delay-1'], [520, 15, 'delay-2'], [620, 21, ''], [720, 31, 'delay-3'],
  [820, 34, 'delay-1'], [920, 27, ''], [1020, 19, 'delay-2'], [1120, 18, 'delay-1'],
  [1216, 28, 'delay-3'], [1308, 34, ''], [1388, 25, 'delay-2'],
];

const ORNAMENT_ICON_SVG = {
  bauble: `<svg viewBox="0 0 28 28" class="ornament-icon" aria-hidden="true"><rect x="11" y="3" width="6" height="4" rx="1" fill="#eab308"/><circle cx="14" cy="16" r="9" fill="#ea4335"/><circle cx="11" cy="13" r="2.2" fill="#fff" opacity="0.65"/></svg>`,
  star: `<svg viewBox="0 0 28 28" class="ornament-icon" aria-hidden="true"><path d="M14 3 L17.3 10 L25 10.9 L19.2 16.2 L20.8 24 L14 20.1 L7.2 24 L8.8 16.2 L3 10.9 L10.7 10 Z" fill="#fbbc04" stroke="#d97706" stroke-width="1" stroke-linejoin="round"/></svg>`,
  bell: `<svg viewBox="0 0 28 28" class="ornament-icon" aria-hidden="true"><path d="M14 6 C9 6 7 11 7 16 L5 20 L23 20 L21 16 C21 11 19 6 14 6 Z" fill="#eab308"/><circle cx="14" cy="22" r="2.2" fill="#b45309"/><path d="M10 6 L14 8 L18 6" fill="none" stroke="#dc2626" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  candyCane: `<svg viewBox="0 0 28 28" class="ornament-icon" aria-hidden="true"><path d="M11 24 L11 10 A5 5 0 0 1 21 10" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/><path d="M11 24 L11 10 A5 5 0 0 1 21 10" fill="none" stroke="#ea4335" stroke-width="5" stroke-dasharray="3.5 3.5" stroke-linecap="round"/></svg>`,
  gingerbread: `<svg viewBox="0 0 28 28" class="ornament-icon" aria-hidden="true"><circle cx="14" cy="8" r="4.5" fill="#b96d35"/><path d="M6 14 L22 14 M14 12 L14 19 M14 19 L9.5 24 M14 19 L18.5 24" stroke="#b96d35" stroke-width="4.6" stroke-linecap="round"/><circle cx="12.5" cy="7.5" r="0.9" fill="#fff"/><circle cx="15.5" cy="7.5" r="0.9" fill="#fff"/><circle cx="14" cy="15.5" r="1.2" fill="#ea4335"/></svg>`,
  stocking: `<svg viewBox="0 0 28 28" class="ornament-icon" aria-hidden="true"><path d="M10 6 L17 6 L17 16 Q23 16 23 20 Q23 24 16 24 L11 24 Q8 24 8 19 L10 6 Z" fill="#dc2626"/><rect x="8.5" y="4" width="10" height="4.5" rx="2" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/></svg>`,
};

const TOPPER_ICON_SVG = {
  star: `<svg viewBox="0 0 28 28" class="topper-icon" aria-hidden="true"><path d="M14 3 L17.3 10 L25 10.9 L19.2 16.2 L20.8 24 L14 20.1 L7.2 24 L8.8 16.2 L3 10.9 L10.7 10 Z" fill="#fbbc04" stroke="#d97706" stroke-width="1" stroke-linejoin="round"/></svg>`,
  nailong: `<svg viewBox="0 0 28 28" class="topper-icon" aria-hidden="true"><circle cx="14" cy="15" r="9.5" fill="#ffd53d"/><ellipse cx="14" cy="18.5" rx="6" ry="4" fill="#fff5cf"/><circle cx="10.5" cy="13" r="1.5" fill="#1e1812"/><circle cx="17.5" cy="13" r="1.5" fill="#1e1812"/><ellipse cx="8" cy="16" rx="2" ry="1.2" fill="#ff8b7b" opacity="0.8"/><ellipse cx="20" cy="16" rx="2" ry="1.2" fill="#ff8b7b" opacity="0.8"/><path d="M9.5 6.5 L11.5 3.5 L12.5 7 Z M18.5 6.5 L16.5 3.5 L15.5 7 Z" fill="#ffefc1"/></svg>`,
  omnitrix: `<svg viewBox="0 0 28 28" class="topper-icon" aria-hidden="true"><circle cx="14" cy="14" r="10.5" fill="#161f1b" stroke="#cbd5e1" stroke-width="1.5"/><circle cx="14" cy="14" r="8" fill="#4ade80"/><path d="M6.5 8.5 L12.5 14 L6.5 19.5 Z M21.5 8.5 L15.5 14 L21.5 19.5 Z" fill="#0f1712"/></svg>`,
  bikini: `<svg viewBox="0 0 28 28" class="topper-icon" aria-hidden="true"><path d="M14 2 L16.5 7 L14 6 L11.5 7 Z" fill="#22c55e"/><rect x="6" y="7" width="16" height="14" rx="2.5" fill="#ffe135"/><rect x="6" y="21" width="16" height="3" fill="#fff"/><rect x="6" y="23.5" width="16" height="3" rx="1" fill="#854d0e"/><circle cx="11" cy="13" r="2.6" fill="#fff"/><circle cx="17" cy="13" r="2.6" fill="#fff"/><circle cx="11" cy="13" r="1.3" fill="#0ea5e9"/><circle cx="17" cy="13" r="1.3" fill="#0ea5e9"/><path d="M10.5 17.5 Q14 20.5 17.5 17.5" fill="none" stroke="#dc2626" stroke-width="1.6" stroke-linecap="round"/></svg>`,
};

const appShell = document.getElementById('app-shell');
const snowLayer = document.getElementById('ui-snow-layer');
const bulbsGroup = document.getElementById('string-bulbs-group');
const heroSubtitle = document.getElementById('hero-subtitle');
const wishMatchRow = document.getElementById('wish-match-row');
const toastEl = document.getElementById('toast-notice');
const desktopHint = document.getElementById('desktop-hint');
const btnMobileDecor = document.getElementById('btn-mobile-decor');
const bracketEls = document.querySelectorAll('.bracket');

// Hidden local file input for custom character topper (processed strictly in browser)
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
fileInput.hidden = true;
fileInput.setAttribute('aria-label', '上傳自訂樹頂角色圖片');
document.body.appendChild(fileInput);

fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!file || !file.type.startsWith('image/')) {
    if (file) showNotice('請選擇圖片檔案（PNG / JPG / WebP）');
    return;
  }
  const reader = new FileReader();
  reader.onload = async () => {
    const dataUrl = typeof reader.result === 'string' ? reader.result : '';
    if (!dataUrl) return;
    try {
      const pal = await extractPaletteFromImage(dataUrl);
      state.customTopperUrl = dataUrl;
      state.customPalette = pal;
      state.topper = 'custom';
      state.theme = 'custom';
      showNotice('已套用自訂角色圖與專屬配色');
      syncUI();
    } catch {
      showNotice('圖片讀取失敗，請換一張再試');
    }
  };
  reader.onerror = () => {
    showNotice('圖片讀取失敗，請換一張再試');
  };
  reader.readAsDataURL(file);
});

let toastTimer = null;
function showNotice(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

// Build ambient DOM snowflakes once and fade opacity smoothly
for (let i = 0; i < 14; i++) {
  const flake = document.createElement('span');
  flake.className = 'ui-snowflake';
  flake.textContent = '❄';
  flake.style.left = `${((i * 7.1 + 3.5) % 95).toFixed(1)}%`;
  flake.style.fontSize = `${10 + (i % 4) * 3}px`;
  flake.style.animationDuration = `${(12 + (i % 5) * 2.5).toFixed(1)}s`;
  flake.style.animationDelay = `-${((i * 2.1) % 14).toFixed(1)}s`;
  flake.style.color = i % 4 === 0 ? 'rgba(130, 178, 228, 0.65)' : 'rgba(255, 255, 255, 0.92)';
  flake.style.textShadow = '0 0 6px rgba(155, 196, 238, 0.45)';
  snowLayer.appendChild(flake);
}

// Floating banners for playful camera gesture easter eggs
const angryBanner = document.createElement('div');
angryBanner.className = 'angry-banner';
angryBanner.setAttribute('role', 'alert');
angryBanner.hidden = true;
const angryBannerLabel = document.createElement('span');
angryBannerLabel.textContent = '💢 超生氣紅銀河啟動！';
const angryExitBtn = document.createElement('button');
angryExitBtn.type = 'button';
angryExitBtn.className = 'angry-exit-btn';
angryExitBtn.textContent = '消消氣';
angryExitBtn.addEventListener('click', () => exitAngryMode());
angryBanner.append(angryBannerLabel, angryExitBtn);
appShell.appendChild(angryBanner);

const sheepBanner = document.createElement('div');
sheepBanner.className = 'sheep-banner';
sheepBanner.setAttribute('role', 'status');
sheepBanner.setAttribute('aria-live', 'polite');
sheepBanner.hidden = true;
const sheepBannerText = document.createElement('span');
const sheepBannerIcons = document.createElement('span');
sheepBanner.append(sheepBannerText, sheepBannerIcons);
appShell.appendChild(sheepBanner);

const colorCycleBanner = document.createElement('div');
colorCycleBanner.className = 'color-cycle-banner';
colorCycleBanner.setAttribute('role', 'status');
colorCycleBanner.setAttribute('aria-live', 'polite');
colorCycleBanner.hidden = true;
const colorCycleLabel = document.createElement('span');
colorCycleLabel.textContent = '自動換色中';
const colorCycleStopBtn = document.createElement('button');
colorCycleStopBtn.type = 'button';
colorCycleStopBtn.className = 'color-cycle-stop-btn';
colorCycleStopBtn.textContent = '停止';
colorCycleStopBtn.addEventListener('click', () => {
  stopAutoColorCycle();
  showNotice('已關閉自動換色模式');
  syncUI();
});
colorCycleBanner.append(colorCycleLabel, colorCycleStopBtn);
appShell.appendChild(colorCycleBanner);

let preAngry = null;
let angryCooldownTimer = null;
let colorCycleTimer = null;
let lastSheepBannerCount = 0;

function stopAutoColorCycle() {
  if (colorCycleTimer !== null) {
    window.clearInterval(colorCycleTimer);
    colorCycleTimer = null;
  }
  state.autoColorCycle = false;
}

function toggleAutoColorCycle() {
  if (state.angryMode) exitAngryMode();
  if (state.autoColorCycle) {
    stopAutoColorCycle();
    showNotice('已關閉自動換色模式');
  } else {
    state.autoColorCycle = true;
    colorCycleTimer = window.setInterval(() => {
      if (state.angryMode) return;
      const tIdx = AUTO_CYCLE_THEMES.indexOf(state.theme);
      state.theme = AUTO_CYCLE_THEMES[(tIdx + 1) % AUTO_CYCLE_THEMES.length];
      const bIdx = BRIGHTNESS_ORDER.indexOf(state.brightness);
      state.brightness = BRIGHTNESS_ORDER[(bIdx + 1) % BRIGHTNESS_ORDER.length];
      syncUI();
    }, 2600);
    showNotice('已開啟自動換色模式');
  }
  syncUI();
}

function clearAngryCooldown() {
  if (angryCooldownTimer !== null) {
    window.clearTimeout(angryCooldownTimer);
    angryCooldownTimer = null;
  }
}

function enterAngryMode() {
  clearAngryCooldown();
  if (!state.angryMode) {
    preAngry = {
      theme: state.theme === 'angry' ? 'classic' : state.theme,
      formation: state.formation,
    };
  }
  stopAutoColorCycle();
  state.angryMode = true;
  state.theme = 'angry';
  state.formation = 'galaxy';
  state.selectedOrnament = null;
  syncUI();
}

function exitAngryMode() {
  clearAngryCooldown();
  state.angryMode = false;
  const prev = preAngry;
  preAngry = null;
  if (prev) {
    state.theme = prev.theme;
    state.formation = prev.formation;
  } else if (state.theme === 'angry') {
    state.theme = 'classic';
    state.formation = 'tree';
  }
  syncUI();
}

function syncFunBanners() {
  angryBanner.hidden = !state.angryMode;
  colorCycleBanner.hidden = !state.autoColorCycle || state.angryMode || state.sheepCount > 0;
  if (state.sheepCount > 0) {
    sheepBanner.hidden = false;
    sheepBanner.classList.toggle('below-angry', state.angryMode);
    sheepBannerText.textContent =
      state.sheepCount === 1 ? '一隻羊！' : state.sheepCount === 2 ? '兩隻羊！' : '三隻羊！';
    sheepBannerIcons.textContent = '🐑'.repeat(state.sheepCount);
    if (state.sheepCount !== lastSheepBannerCount) {
      sheepBanner.style.animation = 'none';
      void sheepBanner.offsetWidth;
      sheepBanner.style.animation = '';
    }
  } else {
    sheepBanner.hidden = true;
  }
  lastSheepBannerCount = state.sheepCount;
  if (state.angryMode || state.sheepCount > 0 || state.autoColorCycle) toastEl.hidden = true;
}

function triggerSheepParade() {
  state.sheepCount = 1;
  sceneHandle.triggerSheepParade();
  syncFunBanners();
}

function isDarkThemeActive() {
  return (
    state.theme === 'aurora' ||
    state.theme === 'omnitrix' ||
    state.theme === 'angry' ||
    (state.theme === 'custom' && Boolean(state.customPalette?.isDark))
  );
}

function getActiveBulbPalette() {
  if (state.theme === 'custom' && state.customPalette) return state.customPalette.bulbs;
  return THEMES.find((t) => t.id === state.theme)?.dots ?? THEMES[0].dots;
}

function renderStringBulbs() {
  const pal = getActiveBulbPalette();
  const isDark = isDarkThemeActive();
  const rHalo = state.brightness === 'bright' ? 14 : state.brightness === 'normal' ? 10 : 7;
  const opHalo = state.brightness === 'bright' ? 0.42 : state.brightness === 'normal' ? 0.2 : 0.1;
  const cap = isDark ? '#9bd2c4' : '#2b4566';

  bulbsGroup.innerHTML = BULB_COORDS.map(([x, y, cls], i) => {
    const color = pal[i % 4];
    return `<g class="string-bulb ${cls}">
      <rect x="${x - 2.6}" y="${y - 3.5}" width="5.2" height="4.5" rx="1" fill="${cap}" />
      <circle cx="${x}" cy="${y + 5.5}" r="${rHalo}" fill="${color}" opacity="${opHalo}" />
      <ellipse cx="${x}" cy="${y + 5.5}" rx="4.2" ry="5.6" fill="${color}" />
      <ellipse cx="${x - 1.3}" cy="${y + 3.8}" rx="1.2" ry="1.9" fill="#fff" opacity="0.72" />
    </g>`;
  }).join('');

  const bracketOrder = [0, 1, 3, 2];
  bracketEls.forEach((el, idx) => {
    el.style.color = pal[bracketOrder[idx % 4]];
    el.style.opacity = isDark ? '0.36' : '0.28';
  });
  Array.from(snowLayer.children).forEach((flake, i) => {
    flake.style.color = isDark
      ? 'rgba(224, 242, 254, 0.85)'
      : i % 4 === 0
        ? 'rgba(130, 178, 228, 0.65)'
        : 'rgba(255, 255, 255, 0.92)';
    flake.style.textShadow = isDark
      ? '0 0 8px rgba(125, 211, 252, 0.45)'
      : '0 0 6px rgba(155, 196, 238, 0.45)';
  });
}

const sceneContainer = document.getElementById('scene-container');
const sceneHandle = createTreeScene(
  sceneContainer,
  {
    theme: state.theme,
    topper: state.topper,
    customTopperUrl: state.customTopperUrl,
    customPalette: state.customPalette,
    brightness: state.brightness,
    formation: state.formation,
    autoRotate: state.autoRotate,
    snowEnabled: state.snowEnabled,
    selectedOrnament: state.selectedOrnament,
    angryMode: state.angryMode,
  },
  {
    onOrnamentCountChange(count) {
      if (count > state.ornamentCount) soundFx.playOrnamentHang();
      state.ornamentCount = count;
      syncOrnamentCounts();
    },
    onOrnamentLimitReached() {
      showNotice(`最多可掛 ${MAX_ORNAMENTS} 件裝飾`);
    },
    onSheepCountChange(count) {
      state.sheepCount = count;
      syncFunBanners();
    },
  },
);
sceneContainer.addEventListener('dblclick', () => sceneHandle.resetCamera());

// Prevent UI button clicks/touches/modals from dragging the 3D scene
const isolateEvents = (el) => {
  if (!el) return;
  for (const evt of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel']) {
    el.addEventListener(evt, (e) => e.stopPropagation(), { passive: true });
  }
};
isolateEvents(document.getElementById('bottom-bar'));
isolateEvents(document.getElementById('panel-decor'));
isolateEvents(document.getElementById('panel-gesture'));
isolateEvents(document.getElementById('mobile-backdrop'));
isolateEvents(document.getElementById('card-modal'));
isolateEvents(document.getElementById('howto-modal'));
isolateEvents(document.getElementById('blindbox-modal'));
isolateEvents(wishMatchRow);

// Reusable scene action interface (ready for future hand-gesture control)
export const actions = {
  rotate(deltaRadians) {
    sceneHandle.rotateBy(deltaRadians);
  },
  toggleSnow() {
    state.snowEnabled = !state.snowEnabled;
    syncUI();
  },
  setSnow(enabled) {
    state.snowEnabled = Boolean(enabled);
    syncUI();
  },
  cycleLight() {
    const idx = BRIGHTNESS_ORDER.indexOf(state.brightness);
    state.brightness = BRIGHTNESS_ORDER[(idx + 1) % BRIGHTNESS_ORDER.length];
    soundFx.playLightToggle(state.brightness);
    syncUI();
  },
  setLight(level) {
    if (BRIGHTNESS_ORDER.includes(level)) {
      state.brightness = level;
      soundFx.playLightToggle(state.brightness);
      syncUI();
    }
  },
  setFormation(next) {
    if (next === 'tree' && state.angryMode) {
      clearAngryCooldown();
      state.angryMode = false;
      const prev = preAngry;
      preAngry = null;
      if (prev) state.theme = prev.theme;
      else if (state.theme === 'angry') state.theme = 'classic';
    }
    state.formation = next === 'galaxy' ? 'galaxy' : 'tree';
    if (state.formation === 'galaxy') state.selectedOrnament = null;
    syncUI();
  },
  setTheme(next) {
    if (THEMES.some((t) => t.id === next)) {
      if (next !== 'angry' && state.angryMode) {
        clearAngryCooldown();
        state.angryMode = false;
        preAngry = null;
      }
      stopAutoColorCycle();
      state.theme = next;
      syncUI();
    }
  },
  autoHangOrnament(kind) {
    const targetKind =
      kind ?? state.selectedOrnament ?? ORNAMENT_META[state.ornamentCount % ORNAMENT_META.length].id;
    state.formation = 'tree';
    sceneHandle.setOptions({ formation: 'tree' });
    const ok = sceneHandle.autoPlaceOrnament(targetKind);
    if (ok) {
      const label = ORNAMENT_META.find((o) => o.id === targetKind)?.label ?? '掛飾';
      showNotice(`已掛上「${label}」`);
    }
    syncUI();
  },
  clearOrnaments() {
    sceneHandle.clearOrnaments();
    showNotice('已清除全部掛飾');
    syncUI();
  },
  setTopper(id) {
    const meta = TOPPER_META.find((t) => t.id === id);
    if (!meta) return;
    wishApplied = false;
    state.autoWishEnabled = false;
    state.topper = id;
    state.theme = meta.theme;
    showNotice(`已切換樹頂：${meta.label}（已暫停願望自動聯動）`);
    syncUI();
  },
  clearCustomTopper() {
    wishApplied = false;
    state.customTopperUrl = null;
    state.customPalette = null;
    state.topper = 'star';
    state.theme = 'classic';
    showNotice('已切回經典星星');
    syncUI();
  },
  resetAll() {
    clearAngryCooldown();
    stopAutoColorCycle();
    preAngry = null;
    wishApplied = false;
    state.angryMode = false;
    state.sheepCount = 0;
    state.autoWishEnabled = true;
    state.theme = 'classic';
    state.topper = 'star';
    state.customTopperUrl = null;
    state.customPalette = null;
    state.brightness = 'normal';
    state.formation = 'tree';
    state.autoRotate = true;
    state.snowEnabled = true;
    state.selectedOrnament = null;
    sceneHandle.resetScene();
    showNotice('已恢復初始場景');
    syncUI();
  },
};

function applyWishMatch(match, notify = false) {
  if (state.angryMode) return;
  stopAutoColorCycle();
  wishApplied = true;
  state.topper = match.topper;
  state.theme = match.theme;
  state.customPalette = match.palette;
  if (notify) showNotice(`樹頂已切換：${match.badge} ${match.label}`);
  syncUI();
}

function scheduleWishAutoSync() {
  if (wishDebounceTimer !== null) {
    window.clearTimeout(wishDebounceTimer);
    wishDebounceTimer = null;
  }
  if (!state.autoWishEnabled) return;
  wishDebounceTimer = window.setTimeout(() => {
    wishDebounceTimer = null;
    const clean = clampWishText(state.wishDraft.trim());
    state.savedWish = clean;
    saveWish(clean);
    const res = matchWishToppers(clean);
    state.wishMatches = res.matches;
    if (state.angryMode || state.autoColorCycle) {
      syncWishMatchRow();
      heroSubtitle.textContent = state.angryMode
        ? '喂！竟敢比中指，我超生氣！'
        : state.savedWish || '打造你的互動聖誕樹';
      return;
    }
    if (res.primary) {
      applyWishMatch(res.primary, false);
    } else if (wishApplied) {
      wishApplied = false;
      state.topper = 'star';
      state.theme = 'classic';
      state.customPalette = null;
      syncUI();
    } else {
      syncWishMatchRow();
      heroSubtitle.textContent = state.savedWish || '打造你的互動聖誕樹';
    }
  }, 280);
}

function handleSelectWishPreset(text) {
  if (wishDebounceTimer !== null) {
    window.clearTimeout(wishDebounceTimer);
    wishDebounceTimer = null;
  }
  const clean = clampWishText(text);
  state.autoWishEnabled = true;
  state.wishDraft = clean;
  state.savedWish = clean;
  saveWish(clean);
  const res = matchWishToppers(clean);
  state.wishMatches = res.matches;
  syncWishInputs();
  if (res.primary && !state.angryMode) {
    applyWishMatch(res.primary, true);
  } else {
    syncUI();
  }
}

function handleSaveWish() {
  if (wishDebounceTimer !== null) {
    window.clearTimeout(wishDebounceTimer);
    wishDebounceTimer = null;
  }
  const clean = clampWishText(state.wishDraft.trim());
  state.wishDraft = clean;
  state.savedWish = clean;
  saveWish(clean);
  const res = matchWishToppers(clean);
  state.wishMatches = res.matches;
  syncWishInputs();
  if (res.primary && !state.angryMode) {
    applyWishMatch(res.primary, false);
    showNotice(`已保存願望並切換：${res.primary.badge} ${res.primary.label}`);
  } else {
    if (!res.primary && wishApplied && !state.angryMode) {
      wishApplied = false;
      state.topper = 'star';
      state.theme = 'classic';
      state.customPalette = null;
    }
    syncUI();
    showNotice(clean ? '已寄出並保存你的願望' : '已清除願望');
  }
}

function syncWishMatchRow() {
  const show = !state.angryMode && state.wishMatches.length > 0;
  wishMatchRow.hidden = !show;
  appShell.classList.toggle('has-wish-matches', show);
  if (!show) {
    wishMatchRow.innerHTML = '';
    return;
  }
  wishMatchRow.innerHTML = '';
  for (const m of state.wishMatches) {
    const btn = document.createElement('button');
    const active = state.topper === m.topper;
    btn.type = 'button';
    btn.className = `wish-match-chip ${active ? 'active' : ''}`;
    btn.setAttribute('aria-pressed', String(active));
    btn.textContent = `${m.badge} ${m.label}`;
    btn.addEventListener('click', () => applyWishMatch(m, true));
    wishMatchRow.appendChild(btn);
  }
}

const cardModal = document.getElementById('card-modal');
const cardPreviewImg = document.getElementById('card-preview-img');
const btnExportCard = document.getElementById('btn-export-card');

async function handleExportCard() {
  if (state.isExportingCard) return;
  state.isExportingCard = true;
  btnExportCard.disabled = true;
  btnExportCard.textContent = '產生中…';
  try {
    const treeDataUrl = sceneHandle.captureTreeDataUrl();
    const pngUrl = await generateChristmasCardPng({
      treeDataUrl,
      theme: state.theme,
      wish: state.savedWish || state.wishDraft,
      ornamentCount: sceneHandle.getOrnamentCount(),
      customPalette: state.customPalette,
    });
    state.cardPreviewUrl = pngUrl;
    cardPreviewImg.src = pngUrl;
    cardModal.hidden = false;
  } catch {
    showNotice('聖誕卡產生失敗，請再試一次');
  } finally {
    state.isExportingCard = false;
    btnExportCard.disabled = false;
    btnExportCard.textContent = '保存聖誕卡';
  }
}

function handleDownloadCard() {
  if (!state.cardPreviewUrl) return;
  const a = document.createElement('a');
  a.href = state.cardPreviewUrl;
  a.download = 'gesture-tree-card.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function closeCardModal() {
  cardModal.hidden = true;
}

document.getElementById('btn-download-card').addEventListener('click', handleDownloadCard);
document.getElementById('btn-close-card').addEventListener('click', closeCardModal);
document.getElementById('btn-back-card').addEventListener('click', closeCardModal);
cardModal.addEventListener('click', (e) => {
  if (e.target === cardModal) closeCardModal();
});

const howToModal = document.getElementById('howto-modal');
function openHowToModal() {
  howToModal.hidden = false;
}
function closeHowToModal() {
  howToModal.hidden = true;
}
document.getElementById('btn-howto').addEventListener('click', openHowToModal);
document.getElementById('btn-mobile-howto').addEventListener('click', openHowToModal);
document.getElementById('btn-close-howto').addEventListener('click', closeHowToModal);
document.getElementById('btn-ok-howto').addEventListener('click', closeHowToModal);
howToModal.addEventListener('click', (e) => {
  if (e.target === howToModal) closeHowToModal();
});

// Sound toggle (default OFF, zero microphone)
const btnSound = document.getElementById('btn-sound');
function syncSoundBtn() {
  const on = soundFx.isEnabled();
  btnSound.textContent = `音效：${on ? '開' : '關'}`;
  btnSound.classList.toggle('is-active', on);
  btnSound.setAttribute('aria-pressed', String(on));
}
btnSound.addEventListener('click', () => {
  const next = soundFx.setEnabled(!soundFx.isEnabled());
  syncSoundBtn();
  showNotice(next ? '已開啟輕巧音效' : '已關閉音效');
});
syncSoundBtn();

// Blind Box modal (wish-linked live morphing icon + 3-tap / instant open + localStorage collection)
const btnBlindBox = document.getElementById('btn-blindbox');
const blindBoxModal = document.getElementById('blindbox-modal');
const bbSubtitle = document.getElementById('blindbox-subtitle');
const bbTabOpen = document.getElementById('bb-tab-open');
const bbTabCol = document.getElementById('bb-tab-col');
const bbBody = document.getElementById('blindbox-body');
const BB_PROMPTS = [
  '點一下拆禮物（剩 3 下）',
  '再搖一下！（剩 2 下）',
  '最後一下，揭曉！（剩 1 下）',
];
let bbTab = 'open';
let bbWishInput = '';
let bbTapCount = 0;
let bbUnwrapping = false;
let bbRevealed = null;
let bbInspectGift = null;
let bbTimer = null;

function syncBlindBoxHeader() {
  const cnt = blindBoxCollection.collectedIds.length;
  const total = BLIND_BOX_GIFTS.length;
  btnBlindBox.textContent = `盲盒 ${cnt}/${total}`;
  bbSubtitle.textContent =
    cnt >= total ? `已集滿 ${total}/${total} 全部祝福` : `收藏進度 ${cnt}/${total} · 集滿前不重複`;
  bbTabCol.textContent = `我的收藏 (${cnt}/${total})`;
  bbTabOpen.classList.toggle('active', bbTab === 'open');
  bbTabCol.classList.toggle('active', bbTab === 'collection');
}

function renderGiftCardView(gift, isCollectionView, meta) {
  const cnt = blindBoxCollection.collectedIds.length;
  const total = BLIND_BOX_GIFTS.length;
  const artId = getGiftArtworkId(gift);
  bbBody.innerHTML = `
    <div class="gift-card-pop" style="display:flex;flex-direction:column;gap:12px;">
      <div class="bb-card">
        <div class="bb-ribbon-top">
          <div style="background:#4285F4"></div>
          <div style="background:#EA4335"></div>
          <div style="background:#FBBC04"></div>
          <div style="background:#34A853"></div>
        </div>
        <span class="bb-card-bracket left" aria-hidden="true">&lt;/&gt;</span>
        <span class="bb-card-bracket right" aria-hidden="true">{ }</span>
        <div class="bb-card-meta">
          <span class="bb-card-pill" id="bb-card-pill"></span>
          ${!isCollectionView && meta?.isNew ? '<span class="bb-new-pill">NEW</span>' : ''}
        </div>
        <div class="bb-medallion" id="bb-card-medallion">
          ${getGiftSvgMarkup(artId, 'gift-art-svg')}
        </div>
        <h3 class="bb-card-title" id="bb-card-title"></h3>
        <p class="bb-card-blessing" id="bb-card-blessing"></p>
        ${!isCollectionView && meta?.completedSetNow ? '<div class="bb-complete-pill">恭喜！已集滿 7/7 款聖誕驚喜！</div>' : ''}
        <div class="bb-card-foot">
          <span class="dot" style="background:#4285F4;width:6px;height:6px"></span>
          <span class="dot" style="background:#EA4335;width:6px;height:6px"></span>
          <span class="dot" style="background:#FBBC04;width:6px;height:6px"></span>
          <span class="dot" style="background:#34A853;width:6px;height:6px"></span>
          <span>Gesture Tree｜掌心聖誕</span>
        </div>
      </div>
      <div class="bb-card-actions">
        <button type="button" class="action-btn primary" id="bb-download-btn">下載禮物卡</button>
        <button type="button" class="action-btn accent" id="bb-secondary-btn">${isCollectionView ? '返回收藏' : '再開一份'}</button>
      </div>
      ${isCollectionView ? '' : `<button type="button" class="bb-link-btn" id="bb-goto-col">查看我的收藏 (${cnt}/${total})</button>`}
    </div>
  `;
  const pill = document.getElementById('bb-card-pill');
  pill.style.background = gift.accentSoft;
  pill.style.color = gift.accent;
  pill.textContent = gift.isCustom ? `許願限定 · ${gift.tag}` : `NO.0${gift.index} · ${gift.tag}`;
  const medallion = document.getElementById('bb-card-medallion');
  medallion.style.background = gift.accentSoft;
  medallion.style.boxShadow = `0 0 0 2px ${gift.accent}33`;
  // Safe textContent avoids XSS from user-supplied wish text
  document.getElementById('bb-card-title').textContent = gift.title;
  document.getElementById('bb-card-blessing').textContent = gift.blessing;

  const dlBtn = document.getElementById('bb-download-btn');
  dlBtn.addEventListener('click', async () => {
    dlBtn.disabled = true;
    dlBtn.textContent = '產生中…';
    try {
      const url = await generateGiftCardPng(gift, blindBoxCollection.collectedIds.length, total);
      const a = document.createElement('a');
      a.href = url;
      a.download = gift.isCustom
        ? `gesture-tree-wish-${gift.index || 1}.png`
        : `gesture-tree-gift-${gift.index}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      dlBtn.disabled = false;
      dlBtn.textContent = '下載禮物卡';
    }
  });
  document.getElementById('bb-secondary-btn').addEventListener('click', () => {
    if (isCollectionView) {
      bbInspectGift = null;
      renderBlindBox();
    } else {
      resetBlindBoxForAnother();
    }
  });
  const gotoCol = document.getElementById('bb-goto-col');
  if (gotoCol) {
    gotoCol.addEventListener('click', () => {
      bbTab = 'collection';
      renderBlindBox();
    });
  }
}

function revealGiftNow() {
  if (bbUnwrapping) return;
  bbTapCount = 3;
  bbUnwrapping = true;
  soundFx.playBoxReveal();

  const targetWish = bbWishInput.trim();
  const customWishes = blindBoxCollection.customWishes ?? [];
  let draw;
  if (targetWish) {
    const wishGift = resolveWishBlindBoxGift(targetWish);
    const alreadyHad = customWishes.some((g) => g.wishText === targetWish);
    blindBoxCollection = recordCustomWishOpen(blindBoxCollection, wishGift);
    const savedGift = blindBoxCollection.customWishes?.[0] ?? wishGift;
    draw = { gift: savedGift, isNew: !alreadyHad, completedSetNow: false };
  } else {
    draw = pickNextGift(blindBoxCollection.collectedIds);
    blindBoxCollection = recordGiftOpen(blindBoxCollection, draw.gift.id);
  }

  renderBlindBox();
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  bbTimer = window.setTimeout(() => {
    bbUnwrapping = false;
    bbRevealed = draw;
    renderBlindBox();
  }, reduced ? 90 : 300);
}

function handleBlindBoxTap() {
  if (bbUnwrapping || bbRevealed) return;
  bbTapCount += 1;
  if (bbTapCount < 3) {
    soundFx.playBoxShake(bbTapCount);
    updateBlindBoxLiveVisuals();
    const boxBtn = document.getElementById('bb-box-btn');
    if (boxBtn) {
      boxBtn.classList.remove('box-shake-1', 'box-shake-2');
      void boxBtn.offsetWidth;
      boxBtn.classList.add(bbTapCount === 1 ? 'box-shake-1' : 'box-shake-2');
    }
    return;
  }
  revealGiftNow();
}

function resetBlindBoxForAnother() {
  if (bbTimer !== null) {
    window.clearTimeout(bbTimer);
    bbTimer = null;
  }
  bbTapCount = 0;
  bbUnwrapping = false;
  bbRevealed = null;
  bbInspectGift = null;
  bbTab = 'open';
  renderBlindBox();
}

function updateBlindBoxLiveVisuals() {
  const trimmed = bbWishInput.trim();
  const preview = trimmed ? resolveWishBlindBoxGift(trimmed) : null;
  const cnt = blindBoxCollection.collectedIds.length;
  const total = BLIND_BOX_GIFTS.length;

  const countEl = document.getElementById('bb-wish-count');
  if (countEl) countEl.textContent = `${countChars(bbWishInput)}/${MAX_WISH_LENGTH}`;
  const clearEl = document.getElementById('bb-wish-clear');
  if (clearEl) clearEl.hidden = !trimmed;

  document.querySelectorAll('.bb-preset-chip').forEach((chip) => {
    chip.classList.toggle('active', bbWishInput === chip.dataset.presetText);
  });

  const boxArea = document.getElementById('bb-box-area');
  const badge = document.getElementById('bb-live-badge');
  if (boxArea && badge) {
    boxArea.classList.toggle('has-badge', Boolean(preview));
    if (preview) {
      badge.hidden = false;
      badge.style.background = preview.accentSoft;
      badge.style.borderColor = `${preview.accent}55`;
      badge.style.color = preview.accent;
      badge.innerHTML = `${getGiftSvgMarkup(getGiftArtworkId(preview), 'gift-art-live')}<span id="bb-live-tag"></span>`;
      const tagEl = document.getElementById('bb-live-tag');
      if (tagEl) tagEl.textContent = preview.tag;
    } else {
      badge.hidden = true;
      badge.innerHTML = '';
    }
  }

  const baseFill = document.getElementById('bb-ribbon-base');
  const ribbonV = document.getElementById('bb-ribbon-v');
  if (baseFill) baseFill.setAttribute('fill', preview ? preview.accentSoft : '#E8F1FE');
  if (ribbonV) ribbonV.setAttribute('fill', preview ? preview.accent : '#4285F4');

  const stepColors = ['#4285F4', '#FBBC04', '#34A853'];
  const dots = document.querySelectorAll('#bb-steps .bb-step-dot');
  dots.forEach((dot, i) => {
    dot.style.background = bbTapCount >= i + 1 ? stepColors[i] : 'var(--surface-subtle)';
  });

  const tapBtn = document.getElementById('bb-tap-btn');
  if (tapBtn && !bbUnwrapping) {
    tapBtn.style.background =
      preview && bbTapCount === 0
        ? preview.accent
        : bbTapCount === 2
          ? '#34A853'
          : bbTapCount === 1
            ? '#EA4335'
            : '#4285F4';
    tapBtn.textContent =
      preview && bbTapCount === 0
        ? '搖三下開願望卡'
        : BB_PROMPTS[bbTapCount] ?? BB_PROMPTS[0];
  }

  const hintEl = document.getElementById('bb-hint');
  if (hintEl) {
    hintEl.textContent = preview
      ? '偵測到願望關鍵字，盲盒上方圖示已自動切換！'
      : cnt >= total
        ? '7 款祝福已全部收藏！仍可繼續抽卡或寫下專屬願望。'
        : `留空可抽 7 款工程師驚喜（剩 ${total - cnt} 款未解鎖）`;
  }
}

function renderBlindBox() {
  syncBlindBoxHeader();
  const collectedSet = new Set(blindBoxCollection.collectedIds);
  const cnt = blindBoxCollection.collectedIds.length;
  const total = BLIND_BOX_GIFTS.length;
  const customWishes = blindBoxCollection.customWishes ?? [];

  if (bbTab === 'collection') {
    if (bbInspectGift) {
      renderGiftCardView(bbInspectGift, true, null);
      return;
    }
    bbBody.innerHTML = '';

    if (customWishes.length > 0) {
      const head = document.createElement('div');
      head.className = 'bb-col-section-head';
      head.innerHTML = '<span>專屬許願卡</span>';
      const num = document.createElement('span');
      num.className = 'bb-col-section-count';
      num.textContent = `${customWishes.length} 張`;
      head.appendChild(num);
      bbBody.appendChild(head);

      const customGrid = document.createElement('div');
      customGrid.className = 'bb-col-grid';
      for (const gift of customWishes) {
        const wrap = document.createElement('div');
        wrap.className = 'bb-col-card-wrap';

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'bb-wish-del-btn';
        delBtn.setAttribute('aria-label', `刪除願望卡 ${gift.title}`);
        delBtn.textContent = '×';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          blindBoxCollection = removeCustomWish(blindBoxCollection, gift.id);
          renderBlindBox();
        });
        wrap.appendChild(delBtn);

        const itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.className = 'bb-col-item';
        itemBtn.style.borderColor = `${gift.accent}55`;
        const iconDiv = document.createElement('div');
        iconDiv.className = 'bb-col-icon';
        iconDiv.style.background = gift.accentSoft;
        iconDiv.innerHTML = getGiftSvgMarkup(getGiftArtworkId(gift), 'gift-art-sm');
        const nameEl = document.createElement('span');
        nameEl.className = 'bb-col-name';
        nameEl.textContent = gift.title;
        const tagEl = document.createElement('span');
        tagEl.className = 'bb-col-tag';
        tagEl.style.color = gift.accent;
        tagEl.textContent = gift.tag;
        itemBtn.append(iconDiv, nameEl, tagEl);
        itemBtn.addEventListener('click', () => {
          bbInspectGift = gift;
          renderBlindBox();
        });
        wrap.appendChild(itemBtn);
        customGrid.appendChild(wrap);
      }
      bbBody.appendChild(customGrid);
    }

    const classicHead = document.createElement('div');
    classicHead.className = 'bb-col-section-head';
    classicHead.innerHTML = '<span>經典驚喜 7 款</span>';
    const classicNum = document.createElement('span');
    classicNum.className = 'bb-col-section-count';
    classicNum.textContent = `${cnt}/${total}`;
    classicHead.appendChild(classicNum);
    bbBody.appendChild(classicHead);

    const progressTrack = document.createElement('div');
    progressTrack.className = 'bb-progress-track';
    const progressFill = document.createElement('div');
    progressFill.className = 'bb-progress-fill';
    progressFill.style.width = `${(cnt / total) * 100}%`;
    progressTrack.appendChild(progressFill);
    bbBody.appendChild(progressTrack);

    const grid = document.createElement('div');
    grid.className = 'bb-col-grid';
    for (const gift of BLIND_BOX_GIFTS) {
      const unlocked = collectedSet.has(gift.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bb-col-item ${unlocked ? '' : 'is-locked'}`;
      if (unlocked) {
        btn.style.borderColor = `${gift.accent}44`;
      } else {
        btn.disabled = true;
      }
      const iconDiv = document.createElement('div');
      iconDiv.className = 'bb-col-icon';
      if (unlocked) {
        iconDiv.style.background = gift.accentSoft;
        iconDiv.innerHTML = getGiftSvgMarkup(gift.id, 'gift-art-sm');
      } else {
        iconDiv.textContent = '🔒';
      }
      const nameEl = document.createElement('span');
      nameEl.className = 'bb-col-name';
      nameEl.textContent = unlocked ? gift.title : `第 0${gift.index} 號驚喜`;
      const tagEl = document.createElement('span');
      tagEl.className = 'bb-col-tag';
      if (unlocked) tagEl.style.color = gift.accent;
      tagEl.textContent = unlocked ? '點開查看 / 下載' : '尚未解鎖';
      btn.append(iconDiv, nameEl, tagEl);
      if (unlocked) {
        btn.addEventListener('click', () => {
          bbInspectGift = gift;
          renderBlindBox();
        });
      }
      grid.appendChild(btn);
    }
    bbBody.appendChild(grid);
    return;
  }

  if (bbRevealed) {
    renderGiftCardView(bbRevealed.gift, false, bbRevealed);
    return;
  }

  bbBody.innerHTML = `
    <div class="bb-stage">
      <div class="bb-wish-box">
        <div class="bb-wish-head">
          <label for="blindbox-wish-input" class="bb-wish-label">輸入願望（上方圖示自動變換）</label>
          <div class="bb-wish-meta">
            <button type="button" id="bb-wish-clear" class="bb-wish-clear" hidden>清除</button>
            <span id="bb-wish-count">0/${MAX_WISH_LENGTH}</span>
          </div>
        </div>
        <input id="blindbox-wish-input" type="text" class="bb-wish-input" placeholder="留空抽 7 款工程師驚喜，或輸入富婆 / 718 / 萬倍返還" />
        <div class="bb-preset-row" id="bb-preset-row" role="group" aria-label="快速許願範本"></div>
      </div>

      <div class="bb-box-area" id="bb-box-area">
        <div class="bb-live-badge" id="bb-live-badge" aria-live="polite" hidden></div>
        ${bbUnwrapping ? `
          <span class="confetti-dot" style="background:#4285F4;--tx:-68px;--ty:-52px"></span>
          <span class="confetti-dot" style="background:#EA4335;--tx:66px;--ty:-48px"></span>
          <span class="confetti-dot" style="background:#FBBC04;--tx:-44px;--ty:-76px"></span>
          <span class="confetti-dot" style="background:#34A853;--tx:42px;--ty:-74px"></span>
          <span class="confetti-dot" style="background:#EA4335;--tx:-82px;--ty:6px"></span>
          <span class="confetti-dot" style="background:#4285F4;--tx:82px;--ty:8px"></span>
        ` : ''}
        <button type="button" id="bb-box-btn" class="bb-box-btn" aria-label="點擊拆開聖誕禮物" ${bbUnwrapping ? 'disabled' : ''}>
          <svg viewBox="0 0 180 180" class="bb-box-svg">
            <rect x="30" y="76" width="120" height="82" rx="14" fill="#FFFFFF" stroke="rgba(16,35,61,0.12)" stroke-width="2.5"/>
            <rect id="bb-ribbon-base" x="30" y="140" width="120" height="18" rx="8" fill="#E8F1FE"/>
            <rect id="bb-ribbon-v" x="78" y="76" width="24" height="82" fill="#4285F4"/>
            <circle cx="52" cy="108" r="4" fill="#34A853" opacity="0.7"/>
            <circle cx="128" cy="126" r="4" fill="#FBBC04" opacity="0.85"/>
            <circle cx="55" cy="134" r="3" fill="#EA4335" opacity="0.7"/>
            <g class="${bbUnwrapping ? 'box-lid-pop' : ''}">
              <rect x="20" y="54" width="140" height="30" rx="10" fill="#EA4335"/>
              <rect x="76" y="54" width="28" height="30" fill="#FBBC04"/>
              <ellipse cx="70" cy="44" rx="22" ry="13" transform="rotate(-18 70 44)" fill="#34A853"/>
              <ellipse cx="110" cy="44" rx="22" ry="13" transform="rotate(18 110 44)" fill="#4285F4"/>
              <circle cx="90" cy="48" r="9" fill="#FBBC04"/>
            </g>
          </svg>
        </button>
      </div>
      <div class="bb-steps" id="bb-steps" aria-label="拆禮物進度 ${bbTapCount}/3">
        <span class="bb-step-dot"></span>
        <span class="bb-step-dot"></span>
        <span class="bb-step-dot"></span>
      </div>
      <div class="bb-open-row">
        <button type="button" id="bb-tap-btn" class="bb-tap-btn" ${bbUnwrapping ? 'disabled' : ''}>${bbUnwrapping ? '拆開中…' : (BB_PROMPTS[bbTapCount] ?? BB_PROMPTS[0])}</button>
        <button type="button" id="bb-auto-btn" class="bb-auto-btn" ${bbUnwrapping ? 'disabled' : ''}>直接自動開</button>
      </div>
      <p class="bb-hint" id="bb-hint"></p>
    </div>
  `;

  const wishInputEl = document.getElementById('blindbox-wish-input');
  wishInputEl.value = bbWishInput;
  wishInputEl.addEventListener('input', () => {
    bbWishInput = clampWishText(wishInputEl.value);
    if (wishInputEl.value !== bbWishInput) wishInputEl.value = bbWishInput;
    updateBlindBoxLiveVisuals();
  });

  document.getElementById('bb-wish-clear').addEventListener('click', () => {
    bbWishInput = '';
    wishInputEl.value = '';
    updateBlindBoxLiveVisuals();
    wishInputEl.focus();
  });

  const presetRow = document.getElementById('bb-preset-row');
  for (const preset of BLIND_BOX_WISH_PRESETS) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'bb-preset-chip';
    chip.dataset.presetText = preset.text;
    chip.textContent = `${preset.badge} ${preset.label}`;
    chip.addEventListener('click', () => {
      bbWishInput = preset.text;
      wishInputEl.value = bbWishInput;
      updateBlindBoxLiveVisuals();
    });
    presetRow.appendChild(chip);
  }

  document.getElementById('bb-box-btn').addEventListener('click', handleBlindBoxTap);
  document.getElementById('bb-tap-btn').addEventListener('click', handleBlindBoxTap);
  document.getElementById('bb-auto-btn').addEventListener('click', revealGiftNow);
  updateBlindBoxLiveVisuals();
}

btnBlindBox.addEventListener('click', () => {
  const seedWish = (state.savedWish || state.wishDraft || '').trim();
  if (seedWish && !bbWishInput.trim()) {
    bbWishInput = clampWishText(seedWish);
  }
  blindBoxModal.hidden = false;
  renderBlindBox();
});
document.getElementById('btn-close-blindbox').addEventListener('click', () => {
  blindBoxModal.hidden = true;
});
blindBoxModal.addEventListener('click', (e) => {
  if (e.target === blindBoxModal) blindBoxModal.hidden = true;
});
bbTabOpen.addEventListener('click', () => {
  bbTab = 'open';
  bbInspectGift = null;
  renderBlindBox();
});
bbTabCol.addEventListener('click', () => {
  bbTab = 'collection';
  renderBlindBox();
});
syncBlindBoxHeader();

function buildDecorHTML() {
  const topperButtons = TOPPER_META.map(
    (item) => `<button type="button" class="topper-btn ${state.topper === item.id ? 'active' : ''}" aria-pressed="${state.topper === item.id}" data-topper="${item.id}">
      ${TOPPER_ICON_SVG[item.id]}
      <span class="ornament-label">${item.label}</span>
    </button>`,
  ).join('');

  const buttons = ORNAMENT_META.map(
    (item) => `<button type="button" class="ornament-btn ${state.selectedOrnament === item.id ? 'active' : ''}" aria-pressed="${state.selectedOrnament === item.id}" data-ornament="${item.id}">
      ${ORNAMENT_ICON_SVG[item.id]}
      <span class="ornament-label">${item.label}</span>
    </button>`,
  ).join('');

  return `
    <div class="stack">
      <div>
        <div class="section-row">
          <span class="wish-label">樹頂造型</span>
          <span class="panel-tag">聯動背景色</span>
        </div>
        <div class="topper-grid">${topperButtons}</div>
        <div class="custom-topper-row">
          <button type="button" class="upload-btn ${state.topper === 'custom' ? 'active' : ''}" data-action="upload-topper">
            ${state.customTopperUrl ? '更換角色圖' : '上傳自訂角色圖'}
          </button>
          ${state.customTopperUrl ? `<img class="custom-thumb" data-custom-thumb alt="自訂樹頂預覽" /><button type="button" class="custom-remove-btn" data-action="clear-custom-topper">移除</button>` : ''}
        </div>
      </div>
      <div class="divider"></div>
      <div class="section-row">
        <span>選擇掛飾後點樹上</span>
        <span class="panel-tag" data-ornament-count>${state.ornamentCount}/${MAX_ORNAMENTS}</span>
      </div>
      <div class="ornament-grid">${buttons}</div>
      <div class="action-row">
        <button type="button" class="action-btn accent" data-action="auto-hang" ${state.ornamentCount >= MAX_ORNAMENTS ? 'disabled' : ''}>＋ 自動掛上</button>
        <button type="button" class="action-btn" data-action="clear-ornaments" ${state.ornamentCount === 0 ? 'disabled' : ''}>清除裝飾</button>
      </div>
      <div class="ornament-mode-bar" ${state.selectedOrnament ? '' : 'hidden'}>
        <span>掛飾模式：點樹掛上</span>
        <button type="button" class="mode-cancel-btn" data-action="cancel-ornament">取消</button>
      </div>
      <div class="divider"></div>
      <button type="button" class="toggle-btn ${state.autoRotate ? 'active' : ''}" aria-pressed="${state.autoRotate}" data-toggle="rotate">
        <span>自動旋轉</span><span class="panel-tag">${state.autoRotate ? 'ON' : 'OFF'}</span>
      </button>
    </div>
  `;
}

// Build a single persistent hand-camera preview node so desktop/mobile share one stream & loop
function createHandPreviewSection() {
  const wrap = document.createElement('div');
  wrap.className = 'hand-block';

  const head = document.createElement('div');
  head.className = 'hand-head';
  const title = document.createElement('span');
  title.className = 'wish-label';
  title.textContent = '手勢魔法';
  const headRight = document.createElement('div');
  headRight.className = 'hand-head-right';
  const badge = document.createElement('span');
  badge.className = 'hand-badge';
  badge.hidden = true;
  const howToBtn = document.createElement('button');
  howToBtn.type = 'button';
  howToBtn.className = 'hand-help-btn';
  howToBtn.textContent = '怎麼玩';
  howToBtn.addEventListener('click', openHowToModal);
  headRight.append(badge, howToBtn);
  head.append(title, headRight);

  const tip = document.createElement('div');
  tip.className = 'hand-tip';
  tip.textContent = '捏合掛飾 · 張掌風雪 · 握拳切燈';

  const box = document.createElement('div');
  box.className = 'hand-box';
  const video = document.createElement('video');
  video.className = 'hand-video';
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;
  const canvas = document.createElement('canvas');
  canvas.className = 'hand-canvas';

  const placeholder = document.createElement('div');
  placeholder.className = 'hand-placeholder';
  placeholder.textContent = '按下下方按鈕後才會要求攝影機權限';

  const loading = document.createElement('div');
  loading.className = 'hand-loading';
  loading.hidden = true;

  box.append(video, canvas, placeholder, loading);

  const statusLine = document.createElement('div');
  statusLine.className = 'hand-status';
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');
  const dot = document.createElement('span');
  dot.className = 'hand-dot';
  dot.setAttribute('aria-hidden', 'true');
  const statusText = document.createElement('span');
  statusText.textContent = '尚未開啟攝影機';
  statusLine.append(dot, statusText);

  const modeRow = document.createElement('div');
  modeRow.className = 'hand-mode-row';
  modeRow.setAttribute('role', 'group');
  modeRow.setAttribute('aria-label', '旋轉靈敏度模式');
  const modeButtons = ROTATION_MODE_LIST.map((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hand-mode-btn';
    btn.dataset.modeId = m.id;
    btn.textContent = m.label;
    modeRow.appendChild(btn);
    return btn;
  });

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'hand-btn';
  toggleBtn.textContent = '開啟手勢魔法';

  const funRow = document.createElement('div');
  funRow.className = 'hand-fun-row';
  const testMiddleBtn = document.createElement('button');
  testMiddleBtn.type = 'button';
  testMiddleBtn.className = 'hand-fun-btn';
  testMiddleBtn.textContent = '試玩：比中指';
  testMiddleBtn.addEventListener('click', () => {
    if (state.angryMode) exitAngryMode();
    else enterAngryMode();
  });
  const testThreeBtn = document.createElement('button');
  testThreeBtn.type = 'button';
  testThreeBtn.className = 'hand-fun-btn is-accent';
  testThreeBtn.textContent = '試玩：比三數羊';
  testThreeBtn.addEventListener('click', () => triggerSheepParade());
  const testXBtn = document.createElement('button');
  testXBtn.type = 'button';
  testXBtn.className = 'hand-fun-btn is-x';
  testXBtn.textContent = '試玩：中指捏 X';
  testXBtn.addEventListener('click', () => {
    sceneHandle.triggerXFlash();
    showNotice('中指捏合：顯示 X 動畫');
  });
  const testColorBtn = document.createElement('button');
  testColorBtn.type = 'button';
  testColorBtn.className = 'hand-fun-btn';
  testColorBtn.textContent = '試玩：自動換色';
  testColorBtn.addEventListener('click', () => toggleAutoColorCycle());
  funRow.append(testMiddleBtn, testThreeBtn, testXBtn, testColorBtn);

  const note = document.createElement('p');
  note.className = 'hand-note';
  note.textContent = '影像僅於本機瀏覽器辨識，不會上傳。需於 HTTPS 或 localhost 開啟。';

  wrap.append(head, tip, box, statusLine, modeRow, toggleBtn, funRow, note);

  const syncModeBtns = (activeId) => {
    for (const btn of modeButtons) {
      const isActive = btn.dataset.modeId === activeId;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    }
  };

  let lastSnapshot = null;
  let lastPinchPt = null;

  const syncFunHandUI = () => {
    const gesture = lastSnapshot?.activeGesture ?? 'none';
    const isAngry = gesture === 'middle_finger' || lastSnapshot?.funGesture === 'middle_finger' || state.angryMode;
    const isThree = gesture === 'three' || lastSnapshot?.funGesture === 'three';
    const isPinch = gesture === 'pinch_drag';
    const isPalm = gesture === 'open_palm';
    const isFist = gesture === 'fist';
    const isX = gesture === 'middle_pinch';
    const isColor = gesture === 'ring_pinch' || state.autoColorCycle;
    const isRotating = lastSnapshot?.status === 'rotating';

    tip.classList.remove('is-angry', 'is-x', 'is-pinch', 'is-fist', 'is-palm', 'is-color', 'is-rotating');
    if (isAngry) tip.classList.add('is-angry');
    else if (isX) tip.classList.add('is-x');
    else if (isPinch) tip.classList.add('is-pinch');
    else if (isFist) tip.classList.add('is-fist');
    else if (isPalm) tip.classList.add('is-palm');
    else if (isColor) tip.classList.add('is-color');
    else if (isRotating || isThree) tip.classList.add('is-rotating');

    tip.textContent = isAngry
      ? '超生氣！切換紅色銀河模式'
      : isX
        ? '中指捏合！顯示 X 動畫'
        : isPinch
          ? '捏合掛飾中 · 放開自動吸附'
          : isFist
            ? '握拳切燈！再張手可再切'
            : isPalm
              ? '張掌風雪 · 越高越大 / 揮動吹風'
              : isThree
                ? '數羊中！一隻、兩隻、三隻羊'
                : state.autoColorCycle
                  ? '自動換色中 · 無名指再捏可停'
                  : '捏合掛飾 · 張掌風雪 · 握拳切燈';

    box.classList.toggle('is-angry', isAngry);
    box.classList.toggle('is-x', !isAngry && isX);
    box.classList.toggle('is-pinch', !isAngry && isPinch);
    box.classList.toggle('is-fist', !isAngry && isFist);
    box.classList.toggle('is-palm', !isAngry && isPalm);
    box.classList.toggle('is-color', !isAngry && !isPalm && isColor);
    testMiddleBtn.classList.toggle('is-angry', state.angryMode);
    testMiddleBtn.textContent = state.angryMode ? '消消氣' : '試玩：比中指';
    testColorBtn.classList.toggle('is-color', state.autoColorCycle);
    testColorBtn.setAttribute('aria-pressed', String(state.autoColorCycle));
    testColorBtn.textContent = state.autoColorCycle ? '停止換色' : '試玩：自動換色';
  };

  const tracker = new HandTrackerController(
    (snap) => {
      lastSnapshot = snap;
      const isLoading = snap.status === 'loading_camera' || snap.status === 'loading_model';
      const isError = snap.status === 'error';
      const isRotating = snap.status === 'rotating';
      const isDetected = snap.status === 'hand_detected' || isRotating;
      const gesture = snap.activeGesture ?? 'none';
      const isAngry = gesture === 'middle_finger' || snap.funGesture === 'middle_finger' || state.angryMode;
      const isThree = gesture === 'three' || snap.funGesture === 'three';
      const isPinch = gesture === 'pinch_drag';
      const isPalm = gesture === 'open_palm';
      const isFist = gesture === 'fist';
      const isX = gesture === 'middle_pinch';
      const isColor = gesture === 'ring_pinch' || state.autoColorCycle;

      video.classList.toggle('is-active', snap.active);
      placeholder.hidden = snap.active;
      loading.hidden = !isLoading;
      loading.textContent = snap.message;

      box.classList.toggle('is-rotating', !isAngry && !isPinch && !isFist && !isPalm && !isX && !isColor && (isRotating || isThree));
      box.classList.toggle('is-detected', !isAngry && !isPinch && !isFist && !isPalm && !isX && !isColor && isDetected && !isRotating && !isThree);
      statusLine.classList.toggle('is-error', isError);
      statusText.textContent = snap.message;
      dot.style.background = isAngry || isX
        ? '#ff3b30'
        : isPinch || isFist
          ? '#FBBC04'
          : isPalm || isColor
            ? '#4285F4'
            : isThree || isRotating
              ? '#34A853'
              : isDetected
                ? '#4285F4'
                : isError
                  ? '#EA4335'
                  : isLoading
                    ? '#FBBC04'
                    : '#5a7496';

      if (snap.delegate) {
        badge.hidden = false;
        badge.textContent = snap.delegate === 'CPU' ? 'CPU 備援' : 'GPU';
      } else {
        badge.hidden = true;
      }

      syncFunHandUI();
      syncModeBtns(snap.rotationMode);
      toggleBtn.classList.toggle('is-active', snap.active);
      toggleBtn.textContent = snap.active ? '關閉攝影機' : '開啟手勢魔法';
    },
    (evt) => {
      sceneHandle.setGestureRotationState(evt.active, evt.velocity, evt.coastDamping);
      if (evt.active && evt.deltaRotation !== 0) {
        sceneHandle.rotateBy(evt.deltaRotation);
      }
    },
    (funEvt) => {
      if (funEvt.active === 'middle_finger') {
        enterAngryMode();
      } else if (funEvt.active === 'none' && state.angryMode) {
        clearAngryCooldown();
        angryCooldownTimer = window.setTimeout(() => {
          exitAngryMode();
        }, 3600);
      }
      if (funEvt.justTriggered === 'three') {
        triggerSheepParade();
      }
    },
    (actionEvt) => {
      const pickKind = () =>
        state.selectedOrnament ?? ORNAMENT_META[state.ornamentCount % ORNAMENT_META.length].id;

      if (actionEvt.activeGesture === 'pinch_drag' && actionEvt.pinchPoint) {
        const kind = pickKind();
        lastPinchPt = actionEvt.pinchPoint;
        if (state.formation !== 'tree') {
          state.formation = 'tree';
          sceneHandle.setOptions({ formation: 'tree' });
        }
        sceneHandle.setPinchPreview(true, kind, actionEvt.pinchPoint.x, actionEvt.pinchPoint.y);
      } else {
        sceneHandle.setPinchPreview(false, pickKind(), 0.5, 0.5);
      }

      if (actionEvt.events.pinchReleased) {
        const dropPt = actionEvt.pinchPoint ?? lastPinchPt;
        lastPinchPt = null;
        if (dropPt) {
          const kind = pickKind();
          const label = ORNAMENT_META.find((o) => o.id === kind)?.label ?? '掛飾';
          const ok = sceneHandle.commitPinchOrnament(kind, dropPt.x, dropPt.y);
          if (ok) showNotice(`已捏合掛上「${label}」`);
        }
      }

      sceneHandle.setSnowWind(
        actionEvt.snowWind.active,
        actionEvt.snowWind.density,
        actionEvt.snowWind.windX,
      );

      if (actionEvt.events.fistTriggered) {
        actions.cycleLight();
        showNotice(`握拳切燈：${BRIGHTNESS_LABEL[state.brightness]}`);
      }

      if (actionEvt.events.middlePinchTriggered) {
        sceneHandle.triggerXFlash();
        showNotice('中指捏合：顯示 X 動畫');
      }

      if (actionEvt.events.ringPinchTriggered) {
        toggleAutoColorCycle();
      }
    },
  );

  syncModeBtns(tracker.getSnapshot().rotationMode);
  for (const btn of modeButtons) {
    btn.addEventListener('click', () => tracker.setRotationMode(btn.dataset.modeId));
  }

  tracker.attachElements(video, canvas);
  toggleBtn.addEventListener('click', () => {
    const snap = tracker.getSnapshot();
    const isLoading = snap.status === 'loading_camera' || snap.status === 'loading_model';
    if (snap.active || isLoading) tracker.stop();
    else tracker.start();
  });

  window.addEventListener('beforeunload', () => {
    clearAngryCooldown();
    stopAutoColorCycle();
    tracker.dispose();
  });
  return { node: wrap, tracker, syncFunHandUI };
}

const handPreview = createHandPreviewSection();

// Safely builds wish controls using DOM properties (never interpolating user text into HTML)
function createWishGestureNode(textareaId, includeHandSlot = true) {
  const wrap = document.createElement('div');
  wrap.className = 'stack';

  const wishBlock = document.createElement('div');
  const wishHeader = document.createElement('div');
  wishHeader.className = 'wish-header';

  const label = document.createElement('label');
  label.className = 'wish-label';
  label.htmlFor = textareaId;
  label.textContent = '寄一個願望';

  const headerRight = document.createElement('div');
  headerRight.className = 'wish-header-right';

  const autoBtn = document.createElement('button');
  autoBtn.type = 'button';
  autoBtn.className = `wish-auto-btn ${state.autoWishEnabled ? 'active' : ''}`;
  autoBtn.dataset.wishAutoBtn = '';
  autoBtn.setAttribute('aria-pressed', String(state.autoWishEnabled));
  autoBtn.textContent = `自動聯動：${state.autoWishEnabled ? '開' : '關'}`;
  autoBtn.addEventListener('click', () => {
    state.autoWishEnabled = !state.autoWishEnabled;
    syncWishAutoBtns();
    showNotice(state.autoWishEnabled ? '已開啟願望自動聯動' : '已關閉願望自動聯動');
    if (state.autoWishEnabled) scheduleWishAutoSync();
  });

  const counter = document.createElement('span');
  counter.className = 'panel-tag';
  counter.dataset.wishCounter = '';
  counter.textContent = `${countChars(state.wishDraft)}/${MAX_WISH_LENGTH}`;

  headerRight.append(autoBtn, counter);
  wishHeader.append(label, headerRight);

  const textarea = document.createElement('textarea');
  textarea.id = textareaId;
  textarea.className = 'wish-input';
  textarea.rows = 3;
  textarea.placeholder = '試試輸入：富婆、超跑 718、財富系統萬倍返還 ✨';
  textarea.value = state.wishDraft;
  textarea.dataset.wishInput = '';
  textarea.addEventListener('input', () => {
    const clamped = clampWishText(textarea.value);
    if (textarea.value !== clamped) textarea.value = clamped;
    state.wishDraft = clamped;
    syncWishCounters();
    scheduleWishAutoSync();
  });

  const presetRow = document.createElement('div');
  presetRow.className = 'wish-preset-row';
  presetRow.setAttribute('role', 'group');
  presetRow.setAttribute('aria-label', '熱門願望範本');
  for (const preset of WISH_PRESETS) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'wish-preset-chip';
    chip.textContent = `${preset.badge} ${preset.label}`;
    chip.addEventListener('click', () => handleSelectWishPreset(preset.text));
    presetRow.appendChild(chip);
  }

  const wishActions = document.createElement('div');
  wishActions.className = 'wish-actions';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'action-btn primary flex-1';
  saveBtn.textContent = '保存願望';
  saveBtn.addEventListener('click', handleSaveWish);

  const cardBtn = document.createElement('button');
  cardBtn.type = 'button';
  cardBtn.className = 'action-btn accent';
  cardBtn.textContent = '聖誕卡';
  cardBtn.addEventListener('click', handleExportCard);

  wishActions.append(saveBtn, cardBtn);
  wishBlock.append(wishHeader, textarea, presetRow, wishActions);

  const divider = document.createElement('div');
  divider.className = 'divider';

  const handSlot = document.createElement('div');
  handSlot.dataset.handSlot = '';
  if (includeHandSlot) handSlot.appendChild(handPreview.node);

  wrap.append(wishBlock, divider, handSlot);
  return wrap;
}

const decorContainer = document.querySelector('[data-decor-content]');
const wishGestureContainer = document.querySelector('[data-wish-gesture-content]');
const mobileBackdrop = document.getElementById('mobile-backdrop');
const mobileSheetTitle = document.getElementById('mobile-sheet-title');
const mobileSheetBody = document.getElementById('mobile-sheet-body');
let activeMobileSheet = null;

// Mount desktop wish panel once so typing never loses focus when other controls change
const desktopWishNode = createWishGestureNode('wish-input-desktop', true);
wishGestureContainer.appendChild(desktopWishNode);
const desktopHandSlot = desktopWishNode.querySelector('[data-hand-slot]');

function syncWishCounters() {
  const txt = `${countChars(state.wishDraft)}/${MAX_WISH_LENGTH}`;
  document.querySelectorAll('[data-wish-counter]').forEach((el) => {
    el.textContent = txt;
  });
}

function syncWishAutoBtns() {
  document.querySelectorAll('[data-wish-auto-btn]').forEach((btn) => {
    btn.classList.toggle('active', state.autoWishEnabled);
    btn.setAttribute('aria-pressed', String(state.autoWishEnabled));
    btn.textContent = `自動聯動：${state.autoWishEnabled ? '開' : '關'}`;
  });
}

function syncWishInputs() {
  document.querySelectorAll('[data-wish-input]').forEach((el) => {
    if (el.value !== state.wishDraft) el.value = state.wishDraft;
  });
  syncWishCounters();
  syncWishAutoBtns();
}

function syncOrnamentCounts() {
  btnMobileDecor.textContent = `裝飾盤 (${state.ornamentCount})`;
  document.querySelectorAll('[data-ornament-count]').forEach((el) => {
    el.textContent = `${state.ornamentCount}/${MAX_ORNAMENTS}`;
  });
  document.querySelectorAll('[data-action="auto-hang"]').forEach((btn) => {
    btn.disabled = state.ornamentCount >= MAX_ORNAMENTS;
  });
  document.querySelectorAll('[data-action="clear-ornaments"]').forEach((btn) => {
    btn.disabled = state.ornamentCount === 0;
  });
}

function bindDecorEvents(root, isMobileSheet) {
  root.querySelectorAll('[data-topper]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.setTopper(btn.dataset.topper);
    });
  });
  root.querySelectorAll('[data-action="upload-topper"]').forEach((btn) => {
    btn.addEventListener('click', () => fileInput.click());
  });
  root.querySelectorAll('[data-action="clear-custom-topper"]').forEach((btn) => {
    btn.addEventListener('click', () => actions.clearCustomTopper());
  });
  if (state.customTopperUrl) {
    root.querySelectorAll('[data-custom-thumb]').forEach((img) => {
      img.src = state.customTopperUrl;
    });
  }
  root.querySelectorAll('[data-ornament]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.ornament;
      state.formation = 'tree';
      const next = state.selectedOrnament === id ? null : id;
      state.selectedOrnament = next;
      if (next) {
        const label = ORNAMENT_META.find((o) => o.id === next)?.label ?? '掛飾';
        showNotice(`點擊樹上即可掛上「${label}」`);
        if (isMobileSheet) closeMobileSheet();
      }
      syncUI();
    });
  });
  root.querySelectorAll('[data-action="auto-hang"]').forEach((btn) => {
    btn.addEventListener('click', () => actions.autoHangOrnament());
  });
  root.querySelectorAll('[data-action="clear-ornaments"]').forEach((btn) => {
    btn.addEventListener('click', () => actions.clearOrnaments());
  });
  root.querySelectorAll('[data-action="cancel-ornament"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedOrnament = null;
      syncUI();
    });
  });
  root.querySelectorAll('[data-toggle="rotate"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.autoRotate = !state.autoRotate;
      syncUI();
    });
  });
}

const btnSnow = document.getElementById('btn-snow');
const btnLight = document.getElementById('btn-light');
const btnGalaxy = document.getElementById('btn-galaxy');
const btnGather = document.getElementById('btn-gather');
const btnReset = document.getElementById('btn-reset');
const themeBtns = document.querySelectorAll('[data-theme-btn]');

function syncUI() {
  appShell.classList.toggle('theme-champagne', state.theme === 'champagne');
  appShell.classList.toggle('theme-aurora', state.theme === 'aurora');
  appShell.classList.toggle('theme-nailong', state.theme === 'nailong');
  appShell.classList.toggle('theme-omnitrix', state.theme === 'omnitrix');
  appShell.classList.toggle('theme-bikini', state.theme === 'bikini');
  appShell.classList.toggle('theme-angry', state.theme === 'angry');
  appShell.classList.toggle('theme-custom-dark', state.theme === 'custom' && Boolean(state.customPalette?.isDark));

  if (state.theme === 'custom' && state.customPalette) {
    const p = state.customPalette;
    appShell.style.setProperty('--bg-top', p.bgTop);
    appShell.style.setProperty('--bg-mid', p.bgMid);
    appShell.style.setProperty('--bg-bottom', p.bgBottom);
    appShell.style.setProperty('--ink-primary', p.inkPrimary);
    appShell.style.setProperty('--ink-secondary', p.inkSecondary);
    appShell.style.setProperty('--ink-muted', p.inkMuted);
    appShell.style.setProperty('--surface', p.surface);
    appShell.style.setProperty('--surface-subtle', p.surfaceSubtle);
    appShell.style.setProperty('--surface-hover', p.surfaceHover);
    appShell.style.setProperty('--hairline', p.hairline);
    appShell.style.setProperty('--glow-inner', p.glowInner);
    appShell.style.setProperty('--glow-mid', p.glowMid);
    appShell.style.setProperty('--glow-outer', p.glowOuter);
    appShell.style.setProperty('--btn-active-bg', p.btnActiveBg);
    appShell.style.setProperty('--btn-active-fg', p.btnActiveFg);
    appShell.style.setProperty('--accent-bg', p.accentBg);
    appShell.style.setProperty('--accent-fg', p.accentFg);
    appShell.style.setProperty('--wire-color', p.wireColor);
  } else {
    for (const key of CUSTOM_CSS_VAR_KEYS) appShell.style.removeProperty(key);
  }

  snowLayer.style.opacity = state.snowEnabled ? '1' : '0';
  heroSubtitle.textContent = state.angryMode
    ? '喂！竟敢比中指，我超生氣！'
    : state.savedWish || '打造你的互動聖誕樹';
  syncWishMatchRow();
  desktopHint.textContent = state.selectedOrnament
    ? '點樹掛飾 · 拖曳可旋轉'
    : '拖曳左右旋轉 · 滾輪縮放 · 雙擊置中';
  renderStringBulbs();
  syncFunBanners();
  handPreview.syncFunHandUI();

  sceneHandle.setOptions({
    theme: state.theme,
    topper: state.topper,
    customTopperUrl: state.customTopperUrl,
    customPalette: state.customPalette,
    brightness: state.brightness,
    formation: state.formation,
    autoRotate: state.autoRotate,
    snowEnabled: state.snowEnabled,
    selectedOrnament: state.selectedOrnament,
    angryMode: state.angryMode,
  });

  btnSnow.textContent = `下雪：${state.snowEnabled ? '開' : '關'}`;
  btnSnow.classList.toggle('is-active', state.snowEnabled);
  btnSnow.setAttribute('aria-pressed', String(state.snowEnabled));

  btnLight.textContent = `點燈：${BRIGHTNESS_LABEL[state.brightness]}`;
  btnLight.classList.remove('is-soft', 'is-bright');
  if (state.brightness === 'bright') btnLight.classList.add('is-bright');
  else if (state.brightness === 'normal') btnLight.classList.add('is-soft');
  btnLight.setAttribute('aria-pressed', String(state.brightness !== 'soft'));

  btnGalaxy.classList.toggle('is-active', state.formation === 'galaxy');
  btnGalaxy.setAttribute('aria-pressed', String(state.formation === 'galaxy'));
  btnGather.classList.toggle('is-active', state.formation === 'tree');
  btnGather.setAttribute('aria-pressed', String(state.formation === 'tree'));

  themeBtns.forEach((btn) => {
    const active = btn.dataset.themeBtn === state.theme;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  decorContainer.innerHTML = buildDecorHTML();
  bindDecorEvents(decorContainer, false);
  syncOrnamentCounts();
  syncWishInputs();

  if (activeMobileSheet === 'decor') {
    mobileSheetBody.innerHTML = buildDecorHTML();
    bindDecorEvents(mobileSheetBody, true);
  }
}

btnSnow.addEventListener('click', () => actions.toggleSnow());
btnLight.addEventListener('click', () => actions.cycleLight());
btnGalaxy.addEventListener('click', () => actions.setFormation('galaxy'));
btnGather.addEventListener('click', () => actions.setFormation('tree'));
themeBtns.forEach((btn) => {
  btn.addEventListener('click', () => actions.setTheme(btn.dataset.themeBtn));
});
btnExportCard.addEventListener('click', handleExportCard);
btnReset.addEventListener('click', () => actions.resetAll());

function openMobileSheet(kind) {
  activeMobileSheet = kind;
  mobileSheetTitle.textContent = kind === 'decor' ? '裝飾盤' : '願望與手勢';
  mobileBackdrop.hidden = false;
  mobileSheetBody.innerHTML = '';
  if (kind === 'decor') {
    mobileSheetBody.innerHTML = buildDecorHTML();
    bindDecorEvents(mobileSheetBody, true);
  } else {
    const mobileWishNode = createWishGestureNode('wish-input-mobile', false);
    const mobileHandSlot = mobileWishNode.querySelector('[data-hand-slot]');
    mobileHandSlot.appendChild(handPreview.node);
    mobileSheetBody.appendChild(mobileWishNode);
  }
}
function closeMobileSheet() {
  if (activeMobileSheet === 'wish' && desktopHandSlot && handPreview.node.parentElement !== desktopHandSlot) {
    desktopHandSlot.appendChild(handPreview.node);
  }
  activeMobileSheet = null;
  mobileBackdrop.hidden = true;
}

btnMobileDecor.addEventListener('click', () => openMobileSheet('decor'));
document.getElementById('btn-mobile-wish').addEventListener('click', () => openMobileSheet('wish'));
document.getElementById('btn-close-sheet').addEventListener('click', closeMobileSheet);
mobileBackdrop.addEventListener('click', (e) => {
  if (e.target === mobileBackdrop) closeMobileSheet();
});

const togglePanelsBtn = document.getElementById('btn-toggle-panels');
const leftPanel = document.getElementById('panel-decor');
const rightPanel = document.getElementById('panel-gesture');
togglePanelsBtn.addEventListener('click', () => {
  state.panelsOpen = !state.panelsOpen;
  leftPanel.classList.toggle('is-hidden', !state.panelsOpen);
  rightPanel.classList.toggle('is-hidden', !state.panelsOpen);
  togglePanelsBtn.textContent = state.panelsOpen ? '收合側欄' : '展開側欄';
});

syncUI();
