import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import {
  Download,
  Gift,
  HelpCircle,
  ImageDown,
  Lightbulb,
  Minimize2,
  Palette,
  Plus,
  RotateCcw,
  Send,
  Snowflake,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BlindBoxModal } from './components/BlindBoxModal';
import { FestiveBackdrop } from './components/FestiveBackdrop';
import { HandPreviewPanel } from './components/HandPreviewPanel';
import { OrnamentIcon } from './components/OrnamentIcon';
import { TopperIcon } from './components/TopperIcon';
import { TreeCanvas, type TreeCanvasRef } from './components/TreeCanvas';
import { HandTrackerController, type HandTrackerSnapshot } from './hand/handTracker';
import { DEFAULT_ROTATION_MODE, type RotationModeId } from './hand/indexKnobController';
import { MAX_ORNAMENTS, ORNAMENT_META, type OrnamentKind } from './scene/ornaments';
import {
  extractPaletteFromImage,
  TOPPER_META,
  type BuiltinTopperId,
  type CustomThemePalette,
  type TopperKind,
} from './scene/toppers';
import type { LightBrightness, ThemeMode, TreeFormation } from './scene/treeScene';
import {
  BLIND_BOX_GIFTS,
  loadCollection,
  type BlindBoxCollection,
} from './utils/blindBox';
import { SoundFxManager } from './utils/soundFx';
import {
  clampWishText,
  countChars,
  generateChristmasCardPng,
  loadSavedWish,
  MAX_WISH_LENGTH,
  saveWish,
} from './utils/cardExport';
import {
  matchWishToppers,
  WISH_PRESETS,
  type WishMatch,
} from './utils/wishMatcher';

const THEMES: { id: ThemeMode; label: string; dots: string[] }[] = [
  { id: 'classic', label: '經典聖誕', dots: ['#4285F4', '#EA4335', '#FBBC04', '#34A853'] },
  { id: 'champagne', label: '香檳星光', dots: ['#F7D070', '#FFEBB3', '#E6A85C', '#D4A373'] },
  { id: 'aurora', label: '極光雪夜', dots: ['#38BDF8', '#34D399', '#818CF8', '#BAE6FD'] },
];

const BRIGHTNESS_ORDER: LightBrightness[] = ['soft', 'normal', 'bright'];
const BRIGHTNESS_LABEL: Record<LightBrightness, string> = {
  soft: '微光',
  normal: '標準',
  bright: '璀璨',
};

const AUTO_CYCLE_THEMES: ThemeMode[] = [
  'classic',
  'champagne',
  'aurora',
  'nailong',
  'omnitrix',
  'bikini',
];

const HOW_TO_GESTURES: { badge: string; title: string; desc: string; color: string }[] = [
  {
    badge: '☝️',
    title: '食指旋鈕轉樹',
    desc: '豎起食指、收起其餘三指，輕轉手腕即可連續正反轉動聖誕樹。轉動期間暫停其他觸發避免誤按。',
    color: '#34A853',
  },
  {
    badge: '🤏',
    title: '拇指＋食指捏合掛飾',
    desc: '捏合拿起目前選取的裝飾（未選會自動輪替），移動到樹旁會顯示金色吸附圈；放開一次只掛一個。掛飾期間暫停旋轉與切燈。',
    color: '#FBBC04',
  },
  {
    badge: '🖐️',
    title: '張掌控制風雪',
    desc: '張開手掌，手舉越高雪量越大，左右揮動帶動風向；手離開後平滑回到原本設定。',
    color: '#4285F4',
  },
  {
    badge: '✊',
    title: '短暫握拳切燈',
    desc: '握拳切換「微光 → 標準 → 璀璨」，放開保持狀態；需重新張手並冷卻後才能再切，剛入鏡的初始握拳不會誤觸。',
    color: '#F59E0B',
  },
  {
    badge: '❌',
    title: '拇指＋中指捏合（X 動畫）',
    desc: '快速捏合中指與拇指，樹前會彈出發光紅色 X 動畫特效。',
    color: '#EA4335',
  },
  {
    badge: '🎨',
    title: '拇指＋無名指捏合（自動換色）',
    desc: '開啟或關閉自動輪換環境主題與燈光亮度；再捏一次、點選主題或重設即可停止。',
    color: '#6366F1',
  },
  {
    badge: '💢',
    title: '比中指（生氣彩蛋）',
    desc: '切換紅色銀河背景並出現生氣 3D 手勢，放下手約 3.6 秒後恢復，也可點「消消氣」。',
    color: '#FF3B30',
  },
  {
    badge: '🐑',
    title: '比三（數羊彩蛋）',
    desc: '跳出三隻小羊依序數「一隻羊、兩隻羊、三隻羊！」。',
    color: '#10B981',
  },
];

// Stop pointer/touch/wheel propagation so pressing UI buttons never drags the 3D tree
const stopSceneDrag = (e: SyntheticEvent) => {
  e.stopPropagation();
};

export default function App() {
  const treeRef = useRef<TreeCanvasRef | null>(null);

  const [theme, setTheme] = useState<ThemeMode>('classic');
  const [topper, setTopper] = useState<TopperKind>('star');
  const [customTopperUrl, setCustomTopperUrl] = useState<string | null>(null);
  const [customPalette, setCustomPalette] = useState<CustomThemePalette | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [brightness, setBrightness] = useState<LightBrightness>('normal');
  const [formation, setFormation] = useState<TreeFormation>('tree');
  const [autoRotate, setAutoRotate] = useState(true);
  const [snowEnabled, setSnowEnabled] = useState(true);

  const [selectedOrnament, setSelectedOrnament] = useState<OrnamentKind | null>(null);
  const [ornamentCount, setOrnamentCount] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [angryMode, setAngryMode] = useState(false);
  const [sheepCount, setSheepCount] = useState(0);
  const [autoColorCycle, setAutoColorCycle] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);
  const [blindBoxOpen, setBlindBoxOpen] = useState(false);
  const [blindBoxCollection, setBlindBoxCollection] = useState<BlindBoxCollection>(() =>
    loadCollection(),
  );
  const [soundEnabled, setSoundEnabled] = useState(false);
  const soundFxRef = useRef<SoundFxManager | null>(null);
  if (!soundFxRef.current) soundFxRef.current = new SoundFxManager();
  const prevOrnamentCountRef = useRef(0);
  const preAngryRef = useRef<{ theme: ThemeMode; formation: TreeFormation } | null>(null);
  const angryCooldownRef = useRef<number | null>(null);
  const lastPinchPtRef = useRef<{ x: number; y: number } | null>(null);

  const themeRef = useRef(theme);
  themeRef.current = theme;
  const formationRef = useRef(formation);
  formationRef.current = formation;
  const angryModeRef = useRef(angryMode);
  angryModeRef.current = angryMode;
  const selectedOrnamentRef = useRef(selectedOrnament);
  selectedOrnamentRef.current = selectedOrnament;
  const ornamentCountRef = useRef(ornamentCount);
  ornamentCountRef.current = ornamentCount;
  const autoColorCycleRef = useRef(autoColorCycle);
  autoColorCycleRef.current = autoColorCycle;
  const brightnessRef = useRef(brightness);
  brightnessRef.current = brightness;

  const [wishDraft, setWishDraft] = useState<string>(() => loadSavedWish());
  const [savedWish, setSavedWish] = useState<string>(() => loadSavedWish());
  const [autoWishEnabled, setAutoWishEnabled] = useState<boolean>(true);
  const [wishMatches, setWishMatches] = useState<WishMatch[]>(() =>
    matchWishToppers(loadSavedWish()).matches,
  );
  const wishAppliedRef = useRef<boolean>(false);
  const wishSyncSkippedMountRef = useRef<boolean>(false);

  const [desktopPanelsOpen, setDesktopPanelsOpen] = useState(true);
  const [mobileSheet, setMobileSheet] = useState<'none' | 'decor' | 'wish'>('none');

  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);
  const [isExportingCard, setIsExportingCard] = useState(false);

  const noticeTimerRef = useRef<number | null>(null);
  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 2400);
  }, []);
  const showNoticeRef = useRef(showNotice);
  showNoticeRef.current = showNotice;

  const clearAngryCooldown = useCallback(() => {
    if (angryCooldownRef.current !== null) {
      window.clearTimeout(angryCooldownRef.current);
      angryCooldownRef.current = null;
    }
  }, []);

  const enterAngryMode = useCallback(() => {
    clearAngryCooldown();
    if (!angryModeRef.current) {
      preAngryRef.current = {
        theme: themeRef.current === 'angry' ? 'classic' : themeRef.current,
        formation: formationRef.current,
      };
    }
    setAutoColorCycle(false);
    setAngryMode(true);
    setTheme('angry');
    setFormation('galaxy');
    setSelectedOrnament(null);
  }, [clearAngryCooldown]);

  const exitAngryMode = useCallback(() => {
    clearAngryCooldown();
    setAngryMode(false);
    const prev = preAngryRef.current;
    preAngryRef.current = null;
    if (prev) {
      setTheme(prev.theme);
      setFormation(prev.formation);
    } else if (themeRef.current === 'angry') {
      setTheme('classic');
      setFormation('tree');
    }
  }, [clearAngryCooldown]);

  const triggerSheepParade = useCallback(() => {
    setSheepCount(1);
    treeRef.current?.triggerSheepParade();
  }, []);

  const toggleAutoColorCycle = useCallback(() => {
    if (angryModeRef.current) exitAngryMode();
    setAutoColorCycle((prev) => {
      const next = !prev;
      showNoticeRef.current(next ? '已開啟自動換色模式' : '已關閉自動換色模式');
      return next;
    });
  }, [exitAngryMode]);

  useEffect(() => {
    if (!autoColorCycle || angryMode) return;
    const id = window.setInterval(() => {
      setTheme((prev) => {
        const idx = AUTO_CYCLE_THEMES.indexOf(prev);
        return AUTO_CYCLE_THEMES[(idx + 1) % AUTO_CYCLE_THEMES.length];
      });
      setBrightness((prev) => BRIGHTNESS_ORDER[(BRIGHTNESS_ORDER.indexOf(prev) + 1) % BRIGHTNESS_ORDER.length]);
    }, 2600);
    return () => window.clearInterval(id);
  }, [autoColorCycle, angryMode]);

  const [handSnapshot, setHandSnapshot] = useState<HandTrackerSnapshot>({
    status: 'idle',
    message: '尚未開啟攝影機',
    handCount: 0,
    delegate: null,
    active: false,
    knobActive: false,
    rotationMode: DEFAULT_ROTATION_MODE,
    funGesture: 'none',
    activeGesture: 'none',
  });
  const handTrackerRef = useRef<HandTrackerController | null>(null);
  if (!handTrackerRef.current) {
    handTrackerRef.current = new HandTrackerController(
      (snap) => {
        setHandSnapshot(snap);
      },
      (evt) => {
        treeRef.current?.setGestureRotationState(evt.active, evt.velocity, evt.coastDamping);
        if (evt.active && evt.deltaRotation !== 0) {
          treeRef.current?.rotateBy(evt.deltaRotation);
        }
      },
      (funEvt) => {
        if (funEvt.active === 'middle_finger') {
          enterAngryMode();
        } else if (funEvt.active === 'none' && angryModeRef.current) {
          clearAngryCooldown();
          angryCooldownRef.current = window.setTimeout(() => {
            exitAngryMode();
          }, 3600);
        }
        if (funEvt.justTriggered === 'three') {
          triggerSheepParade();
        }
      },
      (actionEvt) => {
        // 1. Pinch-to-hang ornament preview & single-shot commit on release
        const pickKind = (): OrnamentKind =>
          selectedOrnamentRef.current ??
          ORNAMENT_META[ornamentCountRef.current % ORNAMENT_META.length].id;

        if (actionEvt.activeGesture === 'pinch_drag' && actionEvt.pinchPoint) {
          const kind = pickKind();
          lastPinchPtRef.current = actionEvt.pinchPoint;
          if (formationRef.current !== 'tree') setFormation('tree');
          treeRef.current?.setPinchPreview(true, kind, actionEvt.pinchPoint.x, actionEvt.pinchPoint.y);
        } else {
          treeRef.current?.setPinchPreview(false, pickKind(), 0.5, 0.5);
        }

        if (actionEvt.events.pinchReleased) {
          const dropPt = actionEvt.pinchPoint ?? lastPinchPtRef.current;
          lastPinchPtRef.current = null;
          if (dropPt) {
            const kind = pickKind();
            const label = ORNAMENT_META.find((o) => o.id === kind)?.label ?? '掛飾';
            const ok = treeRef.current?.commitPinchOrnament(kind, dropPt.x, dropPt.y) ?? false;
            if (ok) showNoticeRef.current(`已捏合掛上「${label}」`);
          }
        }

        // 2. Open-palm snow density & wind direction (smoothed)
        treeRef.current?.setSnowWind(
          actionEvt.snowWind.active,
          actionEvt.snowWind.density,
          actionEvt.snowWind.windX,
        );

        // 3. Fist brief light toggle
        if (actionEvt.events.fistTriggered) {
          const nextLevel =
            BRIGHTNESS_ORDER[
              (BRIGHTNESS_ORDER.indexOf(brightnessRef.current) + 1) % BRIGHTNESS_ORDER.length
            ];
          setBrightness(nextLevel);
          soundFxRef.current?.playLightToggle(nextLevel);
          showNoticeRef.current(`握拳切燈：${BRIGHTNESS_LABEL[nextLevel]}`);
        }

        // 4. Middle finger + thumb pinch -> X flash animation
        if (actionEvt.events.middlePinchTriggered) {
          treeRef.current?.triggerXFlash();
          showNoticeRef.current('中指捏合：顯示 X 動畫');
        }

        // 5. Ring finger + thumb pinch -> toggle auto color cycle
        if (actionEvt.events.ringPinchTriggered) {
          toggleAutoColorCycle();
        }
      },
    );
  }
  const handleChangeRotationMode = useCallback((mode: RotationModeId) => {
    handTrackerRef.current?.setRotationMode(mode);
  }, []);
  useEffect(() => {
    const tracker = handTrackerRef.current;
    return () => {
      clearAngryCooldown();
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      tracker?.dispose();
    };
  }, [clearAngryCooldown]);

  // Reusable scene action interface (ready for future hand-gesture control)
  const actions = useMemo(
    () => ({
      rotate: (deltaRadians: number) => {
        treeRef.current?.rotateBy(deltaRadians);
      },
      toggleSnow: () => {
        setSnowEnabled((v) => !v);
      },
      setSnow: (enabled: boolean) => {
        setSnowEnabled(enabled);
      },
      cycleLight: () => {
        const nextLevel =
          BRIGHTNESS_ORDER[
            (BRIGHTNESS_ORDER.indexOf(brightnessRef.current) + 1) % BRIGHTNESS_ORDER.length
          ];
        setBrightness(nextLevel);
        soundFxRef.current?.playLightToggle(nextLevel);
      },
      setLight: (level: LightBrightness) => {
        setBrightness(level);
        soundFxRef.current?.playLightToggle(level);
      },
      setFormation: (next: TreeFormation) => {
        if (next === 'tree' && angryModeRef.current) {
          clearAngryCooldown();
          setAngryMode(false);
          const prev = preAngryRef.current;
          preAngryRef.current = null;
          if (prev) setTheme(prev.theme);
          else if (themeRef.current === 'angry') setTheme('classic');
        }
        setFormation(next);
        if (next === 'galaxy') setSelectedOrnament(null);
      },
      setTheme: (next: ThemeMode) => {
        if (next !== 'angry' && angryModeRef.current) {
          clearAngryCooldown();
          setAngryMode(false);
          preAngryRef.current = null;
        }
        setAutoColorCycle(false);
        setTheme(next);
      },
      autoHangOrnament: (kind?: OrnamentKind) => {
        const targetKind =
          kind ?? selectedOrnament ?? ORNAMENT_META[ornamentCount % ORNAMENT_META.length].id;
        setFormation('tree');
        const ok = treeRef.current?.autoPlaceOrnament(targetKind) ?? false;
        if (ok) {
          const label = ORNAMENT_META.find((o) => o.id === targetKind)?.label ?? '掛飾';
          showNotice(`已掛上「${label}」`);
        }
      },
      clearOrnaments: () => {
        treeRef.current?.clearOrnaments();
        showNotice('已清除全部掛飾');
      },
      resetAll: () => {
        clearAngryCooldown();
        preAngryRef.current = null;
        wishAppliedRef.current = false;
        setAngryMode(false);
        setSheepCount(0);
        setAutoColorCycle(false);
        setAutoWishEnabled(true);
        setTheme('classic');
        setTopper('star');
        setCustomTopperUrl(null);
        setCustomPalette(null);
        setBrightness('normal');
        setFormation('tree');
        setAutoRotate(true);
        setSnowEnabled(true);
        setSelectedOrnament(null);
        treeRef.current?.resetScene();
        showNotice('已恢復初始場景');
      },
    }),
    [clearAngryCooldown, ornamentCount, selectedOrnament, showNotice],
  );

  const applyWishMatch = useCallback(
    (match: WishMatch, notify = false) => {
      if (angryModeRef.current) return;
      setAutoColorCycle(false);
      wishAppliedRef.current = true;
      setTopper(match.topper);
      setTheme(match.theme);
      setCustomPalette(match.palette);
      if (notify) showNotice(`樹頂已切換：${match.badge} ${match.label}`);
    },
    [showNotice],
  );

  // On initial mount, if a saved wish already matches a 3D topper, sync it right away
  useEffect(() => {
    if (wishSyncSkippedMountRef.current) return;
    wishSyncSkippedMountRef.current = true;
    if (!autoWishEnabled) return;
    const initial = loadSavedWish();
    const res = matchWishToppers(initial);
    setWishMatches(res.matches);
    if (res.primary) {
      applyWishMatch(res.primary, false);
    }
  }, [applyWishMatch, autoWishEnabled]);

  // Debounced auto-save & automatic 3D topper/theme switching as the user types
  useEffect(() => {
    if (!autoWishEnabled) return;
    const timer = window.setTimeout(() => {
      const clean = clampWishText(wishDraft.trim());
      setSavedWish(clean);
      saveWish(clean);
      const res = matchWishToppers(clean);
      setWishMatches(res.matches);
      if (angryModeRef.current || autoColorCycleRef.current) return;
      if (res.primary) {
        applyWishMatch(res.primary, false);
      } else if (wishAppliedRef.current) {
        wishAppliedRef.current = false;
        setTopper('star');
        setTheme('classic');
        setCustomPalette(null);
      }
    }, 280);
    return () => window.clearTimeout(timer);
  }, [wishDraft, autoWishEnabled, applyWishMatch]);

  const handleSaveWish = () => {
    const clean = clampWishText(wishDraft.trim());
    setWishDraft(clean);
    setSavedWish(clean);
    saveWish(clean);
    const res = matchWishToppers(clean);
    setWishMatches(res.matches);
    if (res.primary && !angryModeRef.current) {
      applyWishMatch(res.primary, false);
      showNotice(`已保存願望並切換：${res.primary.badge} ${res.primary.label}`);
    } else {
      if (!res.primary && wishAppliedRef.current && !angryModeRef.current) {
        wishAppliedRef.current = false;
        setTopper('star');
        setTheme('classic');
        setCustomPalette(null);
      }
      showNotice(clean ? '已寄出並保存你的願望' : '已清除願望');
    }
  };

  const handleSelectWishPreset = (text: string) => {
    const clean = clampWishText(text);
    setAutoWishEnabled(true);
    setWishDraft(clean);
    setSavedWish(clean);
    saveWish(clean);
    const res = matchWishToppers(clean);
    setWishMatches(res.matches);
    if (res.primary && !angryModeRef.current) {
      applyWishMatch(res.primary, true);
    }
  };

  const handleExportCard = async () => {
    if (!treeRef.current || isExportingCard) return;
    setIsExportingCard(true);
    try {
      const treeDataUrl = treeRef.current.captureTreeDataUrl();
      const pngUrl = await generateChristmasCardPng({
        treeDataUrl,
        theme,
        wish: savedWish || wishDraft,
        ornamentCount: treeRef.current.getOrnamentCount(),
        customPalette,
      });
      setCardPreviewUrl(pngUrl);
    } catch {
      showNotice('聖誕卡產生失敗，請再試一次');
    } finally {
      setIsExportingCard(false);
    }
  };

  const handleSelectTopper = (id: BuiltinTopperId) => {
    const meta = TOPPER_META.find((t) => t.id === id);
    if (!meta) return;
    wishAppliedRef.current = false;
    setAutoWishEnabled(false);
    setTopper(id);
    setTheme(meta.theme);
    showNotice(`已切換樹頂：${meta.label}（已暫停願望自動聯動）`);
  };

  const handleUploadCustomTopper = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) {
      showNotice('請選擇圖片檔案（PNG / JPG / WebP）');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      try {
        const pal = await extractPaletteFromImage(dataUrl);
        setCustomTopperUrl(dataUrl);
        setCustomPalette(pal);
        setTopper('custom');
        setTheme('custom');
        showNotice('已套用自訂角色圖與專屬配色');
      } catch {
        showNotice('圖片讀取失敗，請換一張再試');
      }
    };
    reader.onerror = () => {
      showNotice('圖片讀取失敗，請換一張再試');
    };
    reader.readAsDataURL(file);
  };

  const handleClearCustomTopper = () => {
    wishAppliedRef.current = false;
    setCustomTopperUrl(null);
    setCustomPalette(null);
    setTopper('star');
    setTheme('classic');
    showNotice('已切回經典星星');
  };

  const handleDownloadCard = () => {
    if (!cardPreviewUrl) return;
    const a = document.createElement('a');
    a.href = cardPreviewUrl;
    a.download = 'gesture-tree-card.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const themeClass =
    theme === 'champagne'
      ? 'theme-champagne'
      : theme === 'aurora'
        ? 'theme-aurora'
        : theme === 'nailong'
          ? 'theme-nailong'
          : theme === 'omnitrix'
            ? 'theme-omnitrix'
            : theme === 'bikini'
              ? 'theme-bikini'
              : theme === 'angry'
                ? 'theme-angry'
                : '';
  const isDarkTheme =
    theme === 'aurora' ||
    theme === 'omnitrix' ||
    theme === 'angry' ||
    (theme === 'custom' && !!customPalette?.isDark);
  const customThemeStyle =
    theme === 'custom' && customPalette
      ? ({
          '--bg-top': customPalette.bgTop,
          '--bg-mid': customPalette.bgMid,
          '--bg-bottom': customPalette.bgBottom,
          '--ink-primary': customPalette.inkPrimary,
          '--ink-secondary': customPalette.inkSecondary,
          '--ink-muted': customPalette.inkMuted,
          '--surface': customPalette.surface,
          '--surface-subtle': customPalette.surfaceSubtle,
          '--surface-hover': customPalette.surfaceHover,
          '--hairline': customPalette.hairline,
          '--glow-inner': customPalette.glowInner,
          '--glow-mid': customPalette.glowMid,
          '--glow-outer': customPalette.glowOuter,
          '--btn-active-bg': customPalette.btnActiveBg,
          '--btn-active-fg': customPalette.btnActiveFg,
          '--accent-bg': customPalette.accentBg,
          '--accent-fg': customPalette.accentFg,
          '--wire-color': customPalette.wireColor,
        } as React.CSSProperties)
      : undefined;
  const wishCount = countChars(wishDraft);

  const renderDecorPanelBody = (isMobileSheet = false) => (
    <div className="flex flex-col gap-3">
      {/* 樹頂造型切換 (預設星星 + 風格角色 + 自訂圖片上傳) */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-bold" style={{ color: 'var(--ink-primary)' }}>
            樹頂造型
          </span>
          <span className="font-code text-[10px]" style={{ color: 'var(--ink-muted)' }}>
            聯動背景色
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {TOPPER_META.map((item) => {
            const active = topper === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectTopper(item.id)}
                className="flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  background: active ? 'var(--btn-active-bg)' : 'var(--surface-subtle)',
                  color: active ? 'var(--btn-active-fg)' : 'var(--ink-primary)',
                }}
              >
                <TopperIcon kind={item.id} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{
              background: topper === 'custom' ? 'var(--btn-active-bg)' : 'var(--accent-bg)',
              color: topper === 'custom' ? 'var(--btn-active-fg)' : 'var(--accent-fg)',
            }}
          >
            <Upload className="h-3 w-3" />
            {customTopperUrl ? '更換角色圖' : '上傳自訂角色圖'}
          </button>
          {customTopperUrl && (
            <div className="flex items-center gap-1">
              <img
                src={customTopperUrl}
                alt="自訂樹頂預覽"
                className="h-8 w-8 rounded-full border object-cover"
                style={{ borderColor: 'var(--hairline)' }}
              />
              <button
                type="button"
                onClick={handleClearCustomTopper}
                className="h-8 rounded-lg px-2 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                style={{ background: 'var(--surface-subtle)', color: 'var(--ink-secondary)' }}
              >
                移除
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="hairline-divider h-px w-full" />

      <div className="flex items-center justify-between text-xs">
        <span style={{ color: 'var(--ink-secondary)' }}>選擇掛飾後點樹上</span>
        <span className="font-code text-[11px]" style={{ color: 'var(--ink-muted)' }}>
          {ornamentCount}/{MAX_ORNAMENTS}
        </span>
      </div>

      {/* 6 selectable 3D Christmas ornaments */}
      <div className="grid grid-cols-2 gap-2">
        {ORNAMENT_META.map((item) => {
          const active = selectedOrnament === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setFormation('tree');
                const next = active ? null : item.id;
                setSelectedOrnament(next);
                if (next) {
                  showNotice(`點擊樹上即可掛上「${item.label}」`);
                  if (isMobileSheet) setMobileSheet('none');
                }
              }}
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              style={{
                background: active ? 'var(--btn-active-bg)' : 'var(--surface-subtle)',
                color: active ? 'var(--btn-active-fg)' : 'var(--ink-primary)',
              }}
            >
              <OrnamentIcon kind={item.id} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Direct auto-place & clear actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => actions.autoHangOrnament()}
          disabled={ornamentCount >= MAX_ORNAMENTS}
          className="flex h-9 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
          style={{ background: 'var(--accent-bg)', color: 'var(--accent-fg)' }}
        >
          <Plus className="h-3.5 w-3.5" />
          自動掛上
        </button>

        <button
          type="button"
          onClick={() => actions.clearOrnaments()}
          disabled={ornamentCount === 0}
          className="flex h-9 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
          style={{ background: 'var(--surface-subtle)', color: 'var(--ink-secondary)' }}
        >
          <Trash2 className="h-3.5 w-3.5" />
          清除裝飾
        </button>
      </div>

      {selectedOrnament && (
        <div
          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px]"
          style={{ background: 'var(--accent-bg)', color: 'var(--accent-fg)' }}
        >
          <span>掛飾模式：點樹掛上</span>
          <button
            type="button"
            onClick={() => setSelectedOrnament(null)}
            className="font-semibold underline cursor-pointer"
          >
            取消
          </button>
        </div>
      )}

      <div className="hairline-divider h-px w-full" />

      <button
        type="button"
        aria-pressed={autoRotate}
        onClick={() => setAutoRotate((v) => !v)}
        className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
        style={{
          background: autoRotate ? 'var(--accent-bg)' : 'var(--surface-subtle)',
          color: autoRotate ? 'var(--accent-fg)' : 'var(--ink-secondary)',
        }}
      >
        <span>自動旋轉</span>
        <span className="font-code text-[11px]">{autoRotate ? 'ON' : 'OFF'}</span>
      </button>
    </div>
  );

  const renderWishAndGestureBody = () => (
    <div className="flex flex-col gap-3.5">
      {/* 寄一個願望 */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-1.5">
          <label htmlFor="wish-input" className="text-xs font-bold whitespace-nowrap" style={{ color: 'var(--ink-primary)' }}>
            寄一個願望
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-pressed={autoWishEnabled}
              onClick={() => {
                setAutoWishEnabled((prev) => {
                  const next = !prev;
                  showNotice(next ? '已開啟願望自動聯動' : '已關閉願望自動聯動');
                  return next;
                });
              }}
              className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              style={{
                background: autoWishEnabled ? 'var(--accent-bg)' : 'var(--surface-subtle)',
                color: autoWishEnabled ? 'var(--accent-fg)' : 'var(--ink-muted)',
              }}
            >
              自動聯動：{autoWishEnabled ? '開' : '關'}
            </button>
            <span className="font-code text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              {wishCount}/{MAX_WISH_LENGTH}
            </span>
          </div>
        </div>
        <textarea
          id="wish-input"
          rows={3}
          value={wishDraft}
          onChange={(e) => setWishDraft(clampWishText(e.target.value))}
          placeholder="試試輸入：富婆、超跑 718、財富系統萬倍返還 ✨"
          className="w-full resize-none rounded-xl border px-3 py-2 text-xs leading-relaxed outline-none transition-colors"
          style={{
            background: 'var(--surface-subtle)',
            borderColor: 'var(--hairline)',
            color: 'var(--ink-primary)',
          }}
        />
        <div className="mt-1.5 flex flex-wrap gap-1" role="group" aria-label="熱門願望範本">
          {WISH_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectWishPreset(preset.text)}
              className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              style={{
                background: 'var(--surface-subtle)',
                color: 'var(--ink-secondary)',
              }}
            >
              {preset.badge} {preset.label}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={handleSaveWish}
            className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
            style={{ background: 'var(--btn-active-bg)', color: 'var(--btn-active-fg)' }}
          >
            <Send className="h-3.5 w-3.5" />
            保存願望
          </button>
          <button
            type="button"
            onClick={handleExportCard}
            disabled={isExportingCard}
            className="flex h-9 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
            style={{ background: 'var(--accent-bg)', color: 'var(--accent-fg)' }}
          >
            <ImageDown className="h-3.5 w-3.5" />
            聖誕卡
          </button>
        </div>
      </div>

      <div className="hairline-divider h-px w-full" />

      {/* Mirrored MediaPipe Hand Landmarker preview + full gesture arbiter */}
      <HandPreviewPanel
        tracker={handTrackerRef.current!}
        snapshot={handSnapshot}
        isAurora={isDarkTheme}
        angryMode={angryMode}
        autoColorCycle={autoColorCycle}
        onChangeMode={handleChangeRotationMode}
        onTestMiddleFinger={() => {
          if (angryModeRef.current) exitAngryMode();
          else enterAngryMode();
        }}
        onTestThree={() => {
          triggerSheepParade();
          showNotice('一隻羊、兩隻羊、三隻羊！');
        }}
        onTestXFlash={() => {
          treeRef.current?.triggerXFlash();
          showNotice('中指捏合：顯示 X 動畫');
        }}
        onToggleAutoColor={toggleAutoColorCycle}
        onOpenHowTo={() => setHowToOpen(true)}
      />
    </div>
  );

  return (
    <div
      className={`theme-shell relative h-dvh w-screen overflow-hidden ${themeClass}`}
      style={customThemeStyle}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        aria-label="上傳自訂樹頂角色圖片"
        onChange={(e) => {
          const file = e.target.files?.[0];
          handleUploadCustomTopper(file);
          e.target.value = '';
        }}
      />
      <FestiveBackdrop
        snowEnabled={snowEnabled}
        theme={theme}
        brightness={brightness}
        customPalette={customPalette}
      />

      {/* Central Full-Viewport 3D Interactive Christmas Tree */}
      <main className="relative z-10 h-full w-full">
        <TreeCanvas
          ref={treeRef}
          theme={theme}
          brightness={brightness}
          formation={formation}
          autoRotate={autoRotate}
          snowEnabled={snowEnabled}
          selectedOrnament={selectedOrnament}
          topper={topper}
          customTopperUrl={customTopperUrl}
          customPalette={customPalette}
          angryMode={angryMode}
          onOrnamentCountChange={(nextCount) => {
            if (nextCount > prevOrnamentCountRef.current) {
              soundFxRef.current?.playOrnamentHang();
            }
            prevOrnamentCountRef.current = nextCount;
            setOrnamentCount(nextCount);
          }}
          onOrnamentLimitReached={() => showNotice(`最多可掛 ${MAX_ORNAMENTS} 件裝飾`)}
          onSheepCountChange={setSheepCount}
        />
      </main>

      {/* Top Hero Title & Optional Saved Wish Caption (pure plain text!) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-center px-5 pt-6 sm:pt-7">
        <div className="mb-1 flex items-center gap-2">
          <svg viewBox="0 0 36 20" className="h-4 w-7 sm:h-5 sm:w-8" aria-hidden="true">
            <path d="M12 4 L5 10 L12 16" fill="none" stroke="#4285F4" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 16 L16 10" fill="none" stroke="#EA4335" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M24 4 L20 10" fill="none" stroke="#FBBC04" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M24 4 L31 10 L24 16" fill="none" stroke="#34A853" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-code text-xs font-semibold tracking-wider" style={{ color: 'var(--ink-secondary)' }}>
            掌心聖誕
          </span>
        </div>

        <h1
          className="font-display text-center text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[2.5rem]"
          style={{ color: 'var(--ink-primary)' }}
        >
          Gesture Tree
        </h1>
        <p
          className="mt-1 max-w-[min(88vw,520px)] text-center text-xs font-medium tracking-wide sm:text-sm"
          style={{ color: 'var(--ink-secondary)', overflowWrap: 'anywhere' }}
        >
          {angryMode ? '喂！竟敢比中指，我超生氣！' : savedWish || '打造你的互動聖誕樹'}
        </p>

        {/* Clickable matched-wish topper badges */}
        {!angryMode && wishMatches.length > 0 && (
          <div
            onPointerDown={stopSceneDrag}
            onTouchStart={stopSceneDrag}
            className="pointer-events-auto mt-1.5 flex max-w-[92vw] flex-wrap items-center justify-center gap-1.5"
            role="group"
            aria-label="已辨識的願望圖示"
          >
            {wishMatches.map((m) => {
              const active = topper === m.topper;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyWishMatch(m, true)}
                  className="flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    background: active ? 'var(--btn-active-bg)' : 'var(--surface)',
                    color: active ? 'var(--btn-active-fg)' : 'var(--ink-primary)',
                    borderColor: active ? 'transparent' : 'var(--hairline)',
                  }}
                >
                  <span aria-hidden="true">{m.badge}</span>
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Playful Angry Red Mode Banner */}
      {angryMode && (
        <div
          role="alert"
          className="angry-banner fixed left-1/2 top-[116px] z-30 flex items-center gap-2.5 rounded-full bg-[#ff3b30] px-4 py-2 text-xs font-bold text-white shadow-[0_10px_32px_rgba(255,59,48,0.55)] sm:top-[128px]"
        >
          <span>💢 超生氣紅銀河啟動！</span>
          <button
            type="button"
            onClick={exitAngryMode}
            className="rounded-full bg-white/25 px-2.5 py-0.5 text-[11px] font-bold hover:bg-white/35 cursor-pointer whitespace-nowrap"
          >
            消消氣
          </button>
        </div>
      )}

      {/* Playful Counting-Sheep Banner (一隻羊 → 兩隻羊 → 三隻羊) */}
      {sheepCount > 0 && (
        <div
          key={sheepCount}
          role="status"
          aria-live="polite"
          className="sheep-banner pointer-events-none fixed left-1/2 z-30 flex items-center gap-2 rounded-full border border-white/60 bg-white/95 px-5 py-2 text-sm font-extrabold text-[#10233d] shadow-[0_10px_30px_rgba(16,35,61,0.2)]"
          style={{ top: angryMode ? '164px' : wishMatches.length > 0 ? '158px' : '124px' }}
        >
          <span>{sheepCount === 1 ? '一隻羊！' : sheepCount === 2 ? '兩隻羊！' : '三隻羊！'}</span>
          <span>{'🐑'.repeat(sheepCount)}</span>
        </div>
      )}

      {/* Auto Color Cycle Banner */}
      {autoColorCycle && !angryMode && sheepCount === 0 && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#4285F4] px-4 py-1.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(66,133,244,0.4)]"
          style={{ top: wishMatches.length > 0 ? '156px' : '128px' }}
        >
          <span>自動換色中</span>
          <button
            type="button"
            onClick={() => {
              setAutoColorCycle(false);
              showNotice('已關閉自動換色模式');
            }}
            className="rounded-full bg-white/25 px-2.5 py-0.5 text-[11px] font-bold hover:bg-white/35 cursor-pointer whitespace-nowrap"
          >
            停止
          </button>
        </div>
      )}

      {/* Brief floating status toast */}
      {notice && !angryMode && sheepCount === 0 && !autoColorCycle && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 z-30 -translate-x-1/2 rounded-full px-4 py-1.5 text-xs font-semibold shadow-md"
          style={{
            top: wishMatches.length > 0 ? '156px' : '128px',
            background: 'var(--btn-active-bg)',
            color: 'var(--btn-active-fg)',
          }}
        >
          {notice}
        </div>
      )}

      {/* Desktop Left Panel: 裝飾盤 (6 3D Ornaments) */}
      {desktopPanelsOpen && (
        <aside
          aria-label="裝飾盤"
          onPointerDown={stopSceneDrag}
          onTouchStart={stopSceneDrag}
          onWheel={stopSceneDrag}
          className="surface-panel fixed left-5 top-1/2 z-20 hidden w-[236px] -translate-y-1/2 rounded-2xl p-4 shadow-[0_12px_36px_rgba(16,35,61,0.1)] lg:block xl:left-7"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <Palette className="h-4 w-4 text-[#4285F4]" />
              裝飾盤
            </h2>
            <span className="font-code text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              6 款
            </span>
          </div>
          {renderDecorPanelBody(false)}
        </aside>
      )}

      {/* Desktop Right Panel: 寄一個願望 + 手勢魔法鏡像預覽 */}
      {desktopPanelsOpen && mobileSheet !== 'wish' && (
        <aside
          aria-label="願望與手勢預覽"
          onPointerDown={stopSceneDrag}
          onTouchStart={stopSceneDrag}
          onWheel={stopSceneDrag}
          className="surface-panel fixed right-5 top-1/2 z-20 hidden w-[252px] -translate-y-1/2 rounded-2xl p-4 shadow-[0_12px_36px_rgba(16,35,61,0.1)] lg:block xl:right-7"
        >
          {renderWishAndGestureBody()}
        </aside>
      )}

      {/* Unified Bottom Scene Control Bar */}
      <nav
        aria-label="場景控制列"
        onPointerDown={stopSceneDrag}
        onPointerMove={stopSceneDrag}
        onTouchStart={stopSceneDrag}
        onTouchMove={stopSceneDrag}
        onWheel={stopSceneDrag}
        className="fixed bottom-3.5 left-1/2 z-20 flex w-[calc(100vw-24px)] max-w-[1040px] -translate-x-1/2 flex-col items-center gap-2 sm:bottom-5"
      >
        <div className="surface-panel no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl px-2.5 py-2 shadow-[0_10px_30px_rgba(16,35,61,0.12)] sm:gap-2 sm:rounded-full sm:px-3.5">
          <button
            type="button"
            aria-pressed={snowEnabled}
            onClick={actions.toggleSnow}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{
              background: snowEnabled ? 'var(--btn-active-bg)' : 'var(--surface-subtle)',
              color: snowEnabled ? 'var(--btn-active-fg)' : 'var(--ink-primary)',
            }}
          >
            <Snowflake className="h-3.5 w-3.5" />
            <span>下雪：{snowEnabled ? '開' : '關'}</span>
          </button>

          <button
            type="button"
            aria-pressed={brightness !== 'soft'}
            onClick={actions.cycleLight}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{
              background:
                brightness === 'bright'
                  ? '#fbbc04'
                  : brightness === 'normal'
                    ? 'var(--accent-bg)'
                    : 'var(--surface-subtle)',
              color:
                brightness === 'bright'
                  ? '#2a1f00'
                  : brightness === 'normal'
                    ? 'var(--accent-fg)'
                    : 'var(--ink-primary)',
            }}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            <span>點燈：{BRIGHTNESS_LABEL[brightness]}</span>
          </button>

          <span className="hairline-divider h-5 w-px shrink-0" aria-hidden="true" />

          <button
            type="button"
            aria-pressed={formation === 'galaxy'}
            onClick={() => actions.setFormation('galaxy')}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{
              background: formation === 'galaxy' ? 'var(--btn-active-bg)' : 'var(--surface-subtle)',
              color: formation === 'galaxy' ? 'var(--btn-active-fg)' : 'var(--ink-primary)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>星河</span>
          </button>

          <button
            type="button"
            aria-pressed={formation === 'tree'}
            onClick={() => actions.setFormation('tree')}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{
              background: formation === 'tree' ? 'var(--btn-active-bg)' : 'var(--surface-subtle)',
              color: formation === 'tree' ? 'var(--btn-active-fg)' : 'var(--ink-primary)',
            }}
          >
            <Minimize2 className="h-3.5 w-3.5" />
            <span>聚攏</span>
          </button>

          <span className="hairline-divider h-5 w-px shrink-0" aria-hidden="true" />

          <div className="flex shrink-0 items-center gap-1" role="group" aria-label="主題配色">
            {THEMES.map((item) => {
              const active = theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => actions.setTheme(item.id)}
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    background: active ? 'var(--btn-active-bg)' : 'var(--surface-subtle)',
                    color: active ? 'var(--btn-active-fg)' : 'var(--ink-primary)',
                  }}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      background: `linear-gradient(135deg, ${item.dots[0]} 0%, ${item.dots[2]} 100%)`,
                      boxShadow: active ? '0 0 0 1.5px rgba(255,255,255,0.65)' : 'none',
                    }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <span className="hairline-divider h-5 w-px shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setBlindBoxOpen(true)}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{ background: '#EA4335', color: '#ffffff' }}
          >
            <Gift className="h-3.5 w-3.5" />
            <span>盲盒 {blindBoxCollection.collectedIds.length}/{BLIND_BOX_GIFTS.length}</span>
          </button>

          <button
            type="button"
            aria-pressed={soundEnabled}
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              soundFxRef.current?.setEnabled(next);
              showNotice(next ? '已開啟輕巧音效' : '已關閉音效');
            }}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{
              background: soundEnabled ? 'var(--btn-active-bg)' : 'var(--surface-subtle)',
              color: soundEnabled ? 'var(--btn-active-fg)' : 'var(--ink-primary)',
            }}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>音效：{soundEnabled ? '開' : '關'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCard}
            disabled={isExportingCard}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            style={{ background: 'var(--accent-bg)', color: 'var(--accent-fg)' }}
          >
            <ImageDown className="h-3.5 w-3.5" />
            <span>{isExportingCard ? '產生中…' : '保存聖誕卡'}</span>
          </button>

          <button
            type="button"
            onClick={actions.resetAll}
            className="flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{ background: 'var(--surface-subtle)', color: 'var(--ink-primary)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>重設</span>
          </button>
        </div>

        {/* Mobile panel tabs / Desktop quiet hint */}
        <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
          <button
            type="button"
            onClick={() => setMobileSheet((s) => (s === 'decor' ? 'none' : 'decor'))}
            className="surface-panel flex h-8 items-center gap-1.5 rounded-full px-3 font-medium cursor-pointer whitespace-nowrap lg:hidden"
          >
            <Palette className="h-3 w-3" />
            裝飾盤 ({ornamentCount})
          </button>
          <button
            type="button"
            onClick={() => setMobileSheet((s) => (s === 'wish' ? 'none' : 'wish'))}
            className="surface-panel flex h-8 items-center gap-1.5 rounded-full px-3 font-medium cursor-pointer whitespace-nowrap lg:hidden"
          >
            <Send className="h-3 w-3" />
            願望與手勢
          </button>
          <button
            type="button"
            onClick={() => setHowToOpen(true)}
            className="surface-panel flex h-8 items-center gap-1 rounded-full px-3 font-semibold cursor-pointer whitespace-nowrap lg:hidden"
            style={{ color: 'var(--accent-fg)' }}
          >
            <HelpCircle className="h-3 w-3" />
            怎麼玩
          </button>

          <div className="hidden items-center gap-2.5 lg:flex">
            <span>
              {selectedOrnament ? '點樹掛飾 · 拖曳可旋轉' : '拖曳左右旋轉 · 滾輪縮放 · 雙擊置中'}
            </span>
            <span aria-hidden="true" style={{ opacity: 0.4 }}>|</span>
            <button
              type="button"
              onClick={() => setHowToOpen(true)}
              className="flex items-center gap-1 font-semibold cursor-pointer whitespace-nowrap"
              style={{ color: 'var(--accent-fg)' }}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              怎麼玩
            </button>
            <span aria-hidden="true" style={{ opacity: 0.4 }}>|</span>
            <button
              type="button"
              onClick={() => setDesktopPanelsOpen((v) => !v)}
              className="font-semibold cursor-pointer whitespace-nowrap"
              style={{ color: 'var(--accent-fg)' }}
            >
              {desktopPanelsOpen ? '收合側欄' : '展開側欄'}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Sheet */}
      {mobileSheet !== 'none' && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center bg-black/25 lg:hidden"
          onPointerDown={stopSceneDrag}
          onTouchStart={stopSceneDrag}
          onClick={() => setMobileSheet('none')}
        >
          <div
            className="surface-panel max-h-[75dvh] w-full max-w-md overflow-y-auto rounded-t-3xl p-5 shadow-[0_-12px_40px_rgba(16,35,61,0.2)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold">
                {mobileSheet === 'decor' ? (
                  <>
                    <Palette className="h-4 w-4 text-[#4285F4]" />
                    裝飾盤
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 text-[#34A853]" />
                    願望與手勢
                  </>
                )}
              </h2>
              <button
                type="button"
                onClick={() => setMobileSheet('none')}
                aria-label="關閉面板"
                className="flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
                style={{ background: 'var(--surface-subtle)', color: 'var(--ink-primary)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {mobileSheet === 'decor' ? renderDecorPanelBody(true) : renderWishAndGestureBody()}
          </div>
        </div>
      )}

      {/* Christmas Card Preview & Download Modal (1200 x 1500 PNG) */}
      {cardPreviewUrl && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="聖誕卡預覽"
          onPointerDown={stopSceneDrag}
          onTouchStart={stopSceneDrag}
          onClick={() => setCardPreviewUrl(null)}
        >
          <div
            className="surface-panel flex max-h-[90dvh] w-full max-w-[420px] flex-col gap-3 rounded-2xl p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold">聖誕卡預覽</h2>
                <p className="font-code text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  1200 × 1500 PNG · 不含工具列
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCardPreviewUrl(null)}
                aria-label="關閉預覽"
                className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                style={{ background: 'var(--surface-subtle)', color: 'var(--ink-primary)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl border" style={{ borderColor: 'var(--hairline)' }}>
              <img
                src={cardPreviewUrl}
                alt="產生的直式聖誕卡預覽"
                className="max-h-[60dvh] w-auto object-contain"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDownloadCard}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ background: 'var(--btn-active-bg)', color: 'var(--btn-active-fg)' }}
              >
                <Download className="h-4 w-4" />
                下載 PNG 聖誕卡
              </button>
              <button
                type="button"
                onClick={() => setCardPreviewUrl(null)}
                className="h-10 rounded-xl px-4 text-xs font-semibold cursor-pointer"
                style={{ background: 'var(--surface-subtle)', color: 'var(--ink-primary)' }}
              >
                返回
              </button>
            </div>
          </div>
        </div>
      )}
      {/* How To Play Modal (All 8 Gestures + Button Alternatives) */}
      {howToOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="怎麼玩"
          onPointerDown={stopSceneDrag}
          onTouchStart={stopSceneDrag}
          onClick={() => setHowToOpen(false)}
        >
          <div
            className="surface-panel flex max-h-[88dvh] w-full max-w-[480px] flex-col gap-3 rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">怎麼玩｜手勢與按鈕指南</h2>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  所有手勢皆以相對手掌大小辨識，避免不同距離誤判
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHowToOpen(false)}
                aria-label="關閉說明"
                className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                style={{ background: 'var(--surface-subtle)', color: 'var(--ink-primary)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
              {HOW_TO_GESTURES.map((g) => (
                <div
                  key={g.title}
                  className="flex items-start gap-2.5 rounded-xl p-2.5"
                  style={{ background: 'var(--surface-subtle)' }}
                >
                  <span
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm"
                    style={{ background: `${g.color}20` }}
                    aria-hidden="true"
                  >
                    {g.badge}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold" style={{ color: 'var(--ink-primary)' }}>
                      {g.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      {g.desc}
                    </p>
                  </div>
                </div>
              ))}

              <div
                className="rounded-xl p-2.5 text-[11px] leading-relaxed"
                style={{ background: 'var(--accent-bg)', color: 'var(--accent-fg)' }}
              >
                <strong>防誤判保護：</strong>
                握拳不會被誤判成捏合；掛飾期間暫停旋轉與切燈；食指旋鈕期間鎖定不觸發其他動作。
                <br />
                <strong>無攝影機替代：</strong>
                可隨時用滑鼠拖曳旋轉、點選裝飾盤掛飾，或按下方工具列與右側「試玩」按鈕體驗所有功能。
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHowToOpen(false)}
              className="h-10 w-full rounded-xl text-xs font-semibold cursor-pointer"
              style={{ background: 'var(--btn-active-bg)', color: 'var(--btn-active-fg)' }}
            >
              知道了，開始互動！
            </button>
          </div>
        </div>
      )}
      <BlindBoxModal
        open={blindBoxOpen}
        collection={blindBoxCollection}
        initialWish={savedWish || wishDraft}
        onCollectionChange={setBlindBoxCollection}
        onPlayShake={(step) => soundFxRef.current?.playBoxShake(step)}
        onPlayReveal={() => soundFxRef.current?.playBoxReveal()}
        onClose={() => setBlindBoxOpen(false)}
      />
    </div>
  );
}
