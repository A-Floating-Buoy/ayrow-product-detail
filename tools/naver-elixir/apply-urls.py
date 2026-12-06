#!/usr/bin/env python3
"""스마트에디터로 올린 이미지 주소를 네이버 상세 HTML에 넣는다.

1) bio-elixir/naver/image-urls.tsv 에 파일 이름마다 업로드한 이미지 주소를 적는다(탭으로 구분)
   영상(video/01-hero-loop.mp4)은 스마트에디터가 주소를 주지 않으므로 회사 CDN에 올린 주소를 적는다
2) python3 tools/naver-elixir/apply-urls.py
3) bio-elixir/naver/bio-elixir-naver.upload.html 내용을 스마트스토어 상세 설명 > HTML 작성에 붙여 넣는다

주소가 빈 줄이 있으면 어떤 파일이 남았는지 알려 주고 만들지 않는다.
"""
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
DIR = os.path.join(ROOT, 'bio-elixir/naver')
SRC = os.path.join(DIR, 'bio-elixir-naver.html')
TSV = os.path.join(DIR, 'image-urls.tsv')
OUT = os.path.join(DIR, 'bio-elixir-naver.upload.html')


TAGS = r'(p|span|td|th|b)'


def match_hybrid(html):
    """반응형(1번)을 하이브리드 이미지와 같은 굵기 기준으로 맞춘다(2026-12-04). 원본은 하이브리드 캡처에도 쓰여 여기서만 고친다.
    - 굵기를 직접 준 글(600 · 700) 안의 <strong>은 bolder로 900이 된다 → 부모 굵기 그대로(se-design-capture.mjs와 같은 규칙)
    - 한글 없이 영문만 있는 글 덩어리 중 600 이상 → -100
    - LTVE 4단계: 글이 큰 자사몰판 대신 글 줄인 SE판(images/se-one/19-ltve-steps.jpg)
    """
    def fix(m):
        tag, attrs, body = m.group(1), m.group(2), m.group(3)
        w = re.search(r'font-weight:\s*(\d+)', attrs)
        if not w:
            return m.group(0)
        body = body.replace('<strong>', '<strong style="font-weight:inherit;">')
        text = re.sub(r'<[^>]+>', '', body)
        if int(w.group(1)) >= 600 and re.search('[A-Za-z]', text) and not re.search('[가-힣]', text):
            attrs = attrs.replace(w.group(0), f'font-weight:{int(w.group(1)) - 100}', 1)
        return f'<{tag}{attrs}>{body}</{tag}>'

    html = re.sub(r'<' + TAGS + r'(\s[^>]*)>(.*?)</\1>', fix, html, flags=re.S)
    return html.replace('src="images/19-ltve-steps.jpg"', 'src="images/se-one/19-ltve-steps.jpg"')


def main():
    html = open(SRC, encoding='utf-8').read()
    urls = {}
    for line in open(TSV, encoding='utf-8'):
        if not line.strip() or line.startswith('#'):
            continue
        name, _, url = line.rstrip('\n').partition('\t')
        urls[name.strip()] = url.strip()

    # SE ONE용 이미지(images/se-one/)는 image-urls-se-one.tsv 주소를 'se-one/파일 이름'으로 쓴다
    for line in open(os.path.join(DIR, 'image-urls-se-one.tsv'), encoding='utf-8'):
        if not line.strip() or line.startswith('#'):
            continue
        name, _, url = line.rstrip('\n').partition('\t')
        urls['se-one/' + name.strip()] = url.strip()

    html = match_hybrid(html)

    # images/ 는 파일 이름으로, video/ 는 'video/파일 이름'으로 표에 적는다 · src와 poster 둘 다 바꾼다
    PAT = r'(src|poster)="(?:images/([^"]+)|(video/[^"]+))"'
    used = [m[1] or m[2] for m in re.findall(PAT, html)]
    empty = [n for n in dict.fromkeys(used) if not urls.get(n)]
    if empty:
        print(f'주소가 비어 있는 이미지 {len(empty)}장 — image-urls.tsv 를 채운 뒤 다시 실행:')
        for n in empty:
            print('  -', n)
        return 1
    bad = [n for n in dict.fromkeys(used) if not urls[n].startswith('https://')]
    if bad:
        print('https:// 로 시작하지 않는 주소:', ', '.join(bad))
        return 1

    out = re.sub(PAT, lambda m: f'{m.group(1)}="{urls[m.group(2) or m.group(3)]}"', html)
    # 붙여 넣을 파일에는 작업용 주석을 남기지 않는다(스마트스토어에 그대로 저장됨)
    out = re.sub(r'<!--.*?-->\s*', '', out, flags=re.S)
    open(OUT, 'w', encoding='utf-8').write(out)
    print(f'만듦: {os.path.relpath(OUT, ROOT)} (이미지 · 영상 {len(set(used))}개 주소 교체)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
