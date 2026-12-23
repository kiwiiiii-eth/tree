"""清掉 LoL Wiki 模板語法（{{as|..}}、{{tip|..}}…），給 build_augments.py 用。"""
import re

INNER = re.compile(r'\{\{([^{}]*)\}\}')

def ev(expr):
    try:
        return f"{eval(expr, {'__builtins__': {}}):g}"
    except Exception:
        return expr

def tpl(m):
    parts = m.group(1).split('|')
    name, args = parts[0].strip().lower(), [p for p in parts[1:] if '=' not in p]
    if not args:
        return ''
    if name == 'tip':
        return args[1] if len(args) > 1 and args[1] else args[0]
    if name == 'pp':
        a = args[0]
        mm = re.match(r'\s*(.+?)\s+to\s+(.+?)\s*$', a)
        return f"{ev(mm.group(1))}–{ev(mm.group(2))}（依等級）" if mm else a
    if name in ('ap', 'fd'):
        return ev(args[0])
    if name == 'g':
        return f"{args[0]} gold"
    if name in ('bug', 'recurring'):
        return ''
    if name == 'ft':
        return f' {args[0]} '
    if name == 'tt':
        return args[0]
    return args[-1] if name == 'as' and len(args) > 1 and not args[0] else args[0]

def clean(s):
    prev = None
    while prev != s:
        prev, s = s, INNER.sub(tpl, s)
    s = re.sub(r"'''?", '', s)
    s = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', s)
    s = re.sub(r'<br\s*/?>', '\n', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = re.sub(r'[ \t]+', ' ', s)
    return re.sub(r'\n{2,}', '\n', s).strip()

def clean_wiki(raw):
    """回傳 {正規化名稱: {name, tier, disabled, description, notes}}"""
    out = {}
    for name, v in raw.items():
        desc = v['description']
        disabled = 'currently disabled' in desc
        desc = re.sub(r"(<br>)*\{\{as\|'''This augment is currently disabled\.'''\|[^}]*\}\}", '', desc)
        item = {'name': name, 'tier': v['tier'], 'disabled': disabled, 'description': clean(desc)}
        if v.get('notes'):
            item['notes'] = clean(v['notes'])
        out[''.join(c for c in name.lower() if c.isalnum()).removeprefix('quest')] = item
    return out
