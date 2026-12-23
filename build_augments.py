"""重建 augments.json（大亂鬥卡池）。改版後重跑：python3 build_augments.py
卡池、ID、繁中名、稀有度：CommunityDragon（augment-lists.json 的 KIWI 模式 = ARAM Mayhem）
英文說明：LoL Wiki Module:MayhemAugmentData/data（需要本機 lua）"""
import json, subprocess
from clean_augments import clean_wiki

CD = 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/{}/v1/{}'
WIKI = 'https://wiki.leagueoflegends.com/en-us/Module:MayhemAugmentData/data?action=raw'
RARITY = {'kSilver': 'Silver', 'kGold': 'Gold', 'kPrismatic': 'Prismatic'}

def get(url):
    # wiki 會擋 urllib，用 curl
    return subprocess.check_output(['curl', '-sfL', '-A', 'Mozilla/5.0', url])

open('augments_raw.lua', 'wb').write(get(WIKI))
raw = json.loads(subprocess.check_output(['lua', 'lua_to_json.lua', 'augments_raw.lua']))
wiki = {norm: v for norm, v in clean_wiki(raw).items()}

pool = next(x for x in json.loads(get(CD.format('default', 'augment-lists.json'))) if x['modeName'] == 'KIWI')
en = {x['augmentNameId']: x for x in json.loads(get(CD.format('default', 'cherry-augments.json')))}
tw = {x['id']: x for x in json.loads(get(CD.format('zh_tw', 'cherry-augments.json')))}

def norm(s):
    return ''.join(c for c in s.lower() if c.isalnum()).removeprefix('quest')

out = []
for key in (p.split('/')[-1] for p in pool['augmentList']):
    x = en[key]
    w = wiki.get(norm(x['nameTRA']))
    a = {'id': x['id'], 'key': key, 'name': x['nameTRA'], 'name_zh': tw[x['id']]['nameTRA'],
         'tier': RARITY.get(x['rarity'], x['rarity']), 'description': w['description'] if w else None,
         'icon': x['augmentSmallIconPath']}
    if w and w.get('notes'):
        a['notes'] = w['notes']
    if w and w['disabled']:
        a['wiki_disabled'] = True
    out.append(a)

out.sort(key=lambda a: ({'Silver': 0, 'Gold': 1, 'Prismatic': 2}.get(a['tier'], 3), a['name']))
json.dump(out, open('augments.json', 'w'), ensure_ascii=False, indent=1)
print(len(out), 'augments;', sum(a['description'] is None for a in out), 'without description')

# 重建後立刻補標籤（否則 tags 會被洗掉）
import runpy
runpy.run_path('tag_augments.py')
