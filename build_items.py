"""重建 items.json（裝備 id → 名稱、繁中名、總價），強度對比用來算裝備價值。
用法：python3 build_items.py"""
import json, subprocess

def get(url):
    return json.loads(subprocess.check_output(['curl', '-sfL', url]))

ver = get('https://ddragon.leagueoflegends.com/api/versions.json')[0]
en = get(f'https://ddragon.leagueoflegends.com/cdn/{ver}/data/en_US/item.json')['data']
tw = get(f'https://ddragon.leagueoflegends.com/cdn/{ver}/data/zh_TW/item.json')['data']
out = {i: {'name': v['name'], 'name_zh': tw.get(i, v)['name'], 'gold': v['gold']['total'], 'tags': v.get('tags', [])}
       for i, v in en.items()}
json.dump(out, open('items.json', 'w'), ensure_ascii=False, indent=1)
print(f'{ver}：{len(out)} 件裝備')
