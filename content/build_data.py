#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""合并《周易》原文与 CC0 结构数据 -> assets/data/hexagrams.json"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'content', 'src', '64gua.json')
CC0H = os.path.join(ROOT, 'content', 'src', 'cc0_hexagrams.json')
CC0L = os.path.join(ROOT, 'content', 'src', 'cc0_lines.json')
TR = os.path.join(ROOT, 'content', 'tr')
OUT = os.path.join(ROOT, 'assets', 'data', 'hexagrams.json')

text = json.load(open(SRC, encoding='utf-8'))
hx = json.load(open(CC0H, encoding='utf-8'))['hexagrams']
lines = json.load(open(CC0L, encoding='utf-8'))['lines']

# 名 -> 结构
by_name = {}
by_kw = {}
for h in hx:
    by_name[h['chinese']] = h
    by_kw[h['king_wen']] = h
# king_wen -> lines
lines_by_kw = {}
for l in lines:
    lines_by_kw.setdefault(l['king_wen'], []).append(l)

TRIG = {
    'qian': ('乾', '☰', '天'), 'dui': ('兑', '☱', '泽'), 'li': ('离', '☲', '火'),
    'zhen': ('震', '☳', '雷'), 'xun': ('巽', '☴', '风'), 'kan': ('坎', '☵', '水'),
    'gen': ('艮', '☶', '山'), 'kun': ('坤', '☷', '地'),
}

# 译文
trs = {}
if os.path.isdir(TR):
    for fn in sorted(os.listdir(TR)):
        if fn.endswith('.json') and fn.startswith('part'):
            try:
                for item in json.load(open(os.path.join(TR, fn), encoding='utf-8')):
                    trs[item['name']] = item
            except Exception as e:
                print('  译文读取失败', fn, e)

out = []
missing = []
for idx, g in enumerate(text):
    name = g['name']
    h = by_kw.get(idx + 1)
    if h is None:
        missing.append(name); continue
    ls = sorted(lines_by_kw[h['king_wen']], key=lambda x: x['position'])
    tr = trs.get(name)
    entry = {
        'kw': h['king_wen'],
        'cc0name': h['chinese'],
        'name': name,
        'pinyin': h['pinyin'],
        'glyph': h['glyph'],
        'binary': h['binary'],            # 自下而上 1=阳 0=阴
        'lower': h['lower_trigram'],
        'upper': h['upper_trigram'],
        'lowerCn': TRIG[h['lower_trigram']][0],
        'upperCn': TRIG[h['upper_trigram']][0],
        'image': (TRIG[h['upper_trigram']][0] + '为' + TRIG[h['upper_trigram']][2])
                 if h['upper_trigram'] == h['lower_trigram']
                 else (TRIG[h['upper_trigram']][2] + TRIG[h['lower_trigram']][2] + name),
        'palace': h['palace'],
        'palaceEl': h['palace_element'],
        'gen': h['palace_generation'],
        'shi': h['shi_yao'],
        'ying': h['ying_yao'],
        'struct': [{'pos': l['position'], 'gz': l['gan_zhi'], 'el': l['branch_element'],
                    'kin': l['six_relative']} for l in ls],
        'gua_ci': g['gua_ci'],
        'tuan_ci': g.get('tuan_ci', ''),
        'da_xiang': g.get('da_xiang', ''),
        'yao_ci': g.get('yao_ci', []),
        'xiao_xiang': g.get('xiao_xiang', []),
        'tr': tr if tr else None,
    }
    out.append(entry)

# 卦象描述与九类占断
DUAN = os.path.join(ROOT, 'content', 'duan')
duans = {}
if os.path.isdir(DUAN):
    for fn in sorted(os.listdir(DUAN)):
        if fn.endswith('.json'):
            try:
                for k, v in json.load(open(os.path.join(DUAN, fn), encoding='utf-8')).items():
                    duans[k] = v
            except Exception as ex:
                print('  占断读取失败', fn, ex)
for e in out:
    d = duans.get(e['name'])
    e['desc'] = (d or {}).get('desc', '')
    e['duan'] = (d or {}).get('duan', {})
print('卦象描述:', sum(1 for e in out if e['desc']), '九类占断:', sum(1 for e in out if e['duan']))

# 类象库
LEI = os.path.join(ROOT, 'content', 'leixiang')
lei = {}
if os.path.isdir(LEI):
    for fn in sorted(os.listdir(LEI)):
        if fn.endswith('.json'):
            key = fn[:-5]
            try:
                lei[key] = json.load(open(os.path.join(LEI, fn), encoding='utf-8'))
            except Exception as ex:
                print('  类象读取失败', fn, ex)
print('类象组:', list(lei.keys()))

print('卦数:', len(out), '缺结构:', missing, '有译文:', sum(1 for e in out if e['tr']))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump({'hexagrams': out}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
print('写出', OUT, os.path.getsize(OUT), 'bytes')

# 术语表：源文件在 content/terms.json，复制到 assets/data
t_src = os.path.join(ROOT, 'content', 'terms.json')
t_out = os.path.join(ROOT, 'assets', 'data', 'terms.json')
with open(t_src, encoding='utf-8') as f:
    terms = json.load(f)
with open(t_out, 'w', encoding='utf-8') as f:
    json.dump(terms, f, ensure_ascii=False, indent=1)
print('术语表 ->', t_out)

# 其他占法：灵棋经 / 关帝灵签 / 小六壬 / 掷筊
LQJ = os.path.join(ROOT, 'content', 'lqj')
other = {}
if os.path.isdir(LQJ):
    for fn, key in [('lingqijing.json', 'lingqijing'), ('guandi100.json', 'guandi'), ('other.json', 'basic')]:
        fp = os.path.join(LQJ, fn)
        if os.path.exists(fp):
            other[key] = json.load(open(fp, encoding='utf-8'))
    o_out = os.path.join(ROOT, 'assets', 'data', 'other.json')
    with open(o_out, 'w', encoding='utf-8') as f:
        json.dump(other, f, ensure_ascii=False)
    print('其他占法 ->', o_out)

l_out = os.path.join(ROOT, 'assets', 'data', 'leixiang.json')
with open(l_out, 'w', encoding='utf-8') as f:
    json.dump(lei, f, ensure_ascii=False, indent=1)
print('类象 ->', l_out)
