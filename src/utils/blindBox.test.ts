import assert from 'node:assert/strict';
import {
  BLIND_BOX_GIFTS,
  BLIND_BOX_STORAGE_KEY,
  BLIND_BOX_WISH_PRESETS,
  getGiftArtworkId,
  loadCollection,
  pickNextGift,
  recordCustomWishOpen,
  recordGiftOpen,
  removeCustomWish,
  resolveWishBlindBoxGift,
  type BlindBoxGiftId,
} from './blindBox';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

// 1. Verify exact 7 gifts and non-empty blessings
assert.equal(BLIND_BOX_GIFTS.length, 7, 'Must have exactly 7 blind-box gifts');
assert.equal(BLIND_BOX_GIFTS[0].title, '永不衝突的 Git 分支');
assert.equal(BLIND_BOX_GIFTS[1].title, '自動消失的 Bug');
assert.equal(BLIND_BOX_GIFTS[2].title, '一次就過的部署鈴鐺');
assert.equal(BLIND_BOX_GIFTS[3].title, '靈感補充糖果');
assert.equal(BLIND_BOX_GIFTS[4].title, '自動拒絕加班襪');
assert.equal(BLIND_BOX_GIFTS[5].title, '無限續杯熱可可');
assert.equal(BLIND_BOX_GIFTS[6].title, '聖誕幸運星');
for (const gift of BLIND_BOX_GIFTS) {
  assert.ok(gift.blessing.length > 0, `Gift ${gift.id} must have blessing`);
}

// 2. Verify zero duplicates before completing all 7 (even with constant rng = 0)
const store = createMemoryStorage();
let col = loadCollection(store);
assert.equal(col.collectedIds.length, 0);
const seen = new Set<BlindBoxGiftId>();

for (let i = 0; i < 7; i++) {
  const { gift, isNew, completedSetNow } = pickNextGift(col.collectedIds, () => 0);
  assert.equal(isNew, true, `Draw ${i + 1} must be a new uncollected gift`);
  assert.equal(seen.has(gift.id as BlindBoxGiftId), false, `Draw ${i + 1} must not duplicate`);
  assert.equal(completedSetNow, i === 6, 'Only the 7th draw should flag completedSetNow');
  seen.add(gift.id as BlindBoxGiftId);
  col = recordGiftOpen(col, gift.id as BlindBoxGiftId, store);
}
assert.equal(col.collectedIds.length, 7);
assert.equal(col.openCount, 7);

// 3. Verify persistence reload keeps all 7 collected
const reloaded = loadCollection(store);
assert.equal(reloaded.collectedIds.length, 7);
assert.equal(reloaded.openCount, 7);
assert.ok(store.getItem(BLIND_BOX_STORAGE_KEY));

// 4. Verify 8th draw after full set still works cleanly and flags isNew=false
const afterFull = pickNextGift(reloaded.collectedIds, () => 0.42);
assert.equal(afterFull.isNew, false);
assert.equal(afterFull.completedSetNow, false);
assert.ok(BLIND_BOX_GIFTS.some((g) => g.id === afterFull.gift.id));

// 5. Verify custom wish blind-box gift matching (exact user examples)
assert.equal(BLIND_BOX_WISH_PRESETS.length, 3);
const ringGift = resolveWishBlindBoxGift('我要找一個不是80歲的超級富婆');
assert.equal(getGiftArtworkId(ringGift), 'wish-ring');
assert.ok(ringGift.blessing.includes('年輕'), 'Negative age phrasing must trigger youthful blessing');
assert.equal(ringGift.isCustom, true);

const carGift = resolveWishBlindBoxGift('有一台超貴超跑 718');
assert.equal(getGiftArtworkId(carGift), 'wish-car');
assert.equal(carGift.tag, 'SUPERCAR 718');

const wealthGift = resolveWishBlindBoxGift('永遠一個財富系統，花錢萬倍返還');
assert.equal(getGiftArtworkId(wealthGift), 'wish-wealth');
assert.equal(wealthGift.tag, 'WEALTH ×10000');

const genericGift = resolveWishBlindBoxGift('希望明天會下雪');
assert.equal(getGiftArtworkId(genericGift), 'lucky-star');

const latestWins = resolveWishBlindBoxGift('想要富婆但也想要超跑 718');
assert.equal(getGiftArtworkId(latestWins), 'wish-car', 'Latest keyword should win for responsive live preview');

// 6. Verify custom wish card persistence, deduplication, and deletion
col = recordCustomWishOpen(col, ringGift, store);
col = recordCustomWishOpen(col, carGift, store);
col = recordCustomWishOpen(col, ringGift, store); // duplicate wishText should dedupe
assert.equal(col.customWishes?.length, 2, 'Identical custom wish text must dedupe');
assert.equal(col.customWishes?.[0].wishText, ringGift.wishText, 'Most recent wish appears first');

const reloadedWishes = loadCollection(store);
assert.equal(reloadedWishes.customWishes?.length, 2, 'Custom wishes must persist in localStorage');
assert.equal(reloadedWishes.collectedIds.length, 7, 'Classic 7 collection must remain intact');

const afterDelete = removeCustomWish(reloadedWishes, carGift.id, store);
assert.equal(afterDelete.customWishes?.length, 1);
assert.equal(loadCollection(store).customWishes?.length, 1);

console.log('All BlindBox tests passed (6/6)!');
