#!/usr/bin/env python3
"""네이버 하이브리드 3단계 — 붙여넣기 html에 업로드한 이미지 주소를 넣고, 서식 HTML로 클립보드에 올린다(2026-12-07).

주소 표: <제품>/naver/image-urls.tsv (design/NN.jpg<TAB>https://shop-phinf.pstatic.net/…)
  · 표에 없는 조각은 빈칸으로 덧붙여 둔다 — 주소가 빈 이미지가 있으면 목록을 보이고 만들지 않는다
  · 올린 주소 확인: pbpaste | python3 tools/naver-elixir/verify-urls.py <제품>/naver/images/design  → 「통과」면 끝 줄들을 표에 옮긴다
    (verify-urls.py는 파일 이름만 내놓으므로 표에는 design/ 를 붙인다)

실행: python3 tools/naver-hybrid/apply.py <제품> [--clip]
  · 결과: <제품>/naver/<제품>-design.upload.html
  · --clip: body 안쪽을 서식 HTML로 클립보드에(에디터에서 Cmd+A 두 번으로 비운 뒤 Cmd+V)
"""
import os
import re
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))


def read_tsv(path):
    urls = {}
    if os.path.exists(path):
        for line in open(path, encoding='utf-8'):
            if not line.strip() or line.startswith('#'):
                continue
            name, _, url = line.rstrip('\n').partition('\t')
            urls[name.strip()] = url.strip()
    return urls


def main():
    product = sys.argv[1]
    base = os.path.join(ROOT, product, 'naver')
    src = os.path.join(base, f'{product}-design.html')
    tsv = os.path.join(base, 'image-urls.tsv')
    html = open(src, encoding='utf-8').read()
    pat = r'src="images/([^"]+)"'
    used = list(dict.fromkeys(re.findall(pat, html)))
    urls = read_tsv(tsv)
    new = [n for n in used if n not in urls]
    if new:
        with open(tsv, 'a', encoding='utf-8') as f:
            if not os.path.getsize(tsv) if os.path.exists(tsv) else True:
                f.write(f'# {product} 네이버 하이브리드 이미지 주소 — 파일 이름<TAB>주소(스마트에디터에 올린 shop-phinf 주소, ?type= 꼬리 없이)\n')
            for n in new:
                f.write(f'{n}\t\n')
        print(f'주소 표에 빈 줄 {len(new)}개 추가: {os.path.relpath(tsv, ROOT)}')
        urls = read_tsv(tsv)
    empty = [n for n in used if not urls.get(n, '').startswith('https://')]
    if empty:
        print(f'주소가 없는 이미지 {len(empty)}장 — 올린 뒤 주소 표를 채우고 다시 실행:')
        for n in empty:
            print('  -', n)
        return 1
    out = re.sub(pat, lambda m: f'src="{urls[m.group(1)]}"', html)
    out = re.sub(r'<!--.*?-->\s*', '', out, flags=re.S)
    out_path = re.sub(r'\.html$', '.upload.html', src)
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
