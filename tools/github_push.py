#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把仓库文件通过 GitHub REST API 一次性提交到远程仓库。
   只需要 api.github.com 可达（不需要 git push / github.com 的 git 服务）。

用法：
   GH_TOKEN=ghp_xxx python3 tools/github_push.py <owner/repo> [--private] [--desc "描述"]
"""
import os
import sys
import json
import base64
import subprocess
import urllib.request
import urllib.error

API = 'https://api.github.com'
TOKEN = os.environ.get('GH_TOKEN') or os.environ.get('GITHUB_TOKEN')
UA = 'yaojing-publisher'


def req(method, path, data=None, raw=False):
    url = path if path.startswith('http') else API + path
    body = None
    if data is not None:
        body = json.dumps(data).encode('utf-8')
    r = urllib.request.Request(url, data=body, method=method)
    r.add_header('Authorization', 'Bearer ' + TOKEN)
    r.add_header('Accept', 'application/vnd.github+json')
    r.add_header('User-Agent', UA)
    if body:
        r.add_header('Content-Type', 'application/json')
    try:
        with urllib.request.urlopen(r, timeout=60) as resp:
            content = resp.read().decode('utf-8', 'ignore')
            return resp.status, (json.loads(content) if content else {})
    except urllib.error.HTTPError as e:
        detail = e.read().decode('utf-8', 'ignore')
        try:
            detail = json.loads(detail)
        except Exception:
            pass
        return e.code, detail


def list_files(root):
    """按 .gitignore 里的 git 索引取文件：优先 git ls-files"""
    try:
        out = subprocess.check_output(['git', 'ls-files'], cwd=root).decode('utf-8')
        files = [p for p in out.splitlines() if p.strip()]
        if files:
            return files
    except Exception:
        pass
    files = []
    skip = {'.git', 'build', 'signing', 'node_modules', '__pycache__'}
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in skip]
        for fn in filenames:
            files.append(os.path.relpath(os.path.join(dirpath, fn), root))
    return files


def main():
    if not TOKEN:
        print('缺少 GH_TOKEN 环境变量')
        sys.exit(1)
    args = sys.argv[1:]
    if not args:
        print('用法: python3 tools/github_push.py owner/repo [--private] [--desc 描述]')
        sys.exit(1)
    full = args[0]
    owner, repo = full.split('/', 1)
    private = '--private' in args
    desc = '爻镜 · 六爻排盘（开源免费，无广告无内购）'
    if '--desc' in args:
        desc = args[args.index('--desc') + 1]
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

    st, me = req('GET', '/user')
    if st != 200:
        print('令牌无效或网络异常:', st, me)
        sys.exit(1)
    login = me['login']
    print('已认证：', login, '→', full)

    st, r = req('POST', '/user/repos', {
        'name': repo, 'description': desc, 'private': private,
        'has_issues': True, 'has_projects': False, 'has_wiki': False,
        'auto_init': False,
    })
    if st in (201,):
        print('仓库已创建：', r['html_url'])
    elif st == 422:
        print('仓库已存在，继续写入内容')
        st2, r = req('GET', f'/repos/{owner}/{repo}')
        if st2 != 200:
            print('无法读取仓库:', st2, r)
            sys.exit(1)
    else:
        print('创建仓库失败:', st, r)
        sys.exit(1)

    # 空仓库无法直接建 blob，需要先用 Contents API 落一个初始提交
    st, ref = req('GET', f'/repos/{owner}/{repo}/git/refs/heads/main')
    if st != 200:
        with open(os.path.join(root, 'README.md'), 'rb') as f:
            init = base64.b64encode(f.read()).decode('ascii')
        st, _ = req('PUT', f'/repos/{owner}/{repo}/contents/README.md', {
            'message': 'init: 爻镜开源项目', 'content': init,
        })
        if st not in (200, 201):
            print('初始化仓库失败:', st)
            sys.exit(1)
        print('仓库已初始化（首个提交）')

    files = list_files(root)
    print('待上传文件数：', len(files))

    tree = []
    for i, rel in enumerate(files):
        with open(os.path.join(root, rel), 'rb') as f:
            data = f.read()
        st, b = req('POST', f'/repos/{owner}/{repo}/git/blobs', {
            'content': base64.b64encode(data).decode('ascii'),
            'encoding': 'base64',
        })
        if st not in (200, 201):
            print('上传 blob 失败:', rel, st, b)
            sys.exit(1)
        tree.append({'path': rel, 'mode': '100644', 'type': 'blob', 'sha': b['sha']})
        if (i + 1) % 10 == 0:
            print('  blobs %d/%d' % (i + 1, len(files)))

    st, t = req('POST', f'/repos/{owner}/{repo}/git/trees', {'tree': tree})
    if st not in (200, 201):
        print('创建 tree 失败:', st, t)
        sys.exit(1)

    st, head = req('GET', f'/repos/{owner}/{repo}/git/refs/heads/main')
    parents = [head['object']['sha']] if st == 200 else []
    msg = subprocess.check_output(['git', 'log', '-1', '--pretty=%B'], cwd=root).decode('utf-8').strip()
    st, c = req('POST', f'/repos/{owner}/{repo}/git/commits', {
        'message': msg or '爻镜 v1.2.2：六爻排盘开源版', 'tree': t['sha'], 'parents': parents,
    })
    if st not in (200, 201):
        print('创建 commit 失败:', st, c)
        sys.exit(1)

    if parents:
        st, rf = req('PATCH', f'/repos/{owner}/{repo}/git/refs/heads/main', {'sha': c['sha'], 'force': False})
    else:
        st, rf = req('POST', f'/repos/{owner}/{repo}/git/refs', {'ref': 'refs/heads/main', 'sha': c['sha']})
    if st not in (200, 201):
        print('更新分支失败:', st, rf)
        sys.exit(1)

    print('✅ 推送完成：https://github.com/%s/%s' % (owner, repo))
    print('   commit:', c['sha'][:10])


if __name__ == '__main__':
    main()
