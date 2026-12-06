#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从 Unihan 数据库生成离线笔画表 assets/data/strokes.js
用法：python3 tools/make_strokes.py /path/to/Unihan.zip
数据来源：https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip （Unicode 许可）
"""
import sys, zipfile, json, os

def main(zip_path):
    z = zipfile.ZipFile(zip_path)
    name = [n for n in z.namelist() if 'IRGSources' in n][0]
    strokes = {}
    for line in z.read(name).decode('utf-8', 'ignore').splitlines():
        if '\tkTotalStrokes\t' not in line:
            continue
        cp, _, val = line.split('\t', 2)
        nums = [int(x) for x in val.split() if x.isdigit()]
        if nums:
            strokes[int(cp[2:], 16)] = nums[0]
    BASE, END = 0x4E00, 0xA000
    arr = []
    for c in range(BASE, END):
        s = strokes.get(c, 0)
        arr.append(chr(48 + s) if 0 < s <= 80 else '0')
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(root, 'assets', 'data', 'strokes.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('window.YJ_STROKES={"base":%d,"map":%s};\n' % (BASE, json.dumps(''.join(arr), ensure_ascii=False)))
    print('写出 %s（%d 字，%d KB）' % (out, sum(1 for x in arr if x != '0'), os.path.getsize(out) // 1024))

if __name__ == '__main__':
    main(sys.argv[1])
