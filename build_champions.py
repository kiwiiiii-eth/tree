"""重建 champions.json（英雄資料，給推薦引擎配對卡牌標籤用）。
用法：python3 build_champions.py
來源：Data Dragon（名稱、繁中名、技能說明）＋ LoL Wiki Module:ChampionData/data（近戰/遠程、AP/AD、大亂鬥平衡係數、五維評分）
技能能力（位移、控場…）是從技能說明用關鍵字判斷的，人工修正寫在 champion_overrides.json：{"英雄 id": {"caps 名稱": true/false}}"""
import json, os, re, subprocess

def get(url):
    return subprocess.check_output(['curl', '-sfL', '-A', 'Mozilla/5.0', url])

ver = json.loads(get('https://ddragon.leagueoflegends.com/api/versions.json'))[0]
DD = f'https://ddragon.leagueoflegends.com/cdn/{ver}/data/{{}}/{{}}'
full = json.loads(get(DD.format('en_US', 'championFull.json')))['data']
tw = json.loads(get(DD.format('zh_TW', 'champion.json')))['data']
open('champions_raw.lua', 'wb').write(get('https://wiki.leagueoflegends.com/en-us/Module:ChampionData/data?action=raw'))
wiki = {v['apiname']: v for v in json.loads(subprocess.check_output(['lua', 'lua_to_json.lua', 'champions_raw.lua'])).values()}

# 技能能力 → 關鍵字（對 description + tooltip 去掉標記後的英文）
CAPS = {
    'dash':     r'\bdash|\bleaps?\b|\bblinks?\b|\blunges?\b|teleports?|charges? (forward|toward)|\bjumps? (to|toward)|vaults?',
    'hard_cc':  r'\bstun|\broot|knock(s|ing|ed)? (up|back|aside|down)|airborne|\bcharm|\btaunt|\bfear|suppress|\bsleep|\bpull|immobiliz|polymorph|\bgrounds?\b',
    'slow':     r'\bslow',
    'shield':   r'\bshield',
    'heal':     r'\bheal(s|ed|ing)?\b(?! reduction)',
    'ally':     r'\ball(y|ies|ied)\b',
    'channel':  r'\bchannel',
    'spin':     r'\bspin',
    'empowered_auto': r'next (basic )?attack|empowers? (his|her|their|its) (next )?(basic )?attacks?|next \d+ (basic )?attacks',
    'terrain':  r'creates? (a )?(wall|terrain)|impassable',
    'pet':      r'\bsummons?\b|\bcommand',
    'stealth':  r'\binvisib|camouflag|stealth',
}
TAG = re.compile(r'<[^>]+>|\{\{[^}]*\}\}|@[^@]*@')

def spell_text(s):
    return TAG.sub(' ', s.get('description', '') + ' ' + s.get('tooltip', ''))

def caps_of(text):
    return {k for k, p in CAPS.items() if re.search(p, text, re.I)}

over = json.load(open('champion_overrides.json')) if os.path.exists('champion_overrides.json') else {}
out = []
for cid, c in sorted(full.items()):
    w = wiki.get(cid, {})
    spells = {k: spell_text(s) for k, s in zip('QWER', c['spells'])}
    spell_caps = {k: caps_of(t) for k, t in spells.items()}
    caps = {k: any(k in spell_caps[s] for s in 'QWER') for k in CAPS}
    for k, v in over.get(cid, {}).items():
        caps[k] = v
    st = w.get('stats', {})
    out.append({
        'id': cid,
        'key': int(c['key']),
        'name': c['name'],
        'name_zh': tw[cid]['name'],
        'title_zh': tw[cid]['title'],
        'classes': c['tags'],
        'range_type': w.get('rangetype') or ('Ranged' if c['stats']['attackrange'] > 300 else 'Melee'),
        'attack_range': c['stats']['attackrange'],
        'adaptive': w.get('adaptivetype'),
        'resource': c['partype'],
        # wiki 的 style：0 = 靠普攻，100 = 靠技能
        'style': w.get('style'),
        'ratings': {k: w.get(k) for k in ('damage', 'toughness', 'control', 'mobility', 'utility')},
        'aram_balance': st.get('aram', {}),
        'caps': caps,
        'ult_caps': sorted(spell_caps['R']),
        'spells': {k: s['name'] for k, s in zip('QWER', c['spells'])},
    })

json.dump(out, open('champions.json', 'w'), ensure_ascii=False, indent=1)
print(f'Data Dragon {ver}：{len(out)} 隻英雄；wiki 沒對到：', [c['id'] for c in out if c['adaptive'] is None])
for k in CAPS:
    print(f'{k:15} {sum(c["caps"][k] for c in out):4}')
