"""把 tags_manual.json 的標籤寫進 augments.json。
用法：python3 tag_augments.py（build_augments.py 之後跑）
改版出現新卡 → 先用關鍵字規則自動標（tags_auto: true），之後再人工補進 tags_manual.json。"""
import json, re
from collections import Counter

# 只給「手動清單裡沒有的新卡」當備援
RULES = {
    'ap': r'ability power',
    'ad': r'attack damage|lethality',
    'attack_speed': r'attack speed',
    'crit': r'critical strike',
    'on_hit': r'on-hit|basic attacks',
    'tank': r'bonus health|bonus armor|magic resistance|damage reduction',
    'heal_shield': r'\bheals? you|shield|omnivamp|life steal',
    'enchanter': r'allied champion|ally',
    'mobility': r'movement speed',
    'haste': r'ability haste|cooldown',
    'needs_cc': r'immobiliz',
    'needs_dash': r'dash|blink',
    'needs_ult': r'ultimate',
    'summoner_mark': r'\bMark\b',
    'item_upgrade': r'^Upgrades (?!one of your champion)',
    'ability_upgrade': r"^Upgrades one of your champion's abilities",
    'quest': r'Quest:',
    'random': r'random',
}

manual = json.load(open('tags_manual.json'))
labels = manual.pop('_labels')
aug = json.load(open('augments.json'))

for a in aug:
    if a['key'] in manual:
        a['tags'] = manual[a['key']]
        a.pop('tags_auto', None)
    else:
        a['tags'] = sorted(t for t, p in RULES.items() if re.search(p, a['description'] or '', re.I))
        a['tags_auto'] = True
    bad = set(a['tags']) - set(labels)
    assert not bad, f"{a['key']} 有未定義標籤 {bad}"

json.dump(aug, open('augments.json', 'w'), ensure_ascii=False, indent=1)

keys = {a['key'] for a in aug}
c = Counter(t for a in aug for t in a['tags'])
print(f'{len(aug)} 張；自動標籤 {sum(a.get("tags_auto", False) for a in aug)} 張')
print('手動清單有、卡池沒有：', sorted(set(manual) - keys))
for t, n in c.most_common():
    print(f'{n:4}  {t:18} {labels[t]}')
