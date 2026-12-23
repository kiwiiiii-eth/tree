import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { Award, Download, Gift, Lock, RotateCw, Sparkles, Trash2, X } from 'lucide-react';
import {
  BLIND_BOX_GIFTS,
  BLIND_BOX_WISH_PRESETS,
  generateGiftCardPng,
  getGiftArtworkId,
  pickNextGift,
  recordCustomWishOpen,
  recordGiftOpen,
  removeCustomWish,
  resolveWishBlindBoxGift,
  type BlindBoxCollection,
  type BlindBoxGift,
} from '../utils/blindBox';
import { clampWishText, countChars, MAX_WISH_LENGTH } from '../utils/cardExport';
import { GiftArtworkSvg } from './GiftArtworkSvg';

interface BlindBoxModalProps {
  open: boolean;
  collection: BlindBoxCollection;
  initialWish?: string;
  onCollectionChange: (next: BlindBoxCollection) => void;
  onPlayShake: (step: number) => void;
  onPlayReveal: () => void;
  onClose: () => void;
}

const stopDrag = (e: SyntheticEvent) => {
  e.stopPropagation();
};

const TAP_PROMPTS = [
  '點一下拆禮物（剩 3 下）',
  '再搖一下！（剩 2 下）',
  '最後一下，揭曉！（剩 1 下）',
];

export function BlindBoxModal({
  open,
  collection,
  initialWish = '',
  onCollectionChange,
  onPlayShake,
  onPlayReveal,
  onClose,
}: BlindBoxModalProps) {
  const [tab, setTab] = useState<'open' | 'collection'>('open');
  const [wishInput, setWishInput] = useState('');
  const [tapCount, setTapCount] = useState(0);
  const [shakeClass, setShakeClass] = useState('');
  const [unwrapping, setUnwrapping] = useState(false);
  const [revealed, setRevealed] = useState<{
    gift: BlindBoxGift;
    isNew: boolean;
    completedSetNow: boolean;
  } | null>(null);
  const [inspectGift, setInspectGift] = useState<BlindBoxGift | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Sync saved wish into blind box input each time the modal opens (if user hasn't typed one here yet)
  useEffect(() => {
    if (open && initialWish.trim() && !wishInput.trim()) {
      setWishInput(clampWishText(initialWish));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialWish]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const trimmedWish = wishInput.trim();
  const previewWishGift = useMemo(
    () => (trimmedWish ? resolveWishBlindBoxGift(trimmedWish) : null),
    [trimmedWish],
  );

  if (!open) return null;

  const collectedSet = new Set(collection.collectedIds);
  const collectedCount = collection.collectedIds.length;
  const totalCount = BLIND_BOX_GIFTS.length;
  const allCollected = collectedCount >= totalCount;
  const customWishes = collection.customWishes ?? [];

  const resetForAnother = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setTapCount(0);
    setShakeClass('');
    setUnwrapping(false);
    setRevealed(null);
    setInspectGift(null);
    setTab('open');
  };

  const revealGiftNow = (instantWishOverride?: string) => {
    if (unwrapping) return;
    setTapCount(3);
    setUnwrapping(true);
    onPlayReveal();

    const targetWish = (instantWishOverride ?? trimmedWish).trim();
    let draw: { gift: BlindBoxGift; isNew: boolean; completedSetNow: boolean };
    let updatedCol: BlindBoxCollection;

    if (targetWish) {
      const wishGift = resolveWishBlindBoxGift(targetWish);
      updatedCol = recordCustomWishOpen(collection, wishGift);
      const savedGift = updatedCol.customWishes?.[0] ?? wishGift;
      const alreadyHad = customWishes.some((g) => g.wishText === targetWish);
      draw = { gift: savedGift, isNew: !alreadyHad, completedSetNow: false };
    } else {
      draw = pickNextGift(collection.collectedIds);
      updatedCol = recordGiftOpen(collection, draw.gift.id as never);
    }
    onCollectionChange(updatedCol);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const revealDelayMs = reducedMotion ? 90 : 300;

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setUnwrapping(false);
      setShakeClass('');
      setRevealed(draw);
    }, revealDelayMs);
  };

  const handleTapBox = () => {
    if (unwrapping || revealed) return;
    const nextTap = tapCount + 1;

    if (nextTap < 3) {
      setTapCount(nextTap);
      onPlayShake(nextTap);
      setShakeClass('');
      requestAnimationFrame(() => {
        setShakeClass(nextTap === 1 ? 'box-shake-1' : 'box-shake-2');
      });
      return;
    }

    revealGiftNow();
  };

  const handleDownloadGiftCard = async (gift: BlindBoxGift) => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const dataUrl = await generateGiftCardPng(gift, collectedCount, totalCount);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = gift.isCustom
        ? `gesture-tree-wish-${gift.index || 1}.png`
        : `gesture-tree-gift-${gift.index}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      setIsDownloading(false);
    }
  };

  const activeCardGift = tab === 'collection' ? inspectGift : revealed?.gift ?? null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="聖誕驚喜盲盒"
      onPointerDown={stopDrag}
      onTouchStart={stopDrag}
      onClick={onClose}
    >
      <div
        className="surface-panel flex max-h-[90dvh] w-full max-w-[440px] flex-col gap-3.5 overflow-hidden rounded-2xl p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-1.5 text-base font-bold">
              <Gift className="h-4 w-4 text-[#EA4335]" />
              聖誕驚喜盲盒
            </h2>
            <p className="font-code mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              {allCollected ? `已集滿 ${totalCount}/${totalCount} 全部祝福` : `收藏進度 ${collectedCount}/${totalCount} · 集滿前不重複`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉盲盒"
            className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
            style={{ background: 'var(--surface-subtle)', color: 'var(--ink-primary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl p-1" style={{ background: 'var(--surface-subtle)' }}>
          <button
            type="button"
            onClick={() => {
              setTab('open');
              setInspectGift(null);
            }}
            className="h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{
              background: tab === 'open' ? 'var(--btn-active-bg)' : 'transparent',
              color: tab === 'open' ? 'var(--btn-active-fg)' : 'var(--ink-secondary)',
            }}
          >
            拆盲盒
          </button>
          <button
            type="button"
            onClick={() => setTab('collection')}
            className="flex h-8 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{
              background: tab === 'collection' ? 'var(--btn-active-bg)' : 'transparent',
              color: tab === 'collection' ? 'var(--btn-active-fg)' : 'var(--ink-secondary)',
            }}
          >
            <Award className="h-3.5 w-3.5" />
            我的收藏 ({collectedCount}/{totalCount})
          </button>
        </div>

        {/* Main Content */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {activeCardGift ? (
            /* Revealed or Inspected GDG 4-Color Christmas Gift Card */
            <div className="gift-card-pop flex flex-col gap-3">
              <div
                className="relative overflow-hidden rounded-2xl border p-5 text-center"
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #F2F7FD 100%)',
                  borderColor: 'rgba(16, 35, 61, 0.12)',
                  color: '#10233d',
                }}
              >
                {/* Top GDG 4-color ribbon bar */}
                <div className="absolute inset-x-0 top-0 grid h-2 grid-cols-4" aria-hidden="true">
                  <div className="bg-[#4285F4]" />
                  <div className="bg-[#EA4335]" />
                  <div className="bg-[#FBBC04]" />
                  <div className="bg-[#34A853]" />
                </div>

                {/* Decorative code brackets */}
                <span className="font-code pointer-events-none absolute left-3 top-4 text-xs font-bold text-[#4285F4]/30" aria-hidden="true">&lt;/&gt;</span>
                <span className="font-code pointer-events-none absolute right-3 top-4 text-xs font-bold text-[#EA4335]/30" aria-hidden="true">{'{ }'}</span>

                <div className="mt-1 flex items-center justify-center gap-1.5">
                  <span
                    className="font-code rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                    style={{ background: activeCardGift.accentSoft, color: activeCardGift.accent }}
                  >
                    {activeCardGift.isCustom
                      ? `許願限定 · ${activeCardGift.tag}`
                      : `NO.0${activeCardGift.index} · ${activeCardGift.tag}`}
                  </span>
                  {tab === 'open' && revealed?.isNew && (
                    <span className="rounded-full bg-[#34A853] px-2 py-0.5 text-[10px] font-bold text-white">
                      NEW
                    </span>
                  )}
                </div>

                {/* Center medallion */}
                <div
                  className="mx-auto my-3 flex h-28 w-28 items-center justify-center rounded-full"
                  style={{
                    background: activeCardGift.accentSoft,
                    boxShadow: `0 0 0 2px ${activeCardGift.accent}33`,
                  }}
                >
                  <GiftArtworkSvg id={getGiftArtworkId(activeCardGift)} className="h-24 w-24" />
                </div>

                <h3
                  className="text-lg font-extrabold tracking-tight text-[#10233d]"
                  style={{ overflowWrap: 'anywhere' }}
                >
                  {activeCardGift.title}
                </h3>
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#355070]">
                  {activeCardGift.blessing}
                </p>

                {tab === 'open' && revealed?.completedSetNow && (
                  <div className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#FEF7E0] px-3 py-1 text-[11px] font-bold text-[#854D0E]">
                    <Sparkles className="h-3.5 w-3.5 text-[#FBBC04]" />
                    恭喜！已集滿 7/7 款聖誕驚喜！
                  </div>
                )}

                <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-[#10233d]/10 pt-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4285F4]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#EA4335]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FBBC04]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#34A853]" />
                  <span className="font-code ml-1 text-[10px] font-semibold text-[#5a7496]">
                    Gesture Tree｜掌心聖誕
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleDownloadGiftCard(activeCardGift)}
                  disabled={isDownloading}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
                  style={{ background: 'var(--btn-active-bg)', color: 'var(--btn-active-fg)' }}
                >
                  <Download className="h-3.5 w-3.5" />
                  {isDownloading ? '產生中…' : '下載禮物卡'}
                </button>
                {tab === 'open' ? (
                  <button
                    type="button"
                    onClick={resetForAnother}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                    style={{ background: 'var(--accent-bg)', color: 'var(--accent-fg)' }}
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    再開一份
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setInspectGift(null)}
                    className="flex h-10 items-center justify-center rounded-xl text-xs font-semibold cursor-pointer"
                    style={{ background: 'var(--surface-subtle)', color: 'var(--ink-primary)' }}
                  >
                    返回收藏
                  </button>
                )}
              </div>

              {tab === 'open' && (
                <button
                  type="button"
                  onClick={() => setTab('collection')}
                  className="text-center text-[11px] font-semibold underline cursor-pointer"
                  style={{ color: 'var(--accent-fg)' }}
                >
                  查看我的收藏 ({collectedCount}/{totalCount})
                </button>
              )}
            </div>
          ) : tab === 'open' ? (
            /* Wish-linked Blind Box with Live Morphing Icon + 3-Tap or Instant Auto-Open */
            <div className="flex flex-col items-center gap-3 py-1">
              {/* Compact wish input inside the Blind Box */}
              <div className="w-full rounded-xl border p-2.5" style={{ background: 'var(--surface-subtle)', borderColor: 'var(--hairline)' }}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label htmlFor="blindbox-wish-input" className="text-[11px] font-bold" style={{ color: 'var(--ink-primary)' }}>
                    輸入願望（上方圖示自動變換）
                  </label>
                  <div className="flex items-center gap-1.5">
                    {trimmedWish && (
                      <button
                        type="button"
                        onClick={() => setWishInput('')}
                        className="text-[10px] font-semibold underline cursor-pointer"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        清除
                      </button>
                    )}
                    <span className="font-code text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                      {countChars(wishInput)}/{MAX_WISH_LENGTH}
                    </span>
                  </div>
                </div>
                <input
                  id="blindbox-wish-input"
                  type="text"
                  value={wishInput}
                  onChange={(e) => setWishInput(clampWishText(e.target.value))}
                  placeholder="留空抽 7 款工程師驚喜，或輸入富婆 / 718 / 萬倍返還"
                  className="w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--hairline)',
                    color: 'var(--ink-primary)',
                  }}
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-1" role="group" aria-label="快速許願範本">
                  {BLIND_BOX_WISH_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setWishInput(preset.text)}
                      className="rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      style={{
                        background: wishInput === preset.text ? 'var(--btn-active-bg)' : 'var(--surface)',
                        color: wishInput === preset.text ? 'var(--btn-active-fg)' : 'var(--ink-secondary)',
                        borderColor: wishInput === preset.text ? 'transparent' : 'var(--hairline)',
                      }}
                    >
                      {preset.badge} {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Box Stage with LIVE morphing wish icon perched directly above/on the box */}
              <div className="relative flex h-44 w-full items-center justify-center">
                {previewWishGift && (
                  <div
                    className="pointer-events-none absolute -top-1 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border px-2.5 py-1 shadow-md"
                    style={{
                      background: previewWishGift.accentSoft,
                      borderColor: `${previewWishGift.accent}55`,
                      color: previewWishGift.accent,
                    }}
                    aria-live="polite"
                  >
                    <GiftArtworkSvg id={getGiftArtworkId(previewWishGift)} className="h-7 w-7 shrink-0" />
                    <span className="font-code text-[10px] font-extrabold whitespace-nowrap">
                      {previewWishGift.tag}
                    </span>
                  </div>
                )}

                {/* Soft confetti burst on unwrap */}
                {unwrapping && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
                    <span className="confetti-dot bg-[#4285F4]" style={{ '--tx': '-68px', '--ty': '-52px' } as React.CSSProperties} />
                    <span className="confetti-dot bg-[#EA4335]" style={{ '--tx': '66px', '--ty': '-48px' } as React.CSSProperties} />
                    <span className="confetti-dot bg-[#FBBC04]" style={{ '--tx': '-44px', '--ty': '-76px' } as React.CSSProperties} />
                    <span className="confetti-dot bg-[#34A853]" style={{ '--tx': '42px', '--ty': '-74px' } as React.CSSProperties} />
                    <span className="confetti-dot bg-[#EA4335]" style={{ '--tx': '-82px', '--ty': '6px' } as React.CSSProperties} />
                    <span className="confetti-dot bg-[#4285F4]" style={{ '--tx': '82px', '--ty': '8px' } as React.CSSProperties} />
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleTapBox}
                  disabled={unwrapping}
                  aria-label="點擊拆開聖誕禮物"
                  className={`relative mt-4 cursor-pointer focus:outline-none disabled:cursor-wait ${shakeClass}`}
                >
                  <svg viewBox="0 0 180 180" className="h-36 w-36 drop-shadow-[0_14px_24px_rgba(16,35,61,0.18)]">
                    {/* Box base */}
                    <g>
                      <rect x="30" y="76" width="120" height="82" rx="14" fill="#FFFFFF" stroke="rgba(16,35,61,0.12)" strokeWidth="2.5" />
                      <rect x="30" y="140" width="120" height="18" rx="8" fill={previewWishGift ? previewWishGift.accentSoft : '#E8F1FE'} />
                      <rect x="78" y="76" width="24" height="82" fill={previewWishGift ? previewWishGift.accent : '#4285F4'} />
                      <circle cx="52" cy="108" r="4" fill="#34A853" opacity="0.7" />
                      <circle cx="128" cy="126" r="4" fill="#FBBC04" opacity="0.85" />
                      <circle cx="55" cy="134" r="3" fill="#EA4335" opacity="0.7" />
                    </g>

                    {/* Box lid & bow */}
                    <g className={unwrapping ? 'box-lid-pop' : ''}>
                      <rect x="20" y="54" width="140" height="30" rx="10" fill="#EA4335" />
                      <rect x="76" y="54" width="28" height="30" fill="#FBBC04" />
                      <ellipse cx="70" cy="44" rx="22" ry="13" transform="rotate(-18 70 44)" fill="#34A853" />
                      <ellipse cx="110" cy="44" rx="22" ry="13" transform="rotate(18 110 44)" fill="#4285F4" />
                      <circle cx="90" cy="48" r="9" fill="#FBBC04" />
                    </g>
                  </svg>
                </button>
              </div>

              {/* 3-step tap dots */}
              <div className="flex items-center gap-2" aria-label={`拆禮物進度 ${tapCount}/3`}>
                {[1, 2, 3].map((step) => {
                  const done = tapCount >= step;
                  return (
                    <span
                      key={step}
                      className="h-2 w-8 rounded-full transition-colors"
                      style={{
                        background: done
                          ? step === 1
                            ? '#4285F4'
                            : step === 2
                              ? '#FBBC04'
                              : '#34A853'
                          : 'var(--surface-subtle)',
                      }}
                    />
                  );
                })}
              </div>

              <div className="flex w-full gap-2">
                <button
                  type="button"
                  onClick={handleTapBox}
                  disabled={unwrapping}
                  className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  style={{
                    background:
                      previewWishGift && tapCount === 0
                        ? previewWishGift.accent
                        : tapCount === 2
                          ? '#34A853'
                          : tapCount === 1
                            ? '#EA4335'
                            : '#4285F4',
                    color: '#ffffff',
                  }}
                >
                  <Gift className="h-4 w-4 shrink-0" />
                  {unwrapping
                    ? '拆開中…'
                    : previewWishGift && tapCount === 0
                      ? '搖三下開願望卡'
                      : TAP_PROMPTS[tapCount] ?? TAP_PROMPTS[0]}
                </button>
                <button
                  type="button"
                  onClick={() => revealGiftNow()}
                  disabled={unwrapping}
                  className="flex h-11 shrink-0 items-center justify-center gap-1 rounded-xl px-3.5 text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  style={{ background: 'var(--accent-bg)', color: 'var(--accent-fg)' }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  直接自動開
                </button>
              </div>

              <p className="text-center text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                {previewWishGift
                  ? '偵測到願望關鍵字，盲盒上方圖示已自動切換！'
                  : allCollected
                    ? '7 款祝福已全部收藏！仍可繼續抽卡或寫下專屬願望。'
                    : `留空可抽 7 款工程師驚喜（剩 ${totalCount - collectedCount} 款未解鎖）`}
              </p>
            </div>
          ) : (
            /* Collection Grid: Custom Wish Cards + Classic 7 Slots */
            <div className="flex flex-col gap-3">
              {customWishes.length > 0 && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold" style={{ color: 'var(--ink-primary)' }}>
                      專屬許願卡
                    </span>
                    <span className="font-code text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                      {customWishes.length} 張
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {customWishes.map((gift) => (
                      <div
                        key={gift.id}
                        className="relative flex flex-col items-center gap-1 rounded-xl border p-2.5 text-center"
                        style={{
                          background: 'var(--surface-subtle)',
                          borderColor: `${gift.accent}55`,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onCollectionChange(removeCustomWish(collection, gift.id))}
                          aria-label={`刪除願望卡 ${gift.title}`}
                          className="absolute right-1.5 top-1.5 rounded-full p-1 cursor-pointer opacity-70 hover:opacity-100"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectGift(gift)}
                          className="flex w-full flex-col items-center gap-1 cursor-pointer"
                        >
                          <div
                            className="flex h-12 w-12 items-center justify-center rounded-full"
                            style={{ background: gift.accentSoft }}
                          >
                            <GiftArtworkSvg id={getGiftArtworkId(gift)} className="h-10 w-10" />
                          </div>
                          <span
                            className="line-clamp-2 text-[11px] font-bold leading-tight"
                            style={{ color: 'var(--ink-primary)', overflowWrap: 'anywhere' }}
                          >
                            {gift.title}
                          </span>
                          <span className="font-code text-[9px]" style={{ color: gift.accent }}>
                            {gift.tag}
                          </span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Classic 7-gift progress bar */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-bold" style={{ color: 'var(--ink-primary)' }}>
                  經典驚喜 7 款
                </span>
                <span className="font-code text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  {collectedCount}/{totalCount}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--surface-subtle)' }}>
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${(collectedCount / totalCount) * 100}%`,
                    background: 'linear-gradient(90deg, #4285F4, #EA4335, #FBBC04, #34A853)',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {BLIND_BOX_GIFTS.map((gift) => {
                  const unlocked = collectedSet.has(gift.id as never);
                  return (
                    <button
                      key={gift.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => setInspectGift(gift)}
                      className="flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors disabled:cursor-default cursor-pointer"
                      style={{
                        background: unlocked ? 'var(--surface-subtle)' : 'transparent',
                        borderColor: unlocked ? `${gift.accent}44` : 'var(--hairline)',
                        opacity: unlocked ? 1 : 0.65,
                      }}
                    >
                      {unlocked ? (
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-full"
                          style={{ background: gift.accentSoft }}
                        >
                          <GiftArtworkSvg id={getGiftArtworkId(gift)} className="h-10 w-10" />
                        </div>
                      ) : (
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-full"
                          style={{ background: 'var(--surface-subtle)', color: 'var(--ink-muted)' }}
                        >
                          <Lock className="h-4 w-4" />
                        </div>
                      )}
                      <span
                        className="line-clamp-1 text-[11px] font-bold"
                        style={{ color: unlocked ? 'var(--ink-primary)' : 'var(--ink-muted)' }}
                      >
                        {unlocked ? gift.title : `第 0${gift.index} 號驚喜`}
                      </span>
                      <span className="font-code text-[9.5px]" style={{ color: unlocked ? gift.accent : 'var(--ink-muted)' }}>
                        {unlocked ? '點開查看 / 下載' : '尚未解鎖'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
