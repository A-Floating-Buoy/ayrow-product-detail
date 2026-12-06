#!/usr/bin/env python3
"""스마트에디터 ONE 붙여넣기 파일 — 이미지 주소를 넣고 서식 HTML로 클립보드에 올린다.

주소 표:
  images/se-one/<파일>  → bio-elixir/naver/image-urls-se-one.tsv
  images/<파일>         → bio-elixir/naver/image-urls.tsv
주소가 빈 이미지가 있으면 목록을 보이고 만들지 않는다.

실행:
  python3 tools/naver-elixir/se-apply.py [원본 html] [--clip]
  · 원본 기본값: bio-elixir/naver/se-one-full.html → 결과: 같은 폴더 <이름>.upload.html
  · --clip: 결과의 body 안쪽을 서식 HTML로 클립보드에 넣는다(에디터에서 Cmd+A 두 번으로 비운 뒤 Cmd+V)
"""
import os
import re
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
DIR = os.path.join(ROOT, 'bio-elixir/naver')


def read_tsv(path):
    urls = {}
    for line in open(path, encoding='utf-8'):
        if not line.strip() or line.startswith('#'):
            continue
        name, _, url = line.rstrip('\n').partition('\t')
        urls[name.strip()] = url.strip()
    return urls


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    src = os.path.abspath(args[0]) if args else os.path.join(DIR, 'se-one-full.html')
    out_path = re.sub(r'\.html$', '.upload.html', src)
    base = read_tsv(os.path.join(DIR, 'image-urls.tsv'))
    se = read_tsv(os.path.join(DIR, 'image-urls-se-one.tsv'))

    html = open(src, encoding='utf-8').read()
    pat = r'src="images/(se-one/)?([^"]+)"'
    used = list(dict.fromkeys(re.findall(pat, html)))
    look = lambda se_dir, name: (se if se_dir else base).get(name, '')
    empty = [f'images/{d}{n}' for d, n in used if not look(d, n).startswith('https://')]
    if empty:
        print(f'주소가 없는 이미지 {len(empty)}장 — 주소 표를 채운 뒤 다시 실행:')
        for n in empty:
            print('  -', n)
        return 1

    out = re.sub(pat, lambda m: f'src="{look(m.group(1), m.group(2))}"', html)
    out = re.sub(r'<!--.*?-->\s*', '', out, flags=re.S)
    open(out_path, 'w', encoding='utf-8').write(out)
    print(f'만듦: {os.path.relpath(out_path, ROOT)} (이미지 {len(used)}개 주소 교체)')

    if '--clip' in sys.argv:
        body = re.search(r'<body[^>]*>(.*)</body>', out, re.S).group(1).strip()
        hexdata = ('<meta charset="utf-8">' + body).encode('utf-8').hex()
        subprocess.run(['osascript', '-e', f'set the clipboard to «data HTML{hexdata}»'], check=True)
        print('클립보드에 넣음 — 에디터에서 Cmd+A 두 번으로 비운 뒤 Cmd+V')
    return 0


if __name__ == '__main__':
    sys.exit(main())
