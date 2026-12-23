import assert from 'node:assert/strict';
import { matchWishToppers, WISH_PRESETS } from './wishMatcher';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log('Running wishMatcher tests...');

test('empty or generic text returns no matches', () => {
  assert.deepEqual(matchWishToppers(''), { primary: null, matches: [] });
  assert.deepEqual(matchWishToppers('祝大家聖誕快樂平安順心'), { primary: null, matches: [] });
});

test('matches youthful rich lady wish with negative age phrasing', () => {
  const res = matchWishToppers('我要找一個不是80歲的超級富婆');
  assert.equal(res.primary?.topper, 'wish_ring');
  assert.equal(res.primary?.label, '年輕富婆 · 鑽戒皇冠');
  assert.equal(res.primary?.theme, 'custom');
  assert.ok(res.primary?.palette);
});

test('matches 718 sports car wish', () => {
  const res = matchWishToppers('有一台超貴超跑 718');
  assert.equal(res.primary?.topper, 'wish_car');
  assert.equal(res.primary?.label, '超跑 718');
  assert.equal(res.primary?.palette?.isDark, true);
});

test('matches wealth system 10000x cashback wish', () => {
  const res = matchWishToppers('永遠一個財富系統，花錢萬倍返還');
  assert.equal(res.primary?.topper, 'wish_wealth');
  assert.equal(res.primary?.label, '萬倍返還');
  assert.equal(res.primary?.palette?.isDark, true);
});

test('multi-wish text orders matches by last mentioned first', () => {
  const combined = '我要找一個不是80歲的超級富婆\n有一台超貴超跑 718\n永遠一個財富系統，花錢萬倍返還';
  const res = matchWishToppers(combined);
  assert.equal(res.matches.length, 3);
  assert.equal(res.primary?.topper, 'wish_wealth');
  assert.equal(res.matches[0].topper, 'wish_wealth');
  assert.equal(res.matches[1].topper, 'wish_car');
  assert.equal(res.matches[2].topper, 'wish_ring');
});

test('matches existing cartoon topper keywords', () => {
  assert.equal(matchWishToppers('希望聖誕節有可愛奶龍').primary?.topper, 'nailong');
  assert.equal(matchWishToppers('想變身 Ben10 外星英雄').primary?.topper, 'omnitrix');
  assert.equal(matchWishToppers('想去比奇堡找海綿寶寶').primary?.topper, 'bikini');
});

test('presets match their intended toppers', () => {
  assert.equal(WISH_PRESETS.length, 3);
  assert.equal(matchWishToppers(WISH_PRESETS[0].text).primary?.topper, 'wish_ring');
  assert.equal(matchWishToppers(WISH_PRESETS[1].text).primary?.topper, 'wish_car');
  assert.equal(matchWishToppers(WISH_PRESETS[2].text).primary?.topper, 'wish_wealth');
});

console.log(`All ${passed} wishMatcher tests passed.`);
