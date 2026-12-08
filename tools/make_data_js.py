#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 JSON 数据包成可直接 <script> 加载的 JS，避免 file:// 下 fetch 受限"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for src, name, out in [('hexagrams.json', 'YJ_HEXAGRAMS', 'hexagrams.js'),
                       ('terms.json', 'YJ_TERMS', 'terms.js'),
                       ('leixiang.json', 'YJ_LEIXIANG', 'leixiang.js'),
                       ('other.json', 'YJ_OTHER', 'other.js')]:
    p = os.path.join(ROOT, 'assets', 'data', src)
    d = json.load(open(p, encoding='utf-8'))
    o = os.path.join(ROOT, 'assets', 'data', out)
    with open(o, 'w', encoding='utf-8') as f:
        f.write('window.%s=' % name)
        json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('  %s -> %s (%d KB)' % (src, out, os.path.getsize(o) // 1024))
