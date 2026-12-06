#!/usr/bin/env python3
"""네이버 상세 3가지 방식 비교용 — 붙여넣기 파일을 한 폴더에 모으고, 번호 하나로 클립보드에 올린다(2026-12-04).

  1 반응형 HTML       bio-elixir-naver.html → apply-urls.py   → 스마트스토어 상세 「HTML 작성」에 코드 그대로(일반 텍스트)
  2 SE ONE 기본 서식   se-one-full.html      → se-apply.py     → 스마트에디터 ONE에 서식 붙여넣기
  3 하이브리드(현재본)  se-one-design.html    → se-apply.py     → 스마트에디터 ONE에 서식 붙여넣기

결과: bio-elixir/naver/compare/1-responsive.html · 2-se-one.html · 3-hybrid.html (주소가 들어간 최종본, 손으로 고치지 않음)

실행:
  python3 tools/naver-elixir/compare.py          세 파일을 다시 만든다(원본 · 주소 표가 바뀌었으면 먼저)
  python3 tools/naver-elixir/compare.py 2        2번만 다시 만든 뒤 클립보드에(1은 코드 텍스트, 2 · 3은 서식 HTML)
"""
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
TOOLS = os.path.join(ROOT, 'tools/naver-elixir')
DIR = os.path.join(ROOT, 'bio-elixir/naver')
OUT = os.path.join(DIR, 'compare')

VERSIONS = {
    '1': ('1-responsive.html', ['apply-urls.py'], 'bio-elixir-naver.upload.html', 'text'),
    '2': ('2-se-one.html', ['se-apply.py', os.path.join(DIR, 'se-one-full.html')], 'se-one-full.upload.html', 'rich'),
    '3': ('3-hybrid.html', ['se-apply.py', os.path.join(DIR, 'se-one-design.html')], 'se-one-design.upload.html', 'rich'),
}
HOW = {
    'text': '스마트스토어 상품 수정 → 상세설명 「HTML 작성」 → 기존 코드 전부 지우고 Cmd+V',
    'rich': '스마트에디터 ONE → Cmd+A 두 번으로 비운 뒤 Cmd+V',
}


def build(keys=None):
    os.makedirs(OUT, exist_ok=True)
    for key, (name, cmd, made, _) in VERSIONS.items():
        if keys and key not in keys:  # 번호를 주면 그 방식만(다른 방식 주소가 비어 있어도 되게, 2026-12-04)
            continue
        r = subprocess.run([sys.executable, os.path.join(TOOLS, cmd[0]), *cmd[1:]], capture_output=True, text=True)
        if r.returncode:
            print(f'{key} 실패:\n{r.stdout}{r.stderr}')
            sys.exit(1)
        shutil.copyfile(os.path.join(DIR, made), os.path.join(OUT, name))
        print(f'{key}  compare/{name}')


def clip(key):
    name, _, _, kind = VERSIONS[key]
    html = open(os.path.join(OUT, name), encoding='utf-8').read()
    if kind == 'text':
        subprocess.run(['pbcopy'], input=html.encode('utf-8'), check=True)
    else:
        body = re.search(r'<body[^>]*>(.*)</body>', html, re.S).group(1).strip()
        hexdata = ('<meta charset="utf-8">' + body).encode('utf-8').hex()
        subprocess.run(['osascript', '-e', f'set the clipboard to «data HTML{hexdata}»'], check=True)
    print(f'클립보드: {key}번 {name} — {HOW[kind]}')


def main():
    keys = [a for a in sys.argv[1:] if a in VERSIONS]
    build(keys)
    if keys:
        clip(keys[0])


if __name__ == '__main__':
    main()
