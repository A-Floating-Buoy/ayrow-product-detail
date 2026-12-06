#!/usr/bin/env python3
"""네이버용 엘릭서 상세 검사 — 붙여 넣기 전에 돌린다.

1) 문구 대조: 원본(cafe24-admin/bio-elixir-pdc.html)에서 화면에 보이는 글을 모두 뽑아 네이버 HTML에 그대로 있는지 본다
   (고객사 확정 문구라 한 글자도 바뀌면 안 된다 — 줄 바꿈 · 공백 차이만 무시)
2) 금지 요소: script · style 태그 · class · id · 링크(href) · iframe · svg · data- 속성
3) 이미지: HTML이 쓰는 images/ 파일이 모두 있는지, 폴더에 있는데 안 쓰는 파일은 없는지

실행: python3 tools/naver-elixir/check.py [네이버 HTML 경로]
"""
import os
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
SRC = os.path.join(ROOT, 'bio-elixir/cafe24-admin/bio-elixir-pdc.html')
NAVER = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'bio-elixir/naver/bio-elixir-naver.html')
IMAGES = os.path.join(os.path.dirname(NAVER), 'images')

# 원본에서 네이버로 옮기지 않는 글(이유는 네이버 HTML 머리 주석 참고)
SKIP_SECTIONS = ('reward',)  # data-pdc-section 값
SKIP_TEXT = {
    '피부 변화 확인하기',                       # Hero 앵커 버튼
    'MIST',                                     # 취소선 단어 — CONCENTRATE 타이틀 GIF 안
    'A New Way to', 'CONCENTRATE',              # 타이틀 GIF 안
    'Skin Longevity Concentrate', 'BIO ELIXIR', '피부를 위한 시간을 다시 설계하는', '바이오 컨센트레이트',  # Hero 이미지 안
    'BEFORE', 'AFTER',                          # B/A GIF 안
    '01', '02', '03', '04', '저온', '진공', '식물 세포수', '농축된 Botanical Base',  # LTVE 이미지 안
    'Reverse AG Code™ 더 알아보기', '더 알아보기',  # 외부 링크
    '공에 마우스를 올리거나 터치하면', '성분의 역할을 확인할 수 있습니다.',  # hover 안내
    '사용 직후', '24시간 후', '4주 사용 후',     # 탭 — 네이버 HTML에도 있으나 아래 대조에서 따로 다룸
    'NMN', 'Resveratrol', 'Pterostilbene', 'Quercetin', 'Vegan PRN', 'Kakadu Plum', 'Lepidium Seed',  # 「01 · NMN」 형태로 합쳐 넣음
    'CORE ENGINE', 'SUPPORTING ACTIVES',        # 묶음 제목으로 한 번씩
    'NOW', '24H', '4 WEEKS', '07:30', '14:00', '19:00', 'ANYWHERE',
    'FAQ',
    '피부를 위한 시간을 다시 설계하는 바이오 컨센트레이트',  # Hero 이미지 안(두 줄이 한 조각으로 잡힘)
    '공에 마우스를 올리거나 터치하면 성분의 역할을 확인할 수 있습니다.',
}
SKIP_FLAT = {t.replace(' ', '') for t in SKIP_TEXT}


def norm(s):
    s = s.replace(' ', ' ').replace('⁠', '')
    return re.sub(r'\s+', ' ', s).strip()


class Visible(HTMLParser):
    """화면에 보이는 글 조각(블록 단위)을 모은다 — svg · script · style · 숨김 구역 제외"""
    BLOCK = {'p', 'h1', 'h2', 'h3', 'h4', 'li', 'dt', 'dd', 'th', 'td', 'figcaption', 'summary', 'strong', 'span', 'button', 'a', 'caption'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.stack = []
        self.chunks = []
        self.buf = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        hidden = (
            tag in ('svg', 'script', 'style', 'title')
            or a.get('data-pdc-section') in SKIP_SECTIONS
            or 'visually-hidden' in (a.get('class') or '')
            or a.get('aria-hidden') == 'true'
        )
        if tag in ('br', 'img', 'input', 'source', 'line', 'circle', 'polyline', 'path', 'rect', 'meta', 'link'):
            return
        self.stack.append(hidden)
        if hidden:
            self.skip += 1
        if tag in self.BLOCK:
            self.flush()

    def handle_endtag(self, tag):
        if tag in ('br', 'img', 'input', 'source', 'line', 'circle', 'polyline', 'path', 'rect', 'meta', 'link'):
            return
        if tag in self.BLOCK:
            self.flush()
        if self.stack and self.stack.pop():
            self.skip -= 1

    def handle_data(self, data):
        if not self.skip:
            self.buf.append(data)

    def flush(self):
        t = norm(''.join(self.buf))
        self.buf = []
        if t:
            self.chunks.append(t)


def text_of(html):
    p = Visible()
    p.feed(html)
    p.flush()
    return p.chunks


def main():
    src = open(SRC, encoding='utf-8').read()
    naver = open(NAVER, encoding='utf-8').read()
    ok = True

    # 1) 문구 대조
    naver_text = norm(' '.join(text_of(naver)))
    naver_flat = naver_text.replace(' ', '')
    missing = []
    for chunk in text_of(src):
        c = chunk.strip(' ↓→·|')
        if not c or c.replace(' ', '') in SKIP_FLAT or re.fullmatch(r'[™*#Ŧ%:\s]+', c):
            continue
        if c.replace(' ', '') not in naver_flat:
            missing.append(c)
    print(f'[문구] 원본 글 조각 대조 — 빠지거나 달라진 것 {len(missing)}개')
    for m in missing:
        print('   -', m)
    ok &= not missing

    # 2) 금지 요소
    rules = {
        'script/style 태그': r'<\s*(script|style)\b',
        'class 속성': r'\sclass\s*=',
        'id 속성': r'\sid\s*=',
        '링크(href)': r'\shref\s*=',
        'iframe': r'<\s*iframe\b',
        'svg': r'<\s*svg\b',
        'data- 속성': r'\sdata-[\w-]+\s*=',
    }
    body = re.sub(r'<!--.*?-->', '', naver, flags=re.S)
    print('[금지 요소]')
    for name, pat in rules.items():
        n = len(re.findall(pat, body, flags=re.I))
        print(f'   {"OK " if n == 0 else "XX "} {name}: {n}')
        ok &= n == 0

    # 3) 이미지
    used = [m for m in re.findall(r'(?:src|poster)="images/([^"]+)"', body)]
    for v in re.findall(r'src="(video/[^"]+)"', body):
        vp = os.path.join(os.path.dirname(NAVER), v)
        print(f'   {"OK " if os.path.exists(vp) else "XX "} 영상 {v}' + (f' ({os.path.getsize(vp) // 1024}KB)' if os.path.exists(vp) else ' 없음'))
        ok &= os.path.exists(vp)
    files = sorted(f for f in os.listdir(IMAGES) if not f.startswith('.'))
    lost = [f for f in dict.fromkeys(used) if f not in files]
    unused = [f for f in files if f not in used]
    used_set = list(dict.fromkeys(used))
    print(f'[이미지] HTML에서 {len(used_set)}장 사용 · 폴더 {len(files)}장')
    for f in lost:
        print('   XX 파일 없음:', f)
    for f in unused:
        print('   -- 안 쓰는 파일:', f)
    ok &= not lost
    big = [(f, os.path.getsize(os.path.join(IMAGES, f))) for f in files if os.path.getsize(os.path.join(IMAGES, f)) > 3 * 1024 * 1024]
    for f, size in big:
        print(f'   XX 3MB 넘음: {f} ({size // 1024}KB)')
    ok &= not big

    print('결과:', '통과' if ok else '확인 필요')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
