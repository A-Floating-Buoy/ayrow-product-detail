#!/usr/bin/env python3
"""SE ONE 디자인 우선판 2단계 — 1단계 캡처(se-design-capture.mjs)를 이미지 조각 + 움직이는 GIF 카드로 자른다(2026-12-04).

  · GIF 자리(카드)는 반드시 따로 한 장: 카드 위아래 가장 가까운 흰 줄까지 넓혀 자르고, 숨겨 찍은 바탕 위에 원본 GIF를 겹친다
  · 나머지는 MAX_CSS 이하로 나누되 한 가지 색으로만 된 줄(흰색 · 임상 띠 연하늘)에서만 자른다 — 창 안의 가장 긴 띠 가운데
    (2026-12-07 임상 띠를 자사몰처럼 연하늘 + 흰 카드로 — 예전에는 흰 줄에서만 잘랐다)
  · 조각마다 대체텍스트 = 그 높이에 있는 글 · 이미지 alt를 위에서 아래 순서로 이어 붙임
  · 결과: bio-elixir/naver/images/se-one/design/NN.jpg|gif · design/alts.json
          bio-elixir/naver/se-one-design.html = Hero GIF(00-hero.gif) + 조각(alt) + se-one-design-text.html(검색 · AI용 글 · FAQ)
  · 리뷰 구간(2026-12-07): CONCENTRATE 소개 글 다음 · 「One Formula, Three Timepoints」 앞에 제목 + 리뷰 캡처
          그 사이가 한 조각(03)에 들어 있어 흰 띠에서 둘로 나눈다(03 · 03b) — write_html이 매번 확인

실행: python3 tools/naver-elixir/se-design.py <1단계 작업 폴더>
      python3 tools/naver-elixir/se-design.py --html   이미지 그대로, html만 다시
      python3 tools/naver-elixir/se-design.py --reviews  리뷰 이미지(images/reviews → design/r00~)를 다시 만들고 html도 다시
      python3 tools/naver-elixir/se-design.py --orbs     Harmony 성분 구슬 그림자 지운 판(images/se-one/orbs/) 만들기
"""
import html
import json
import re
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
NAVER = os.path.join(ROOT, 'bio-elixir/naver')
OUT = os.path.join(NAVER, 'images/se-one/design')
BOTTLE_RATIO = 0.24  # 74 + 4 병 GIF 폭 = 조각 폭의 24%(PC 약 200px · 모바일 약 90px, 2026-12-04)
MAX_CSS = 1400  # 조각 최대 높이(css)
MIN_CSS = 500    # 조각 최소 높이 — 이보다 짧게는 자르지 않음
WHITE = 250
CIEL = (235, 242, 254)  # 임상 띠 #EBF2FE — 이 색으로만 된 줄에서도 자른다(2026-12-07)
GRAPH_GIFS = ('04-clinical-now-temperature', '07-clinical-24h-hydration', '08-clinical-4w-skin-aging-index',
              '09-clinical-4w-elasticity', '10-clinical-4w-eye-wrinkle', '11-clinical-4w-skin-texture')
NO_KEY = ('how-to-steps.gif',)  # 흰 바탕에 놓였어도 흰색 투명 처리를 하지 않는 GIF — 연회색(#F7F7F7) 칸이 지워지지 않게
GIF_W = 848     # GIF 카드 · Hero GIF 폭 = 네이버 PC 상세가 받는 폭(?type=w848, 2026-12-04 확인) — 860이면 848로 미세 축소돼 번짐. JPG 조각은 캡처 폭(x2 = 1720) 그대로


def load_full(work, L):
    p = os.path.join(work, 'full.png')
    if not os.path.exists(p):
        tiles = sorted(f for f in os.listdir(work) if f.startswith('tile-'))
        ims = [Image.open(os.path.join(work, t)).convert('RGB') for t in tiles]
        full = Image.new('RGB', (ims[0].width, sum(i.height for i in ims)), 'white')
        y = 0
        for i in ims:
            full.paste(i, (0, y)); y += i.height
        full.save(p)
    return Image.open(p).convert('RGB')


def main():
    if sys.argv[1] == '--reviews':
        make_reviews()
        write_html(json.load(open(os.path.join(OUT, 'alts.json'), encoding='utf-8')))
        return
    if sys.argv[1] == '--html':  # 이미지는 그대로 두고 se-one-design.html만 다시(텍스트 블록 · Hero 수정 뒤)
        write_html(json.load(open(os.path.join(OUT, 'alts.json'), encoding='utf-8')))
        return
    if sys.argv[1] == '--orbs':
        make_orbs()
        return
    if sys.argv[1] == '--bounds':  # se-design-capture.mjs가 부름: 그래프 GIF 좌우 그림 범위
        out = {}
        for f in sys.argv[2:]:
            L, R, W = content_bounds(os.path.join(NAVER, f))
            out[f] = {'L': L, 'R': R, 'W': W}
        print(json.dumps(out))
        return
    work = sys.argv[1]
    L = json.load(open(os.path.join(work, 'layout.json')))
    d = L['dpr']
    full = load_full(work, L)
    arr = np.asarray(full)
    white = flat_rows(arr)  # 줄마다 한 가지 색(흰색 · 연하늘)으로만 되어 있는지 — 자를 수 있는 줄
    H = len(white)

    def up(y):
        while y > 0 and not white[y - 1]:
            y -= 1
        return y

    def down(y):
        while y < H and not white[y]:
            y += 1
        return y

    # GIF 카드 구간
    cards = []
    for u in L['units']:
        top = up(int(u['unit']['y'] * d))
        bot = down(int(np.ceil((u['unit']['y'] + u['unit']['h']) * d)))
        cards.append((top, bot, u))
    cards.sort(key=lambda c: c[0])

    # 흰 구간 나누기
    def split(a, b):
        out = []
        while b - a > MAX_CSS * d:
            lo, hi = a + int(MIN_CSS * d), a + int(MAX_CSS * d)
            best, run_s = None, None
            for y in range(lo, hi + 1):
                if white[y] and run_s is None:
                    run_s = y
                if (not white[y] or y == hi) and run_s is not None:
                    e = y if not white[y] else y + 1
                    if best is None or e - run_s >= best[1] - best[0]:
                        best = (run_s, e)
                    run_s = None
            if best is None:
                print(f'  ! 흰 줄 없음 {a / d:.0f}~{hi / d:.0f}css — 강제로 자름')
                cut = hi
            else:
                cut = (best[0] + best[1]) // 2
            out.append((a, cut)); a = cut
        out.append((a, b))
        return out

    pieces, y = [], 0
    for top, bot, u in cards:
        if top > y:
            pieces += [('jpg', a, b, None) for a, b in split(y, top)]
        pieces.append(('gif', top, bot, u)); y = bot
    if y < H:
        pieces += [('jpg', a, b, None) for a, b in split(y, H)]
    # 흰 줄뿐인 조각(카드와 카드 사이 간격)은 반씩 위아래 조각에 붙인다 — 버리면 카드끼리 붙어 보임(2026-12-04)
    merged = []
    for i, p in enumerate(pieces):
        if p[0] == 'jpg' and white[p[1]:p[2]].all():
            mid = (p[1] + p[2]) // 2
            if merged:
                k, a0, _, u0 = merged[-1]; merged[-1] = (k, a0, mid, u0)
            else:
                mid = p[1]
            if i + 1 < len(pieces):
                k, _, b1, u1 = pieces[i + 1]; pieces[i + 1] = (k, mid, b1, u1)
            elif merged:
                k, a0, _, u0 = merged[-1]; merged[-1] = (k, a0, p[2], u0)
            continue
        merged.append(p)
    pieces = merged

    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if not f.startswith(('00-', 'r')):  # 00-hero.gif(영상 변환) · 리뷰 r00~(--reviews로 따로 만듦)는 남김
            os.remove(os.path.join(OUT, f))
    make_hero()
    items = [(t['y'] * d, t['t']) for t in L['texts']] + [(a['y'] * d, a['t']) for a in L['alts']]
    items.sort(key=lambda x: x[0])
    tmp = tempfile.mkdtemp(prefix='se-design-gif-')
    result = []
    for n, (kind, a, b, u) in enumerate(pieces, 1):
        name = f'{n:02d}.{kind}'
        path = os.path.join(OUT, name)
        crop = full.crop((0, a, full.width, b))
        if kind == 'jpg':
            crop.save(path, quality=95, subsampling=0, optimize=True)  # 캡처 폭 그대로(x2면 1720)
        else:
            # GIF는 860 폭으로(x2면 바탕을 반으로 줄임 — GIF 용량 · 업로드 한도 때문, 2026-12-04)
            G = GIF_W / full.width
            dg = d * G
            if G != 1:
                crop = crop.resize((GIF_W, round((b - a) * G)), Image.LANCZOS)
            bg = os.path.join(tmp, f'{n}.png'); crop.save(bg)
            src = os.path.join(NAVER, u['src'])
            gw, gh = round(u['img']['w'] * dg), round(u['img']['h'] * dg)
            gx, gy = round(u['img']['x'] * dg), round(u['img']['y'] * dg) - round(a * G)
            fps = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate',
                                  '-of', 'csv=p=0', src], capture_output=True, text=True).stdout.strip()
            args = ['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-framerate', fps, '-i', bg, '-i', src]
            # 카드 없이 흰 바탕에 놓인 GIF(타이틀 · 병): 원본 배경이 순백이 아니라(병 252,254,254) 네모가 보임 → 거의 흰색을 투명으로
            on_white = u['unit'] == u['img']
            key = ',format=rgba,colorkey=0xFFFFFF:similarity=0.03:blend=0.02' if on_white and not u['src'].endswith(NO_KEY) else ''
            # 임상 그래프(se-one/src): 원본마다 왼쪽 빈 여백이 2~11%로 달라 카드 글보다 안쪽에서 시작 → 빈 부분만 잘라 글과 같은 선에서 시작(크기는 그대로, 2026-12-04)
            # 임상 그래프(se-one/src): 원본 좌우 빈 여백을 잘라 카드 글 여백에 맞춤(2026-12-04) — 캡처 때 이미 넓혀 찍었으므로(img 박스 = GIF 전체)
            #   그림 범위 [L, R]만 잘라 그 자리에 얹는다
            trim = ''
            if os.path.basename(u['src'])[:-4] in GRAPH_GIFS:
                L, R, SW = content_bounds(src)
                k = gw / SW
                trim = f'crop={R - L + 1}:ih:{L}:0,'
                gx, gw = gx + round(L * k), round((R - L + 1) * k)
            # 74 + 4 병: 캡처 배치(480폭에 150px = 31%)대로면 PC 848폭에서 265px로 커 보임 → 폭의 24%로 줄여 칸 가운데에(2026-12-04 「중간」안)
            #   조각 높이 · 아래 조각은 그대로(다시 올릴 것은 이 조각 하나)
            if u['src'].endswith('15-botanical-bottle-fill.gif'):
                nw = round(GIF_W * BOTTLE_RATIO); nh = round(gh * nw / gw)
                gx, gy, gw, gh = gx + (gw - nw) // 2, gy + (gh - nh) // 2, nw, nh
            fg = f'[1]{trim}scale={gw}:{gh}:flags=lanczos{key}[g];[0][g]overlay={gx}:{gy}:shortest=1'
            if u['radius']:
                # 둥근 모서리: 모서리 밖은 바탕 그대로인 덮개 PNG를 한 번 더 겹친다
                m = Image.new('L', (gw, gh), 0)
                ImageDraw.Draw(m).rounded_rectangle((0, 0, gw - 1, gh - 1), radius=round(u['radius'] * dg), fill=255)
                cover = crop.crop((gx, gy, gx + gw, gy + gh)).convert('RGBA')
                cover.putalpha(m.point(lambda v: 255 - v))
                cp = os.path.join(tmp, f'{n}-cover.png'); cover.save(cp)
                args += ['-i', cp]
                fg += f'[v0];[v0][2]overlay={gx}:{gy}'
            args += ['-filter_complex',
                     f'{fg},split[a][b];'
                     f'[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle',
                     '-loop', '0', path]
            subprocess.run(args, check=True)
            # 흰 바탕 · 흰 카드 · 연하늘 띠에 걸친 GIF: 팔레트가 흰색 · 연하늘을 평균내 위아래 JPG와 이음매가 보이지 않게 맞춤
            snap_palette(path)
        alt = ' '.join(t for y, t in items if a <= y < b)
        size = os.path.getsize(path)
        result.append({'file': f'design/{name}', 'y': a / d, 'h': (b - a) / d, 'bytes': size, 'alt': alt})
        print(f'{name}  {a / d:7.0f}~{b / d:7.0f}css  높이 {(b - a) / d:5.0f}  {size / 1e6:5.2f}MB  글 {len(alt)}자')
    json.dump(result, open(os.path.join(OUT, 'alts.json'), 'w'), ensure_ascii=False, indent=1)
    print(f'{len(result)}장 → {os.path.relpath(OUT, ROOT)}')
    write_html(result)


def content_bounds(src):
    # GIF 모든 프레임을 겹쳐 바탕색(왼쪽 위 점)과 다른 픽셀이 있는 첫 · 마지막 열 → (L, R, 원본 폭)
    im = Image.open(src)
    mask, bg = None, None
    for k in range(im.n_frames):
        im.seek(k)
        a = np.asarray(im.convert('RGB')).astype(int)
        if bg is None:
            bg = a[2, 2]
        m = (np.abs(a - bg).sum(2) > 30).any(0)
        mask = m if mask is None else (mask | m)
    xs = np.where(mask)[0]
    return int(xs[0]), int(xs[-1]), im.width


def flat_rows(arr):
    # 자를 수 있는 줄: 전부 흰색(모두 WHITE 이상)이거나 전부 연하늘(CIEL ±3)
    white = arr.min(axis=(1, 2)) >= WHITE
    ciel = (np.abs(arr.astype(int) - np.array(CIEL)).max(axis=2) <= 3).all(axis=1)
    return white | ciel


def snap_palette(path):
    # 팔레트가 흰 바탕을 253 등으로, 연하늘을 ±1~2로 평균내 위아래 JPG와 이음매가 보임 →
    #   거의 흰색(모두 251 이상)은 순백, 연하늘 ±3은 #EBF2FE 그대로(ffmpeg paletteuse가 만드는 전역 팔레트)
    data = bytearray(open(path, 'rb').read())
    if data[10] & 0x80:  # 전역 팔레트
        n = 2 << (data[10] & 7)
        for i in range(13, 13 + 3 * n, 3):
            c = data[i:i + 3]
            if min(c) >= 251:
                data[i:i + 3] = b'\xff\xff\xff'
            elif max(abs(c[k] - CIEL[k]) for k in range(3)) <= 3:
                data[i:i + 3] = bytes(CIEL)
    open(path, 'wb').write(bytes(data))


def make_orbs():
    # Harmony 성분 구슬(images/20-N-harmony-orb-*.png, 192px): 원 밖에 그림자가 구워져 있어 네모 이미지 가장자리에서 잘려 보임
    #   → 원(지름 = 이미지 폭) 밖을 순백으로. 가장자리는 4배 크게 그린 원 마스크를 줄여 부드럽게(2026-12-07)
    import glob
    out = os.path.join(NAVER, 'images/se-one/orbs')
    os.makedirs(out, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(NAVER, 'images/20-*-harmony-orb-*.png'))):
        im = Image.open(f).convert('RGB')
        w, h = im.size
        k = 4
        m = Image.new('L', (w * k, h * k), 0)
        ImageDraw.Draw(m).ellipse((0, 0, w * k - 1, h * k - 1), fill=255)
        m = m.resize((w, h), Image.LANCZOS)
        Image.composite(im, Image.new('RGB', (w, h), 'white'), m).save(os.path.join(out, os.path.basename(f)), optimize=True)
        print('orb', os.path.basename(f))


HERO_GIF = os.path.join(OUT, '00-hero.gif')


def make_hero():
    # Hero 영상 → GIF. 폭 860(PC 본문 폭을 꽉 채움 — 이보다 작으면 원래 크기로 가운데에 놓임) · 8fps · 128색 · 디더 없음
    #   → 약 19.0MB(업로드 한도 20MB 안, 2026-12-04). 600px · 10fps · 256색판은 PC에서 꽉 차지 않았음. 이미 있으면 그대로
    if os.path.exists(HERO_GIF):
        return
    vf = (f'fps=8,scale={GIF_W}:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];'
          '[b][p]paletteuse=dither=none:diff_mode=rectangle')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(NAVER, 'video/01-hero-loop.mp4'),
                    '-vf', vf, '-loop', '0', HERO_GIF], check=True)


HERO_ALT = '피부를 위한 시간을 다시 설계하는 바이오 컨센트레이트 — Skin Longevity Concentrate BIO ELIXIR™'
HEAD = '''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>BIO Elixir — 스마트에디터 ONE 붙여넣기(디자인 우선판)</title>
</head>
<body style="margin:0;background:#ffffff;">
<!-- 스마트에디터 ONE 디자인 우선판(2026-12-04). 만들기: tools/naver-elixir/se-design-capture.mjs → se-design.py — 이 파일은 손으로 고치지 않는다.
     위: 반응형 원본(bio-elixir-naver.html)을 모바일 배치(폭 480 · 2배)로 찍은 조각 이미지 — 조각마다 그 높이의 문구 전부를 alt로
     아래: se-one-design-text.html(검색 · AI용 수치 · 성분 · 인증 요약 + FAQ) — 고칠 때는 그 파일을 고친 뒤 se-design.py 다시 실행
     Hero: 영상 대신 GIF(design/00-hero.gif, 860px · 8fps · 128색) — 이미지라 PC 본문 폭을 채운다(영상 칸은 PC에서 작게 나옴)
     이미지 주소: se-apply.py 가 image-urls.tsv · image-urls-se-one.tsv(design/NN) 로 바꾼다. -->
<div style="padding:0 0 24px;font-family:'Pretendard','Apple SD Gothic Neo',sans-serif;color:#0077BF;">

'''


# 리뷰(2026-12-07 카드로 교체): 자사몰 크리마 리뷰 원문 bio-elixir/naver/reviews.json 을 se-review-cards.mjs 가
#   크리마 디자인 그대로 배치 · 크기만 바꿔 1696px(848 × 2) 카드로 찍는다. 이전 방식(리뷰 화면 캡처 images/reviews/)은 쓰지 않음
REVIEW_JSON = os.path.join(NAVER, 'reviews.json')
REVIEW_TITLE = ('REVIEW', '실제 사용 후기', 'AYROW 공식 온라인 스토어 고객 리뷰')  # 셋째 = 제목 아래 출처 표기(2026-12-08)
REVIEW_DISCLAIMER = '※ 개인의 사용 경험에 따른 후기이며, 사용 결과는 개인에 따라 다를 수 있습니다.'  # 마지막 카드 아래(se-review-cards.mjs와 같은 문구)
CLINICAL_HEAD = 'One Formula, Three Timepoints'  # 리뷰는 이 글로 시작하는 조각 바로 앞
def review_alts():
    # 카드마다 alt = 태그 · 작성자 — 본문(하이라이트 표시 뺌)
    out = []
    for r in json.load(open(REVIEW_JSON, encoding='utf-8'))['reviews']:
        tags = (['재구매'] if r['repurchase'] else []) + [r['skin_type'] + ' 피부', r['age']]
        if r['concern'] != '해당없음':
            tags.append(r['concern'])
        text = re.sub(r'\s+', ' ', r['body'].replace('[[', '').replace(']]', '')).strip()
        out.append(f"별점 5점 · {' · '.join(tags)} · {r['author']} — {text.replace('[br]', ' ')}")
    if out:
        out[-1] += ' ' + REVIEW_DISCLAIMER
    return out


def save_jpg(im, path):
    # 글자 캡처라 색 번짐이 없게 4:4:4 · 높은 품질
    im.convert('RGB').save(path, 'JPEG', quality=90, subsampling=0, optimize=True)


def make_reviews():
    # 제목(r00): 조각과 같은 1720(원본 제목과 같은 배율로 찍음)
    # 카드(r01~): se-review-cards.mjs 가 1696(네이버 PC 표시 폭 848 × 2)으로 찍음 — PC에서 정확히 절반으로 줄어 또렷
    work = tempfile.mkdtemp()
    title = os.path.join(work, 'title.png')
    subprocess.run(['node', os.path.join(ROOT, 'tools/naver-elixir/se-review-title.mjs'), title, *REVIEW_TITLE], check=True)
    subprocess.run(['node', os.path.join(ROOT, 'tools/naver-elixir/se-review-cards.mjs'), work], check=True)
    cards = sorted(f for f in os.listdir(work) if f.startswith('card-') and f.endswith('.png'))
    for k, f in enumerate(['title.png'] + cards):
        im = Image.open(os.path.join(work, f)).convert('RGB')
        path = os.path.join(OUT, f'r{k:02d}.jpg')
        save_jpg(im, path)
        print(f'r{k:02d}.jpg  {im.width}×{im.height}  {os.path.getsize(path) / 1e6:.2f}MB')


def split_for_reviews(result):
    # 리뷰 자리(CONCENTRATE 소개 글 ↔ One Formula 사이)가 조각 하나 안이면 가장 긴 흰 띠 가운데에서 둘로 나눈다. 이미 나눴으면 그대로
    for i, r in enumerate(result):
        alt = r['alt']
        if alt.startswith(CLINICAL_HEAD):
            return result
        k = alt.find(CLINICAL_HEAD)
        if k <= 0:
            continue
        path = os.path.join(NAVER, 'images/se-one', r['file'])
        im = Image.open(path).convert('RGB')
        white = np.asarray(im).min(axis=(1, 2)) >= WHITE
        best, run, start = (0, 0), 0, 0
        for y, w in enumerate(white):
            if w:
                if run == 0:
                    start = y
                run += 1
                if run > best[1]:
                    best = (start, run)
            else:
                run = 0
        cut = best[0] + best[1] // 2
        stem, ext = os.path.splitext(r['file'])
        top, bottom = dict(r), dict(r)
        top['alt'], bottom['alt'] = alt[:k].strip(), alt[k:].strip()
        bottom['file'] = stem + 'b' + ext
        scale = im.height / r['h']
        top['h'], bottom['h'] = cut / scale, (im.height - cut) / scale
        bottom['y'] = r['y'] + top['h']
        save_jpg(im.crop((0, 0, im.width, cut)), path)
        save_jpg(im.crop((0, cut, im.width, im.height)), os.path.join(NAVER, 'images/se-one', bottom['file']))
        top['bytes'] = os.path.getsize(path)
        bottom['bytes'] = os.path.getsize(os.path.join(NAVER, 'images/se-one', bottom['file']))
        result = result[:i] + [top, bottom] + result[i + 1:]
        json.dump(result, open(os.path.join(OUT, 'alts.json'), 'w'), ensure_ascii=False, indent=1)
        print(f'나눔: {r["file"]} → {top["file"]}(위 {cut}px) · {bottom["file"]}(아래 {im.height - cut}px)')
        return result
    return result


def write_html(result):
    img = '<p style="text-align:center;"><img src="images/{}" alt="{}"></p>'
    result = split_for_reviews(result)
    # Hero는 GIF로 확정(2026-12-07) — 정지판(00-hero-still.jpg)은 뺌
    body = [img.format('se-one/design/00-hero.gif', html.escape(HERO_ALT))]
    reviews = []
    if os.path.exists(os.path.join(OUT, 'r00.jpg')):
        reviews = [img.format('se-one/design/r00.jpg', html.escape(' · '.join(REVIEW_TITLE)))]
        reviews += [img.format(f'se-one/design/r{k:02d}.jpg', html.escape('바이오 엘릭서 구매 리뷰 — ' + a))
                    for k, a in enumerate(review_alts(), 1)]
    for r in result:
        if r['alt'].startswith(CLINICAL_HEAD):
            body += reviews
        body.append(img.format('se-one/' + r['file'], html.escape(r['alt'])))
    text = open(os.path.join(NAVER, 'se-one-design-text.html'), encoding='utf-8').read()
    out = HEAD + '\n'.join(body) + '\n<p><br></p>\n<p><br></p>\n<p><br></p>\n\n' + text + '\n</div>\n</body>\n</html>\n'
    path = os.path.join(NAVER, 'se-one-design.html')
    open(path, 'w', encoding='utf-8').write(out)
    print('만듦:', os.path.relpath(path, ROOT))


if __name__ == '__main__':
    main()
