"""下載 223 張卡牌圖示到 data/icons/{id}.png（Tab 計分板圖示比對用）。
圖示是 Riot 的素材，repo 不附，請自行下載。來源：CommunityDragon。
用法：python3 download_icons.py"""
import concurrent.futures as cf, json, os, subprocess

BASE = 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/'
aug = json.load(open('augments.json'))
os.makedirs('icons', exist_ok=True)


def get(a):
    out = f"icons/{a['id']}.png"
    if os.path.exists(out):
        return True
    rel = a['icon'].replace('/lol-game-data/assets/', '').lower()
    return subprocess.run(['curl', '-sfL', '-o', out, BASE + rel]).returncode == 0


with cf.ThreadPoolExecutor(16) as ex:
    ok = list(ex.map(get, aug))
print(f'{sum(ok)}/{len(aug)} 張；失敗：', [a['name'] for a, o in zip(aug, ok) if not o])
