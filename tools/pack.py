#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 aapt2 的 base.apk 与 classes.dex 重新打包成对齐的 APK：
   AndroidManifest.xml / resources.arsc / classes.dex 不压缩，并按 4 字节对齐"""
import sys, os, zipfile

STORE = {'resources.arsc', 'classes.dex', 'AndroidManifest.xml'}
ORDER = ['AndroidManifest.xml', 'resources.arsc']


def add(zout, name, data, stored):
    zi = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
    zi.compress_type = zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED
    zi.external_attr = 0o644 << 16
    if stored:
        off = zout.fp.tell()
        namelen = len(name.encode('utf-8'))
        if (off + 30 + namelen) % 4 != 0:
            zi.extra = b'\x00\x00\x00\x00'  # 4 字节占位额外字段，用于 4 字节对齐
    zout.writestr(zi, data)


def main(src, dex, dst):
    zin = zipfile.ZipFile(src)
    names = zin.namelist()
    with open(dst, 'wb') as f:
        zout = zipfile.ZipFile(f, 'w')
        for n in ORDER:
            if n in names:
                add(zout, n, zin.read(n), True)
        with open(dex, 'rb') as d:
            add(zout, 'classes.dex', d.read(), True)
        for n in names:
            if n not in STORE:
                add(zout, n, zin.read(n), False)
        zout.close()
    print('  打包完成 %s  %.2f MB' % (dst, os.path.getsize(dst) / 1048576.0))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
