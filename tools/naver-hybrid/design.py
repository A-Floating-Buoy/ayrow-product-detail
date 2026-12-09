#!/usr/bin/env python3
"""네이버 하이브리드 2단계 — 1단계 캡처(capture.mjs)를 이미지 조각 + 움직이는 GIF로 자르고 붙여넣기 html을 만든다(2026-12-07, 선베일 · 세트).

엘릭서(tools/naver-elixir/se-design.py)와 같은 규칙
  · JPG 조각: 캡처 폭 그대로(1720) · 1400css 이하 · 흰 줄에서만 자름(창 안 가장 긴 흰 띠 가운데) · 흰 줄뿐인 조각은 위아래에 반씩
  · GIF: 폭 848(네이버 PC 상세가 받는 폭 ?type=w848) · 숨겨 찍은 바탕 위에 영상을 겹침 · 둥근 모서리는 덮개
  · 조각마다 그 높이의 글 · 이미지 alt를 대체텍스트로
엘릭서와 다른 점
  · GIF 원본이 영상(mp4) — 영상 칸 모양(object-fit: cover)대로 잘라 맞춤. 영상은 <제품>/naver/video/에 받아 둠
  · 영상 칸 위아래는 「단색 줄」(흰색만이 아니라 파란 띠 등)까지 넓혀 자름 — SE ONE은 이미지 사이에 간격을 넣지 않음(엘릭서 12-04 확인)
  · 영상마다 GIF/정지(jpg) 고를 수 있음(VIDEO_MODE) · GIF가 20MB를 넘으면 fps · 색 수를 차례로 낮춤

실행: python3 tools/naver-hybrid/design.py <제품> <1단계 작업 폴더>
      python3 tools/naver-hybrid/design.py <제품> --html    이미지 그대로, html만 다시
결과: <제품>/naver/images/design/NN.jpg|gif · alts.json · <제품>/naver/<제품>-design.html(+ <제품>-design-text.html)
"""
import hashlib
import html
import json
import re
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

import numpy as np
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
MAX_CSS = 1400
MIN_CSS = 500
WHITE = 250
FLAT = 3          # 단색 줄: 줄 안 색 차이(채널별 최댓값 - 최솟값)가 이 이하
GIF_W = 848
GIF_LIMIT = 19.5e6  # 업로드 한도 20MB 안쪽
# GIF 설정 사다리: (fps, 색 수) — 앞에서부터 시도해 한도 안에 드는 첫 설정
RESERVE = 10  # 단계 카드 GIF에서 카드 색으로 따로 남기는 색 수
LADDER = [(10, 128), (8, 128), (8, 96), (6, 96), (6, 64), (5, 64), (4, 64)]

PRODUCTS = {
    'sun-veil': {
        'text_gap': 0,  # 마지막 이미지(메이크업 루틴) → 텍스트 블록(데이터로 검증된 기술) 사이 빈 줄 없음(2026-12-09 사용자)
        'dir': 'sun-veil/naver',
        'title': '리버스 AG 코드™ 선베일',
        # 영상(구역 이름) → 'gif' | 'still'(정지 jpg — 영상 STILL_AT초 장면) — 2026-12-07 사용자: 전부 GIF로 만들어 보고 아니면 정지로
        'video_mode': {'hero': 'gif', 'film-membrane-standard': 'gif', 'how-it-works': 'gif', 'reverse-ag-code-formula': 'gif', 'how-to-use': 'gif'},
        # 리뷰(2026-12-08 사용자): Aeroflow · Invisible · Seamless · Gentle(hero) 다음 = 모델 사진(problem 섹션) 앞
        #   처음엔 모델 사진 다음(「선케어가 가장 먼저 무너지는 자리」 앞)이었으나 사진이 problem 섹션의 대표 이미지라 섹션째 뒤로
        #   카드는 엘릭서 도구(se-review-cards.mjs)로 1720폭
        'reviews': {'json': 'sun-veil/naver/reviews.json', 'photos': 'sun-veil/naver/images/reviews/cards',
                    'before_section': 'problem', 'label': '선베일 구매 리뷰'},
    },
    'set': {
        'dir': 'set/naver',
        'title': '스킨 롱제비티 레디 키트',
        'video_mode': {},
        # 리뷰(2026-12-08 사용자): 「Two Products, Two Weeks」(set-clinical) 앞. 임상 띠가 연하늘이라 띠 위 흰 여백 가운데에서 자름(cut: above)
        'reviews': {'json': 'set/naver/reviews.json', 'photos': 'set/naver/images/reviews/cards',
                    'before_section': 'set-clinical', 'cut': 'above', 'label': '에이로우 구매 리뷰'},
        # Harmony Ratio(2026-12-08 사용자 「엘릭서 상세 페이지와 같게」): 섹션 전체를 엘릭서 네이버판 조각 19 · 20으로 바꿔 끼움
        #   (가운데 정렬 소개 · 7성분 그리드 · CORE ENGINE · SUPPORTING ACTIVES · FORMULA SUPPORT 2×2 · 비건 — 글은 세트와 같음)
        # Botanical Base | 피뿌리풀 LTVE™ + Low Temperature Vacuum Extraction(2026-12-09 사용자 「엘릭서 상세 페이지와 같게」): 두 섹션을 엘릭서 네이버판
        #   조각 16 · 17 · 18로(병 일러스트 GIF · 74%/4% 카드 2단 · 아이콘 3단 가로). 엘릭서 18 한 장에 두 섹션이 걸쳐 있어 botanical 시작 ~ ltve 끝을 한 번에
        #   바로 위 STECHA 섹션 피뿌리풀 사진이 경계까지 닿아 있어, 시작점을 위가 아니라 아래 흰 띠에서 자름(start_down — 위로 자르면 사진째 들려 나갔음)
        'replace': [{'section': 'botanical', 'to_section': 'ltve', 'start_down': True,
                     'images': ['bio-elixir/naver/images/se-one/design/16.jpg', 'bio-elixir/naver/images/se-one/design/17.gif',
                                'bio-elixir/naver/images/se-one/design/18.jpg']},
                    {'section': 'harmony',
                     'images': ['bio-elixir/naver/images/se-one/design/19.jpg', 'bio-elixir/naver/images/se-one/design/20.jpg']}],
    },
}
STILL_AT = 1.0
REVIEW_TITLE = ('REVIEW', '실제 사용 후기', 'AYROW 공식 온라인 스토어 고객 리뷰')  # 엘릭서와 같은 제목 · 출처
REVIEW_DISCLAIMER = '※ 개인의 사용 경험에 따른 후기이며, 사용 결과는 개인에 따라 다를 수 있습니다.'  # se-review-cards.mjs가 마지막 카드 아래에 찍는 문구


def make_reviews(c, W):
    # 리뷰 제목 + 카드 이미지(폭 W)를 엘릭서 도구로 찍어 [(png 경로, alt)] 로
    rv = c['reviews']
    work = tempfile.mkdtemp(prefix='naver-reviews-')
    title = os.path.join(work, 'title.png')
    subprocess.run(['node', os.path.join(ROOT, 'tools/naver-elixir/se-review-title.mjs'), title, *REVIEW_TITLE], check=True)
    subprocess.run(['node', os.path.join(ROOT, 'tools/naver-elixir/se-review-cards.mjs'), work,
                    os.path.join(ROOT, rv['json']), os.path.join(ROOT, rv['photos']), str(W)], check=True)
    cards = sorted(f for f in os.listdir(work) if f.startswith('card-') and f.endswith('.png'))
    alts = []
    for r in json.load(open(os.path.join(ROOT, rv['json']), encoding='utf-8'))['reviews']:
        tags = (['재구매'] if r.get('repurchase') else []) + [t for t in (r.get('skin_type') and r['skin_type'] + ' 피부', r.get('age'),
                                                                  r.get('concern') if r.get('concern') not in (None, '해당없음') else None) if t]
        text = re.sub(r'\s+', ' ', r['body'].replace('[[', '').replace(']]', '').replace('[br]', ' ')).strip()
        alts.append(f"{rv['label']} — 별점 5점 · {' · '.join(tags)} · {r['author']} — {text}")
    alts[-1] += ' ' + REVIEW_DISCLAIMER
    return [(title, ' · '.join(REVIEW_TITLE))] + [(os.path.join(work, f), a) for f, a in zip(cards, alts)]


def cfg(product):
    c = dict(PRODUCTS[product])
    c['base'] = os.path.join(ROOT, c['dir'])
    c['out'] = os.path.join(c['base'], 'images/design')
    c['video'] = os.path.join(c['base'], 'video')
    return c


def load_full(work):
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


def fetch_video(c, v):
    # 영상 주소(Vimeo progressive) → <제품>/naver/video/<구역>-<해시>.mp4 (이미 있으면 그대로)
    os.makedirs(c['video'], exist_ok=True)
    name = f"{v['section']}-{hashlib.md5(v['src'].split('?')[0].encode()).hexdigest()[:8]}.mp4"
    path = os.path.join(c['video'], name)
    if os.path.exists(path):
        return path
    for other in PRODUCTS.values():  # 다른 제품에서 이미 받은 같은 영상(세트 ↔ 선베일)이면 복사
        o = os.path.join(ROOT, other['dir'], 'video', name)
        if os.path.exists(o):
            shutil.copyfile(o, path)
            print(f'  영상 복사 {os.path.relpath(o, ROOT)}')
            return path
    req = urllib.request.Request(v['src'], headers={'User-Agent': 'Mozilla/5.0'})
    for n in range(3):  # 연결이 끊기면 다시(2026-12-07 세트에서 Connection reset)
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
            break
        except (OSError, urllib.error.URLError) as e:
            if n == 2:
                raise
            print(f'  영상 받기 실패({e}) — 다시')
            time.sleep(3)
    open(path + '.part', 'wb').write(data)
    os.replace(path + '.part', path)  # 받다 끊겨도 반쪽 파일이 남지 않게
    print(f'  영상 받음 {name} {len(data) / 1e6:.1f}MB')
    return path


def cover_filter(v, w, h):
    # object-fit: cover(object-position 가운데 기준) — 영상을 칸 비율로 잘라 w×h로
    vw, vh = v['vw'], v['vh']
    box = v['img']['w'] / v['img']['h']
    if vw / vh > box:
        cw, ch = round(vh * box), vh
    else:
        cw, ch = vw, round(vw / box)
    px, py = [float(s.rstrip('%')) / 100 if s.endswith('%') else 0.5 for s in (v.get('pos') or '50% 50%').split()[:2]]
    cx, cy = round((vw - cw) * px), round((vh - ch) * py)
    if v.get('fit') not in ('cover', None, ''):
        cw, ch, cx, cy = vw, vh, 0, 0  # contain · fill은 늘려 맞춤(지금 선베일은 모두 cover)
    return f'crop={cw}:{ch}:{cx}:{cy},scale={w}:{h}:flags=lanczos'


def detect_corners(bg, gx, gy, gw, gh, r):
    # 둥근 모서리를 배경 그림으로 판정(2026-12-09): 영상을 숨기고 찍은 배경에서 모서리 끝 픽셀이 같은 변 가운데(칸 안쪽 색)와 다르면 둥근 모서리
    #   capture.mjs의 corners(DOM 위치 비교)가 선베일 · 세트 How it Protects에서 넷 다 false로 나와(실제는 칸과 영상 위치가 같음) 네모로 얹혀 모서리가 칸 밖으로 튀었음
    #   세트 포뮬러 카드처럼 영상이 카드 위쪽만 채우면 아래 모서리 끝은 카드 색 그대로라 false로 남음
    px = bg.convert('RGB').load()
    k = max(1, r // 6)
    diff = lambda a, b: max(abs(x - y) for x, y in zip(a, b)) > 24
    pts = [((gx + k, gy + k), (gx + gw // 2, gy + k)), ((gx + gw - 1 - k, gy + k), (gx + gw // 2, gy + k)),
           ((gx + gw - 1 - k, gy + gh - 1 - k), (gx + gw // 2, gy + gh - 1 - k)), ((gx + k, gy + gh - 1 - k), (gx + gw // 2, gy + gh - 1 - k))]
    W, H = bg.size
    ok = lambda q: 0 <= q[0] < W and 0 <= q[1] < H
    return [diff(px[c], px[m]) if ok(c) and ok(m) else True for c, m in pts]


def snap_edges(bg, gx, gy, gw, gh):
    # 영상 칸이 조각 위 · 아래 끝에서 2px 안쪽까지 닿으면 끝까지 늘림(2026-12-09): 반올림 틈 1~2줄에 영상 뒤 칸 바탕(연회색)이 드러나
    #   이음매에 흰 선이 보였음(선베일 · 세트 How it Protects 아래 2줄, 포뮬러 · Aeroflow 위 1줄)
    if 0 < gy <= 2:
        gh += gy; gy = 0
    if 0 < bg.height - (gy + gh) <= 2:
        gh = bg.height - gy
    return gx, gy, gw, gh


def corner_cover(bg, gx, gy, gw, gh, r, corners=(True, True, True, True)):
    m = Image.new('L', (gw, gh), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, gw - 1, gh - 1), radius=r, fill=255, corners=tuple(corners))
    cover = bg.crop((gx, gy, gx + gw, gy + gh)).convert('RGBA')
    cover.putalpha(m.point(lambda a: 255 - a))
    return cover


def make_gif(bgpath, src, vf, gx, gy, cover, out, tmp, layers=()):
    # layers: (png, x, y, 시작초, 끝초) — 그 시간에만 얹는 층(영상과 맞물린 단계 카드)
    for fps, colors in LADDER:
        args = ['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-framerate', str(fps), '-i', bgpath, '-i', src]
        # overlay는 format=rgb(2026-12-09): 기본(yuv420)은 x를 짝수로 내림해 x=35 영상이 34에 얹혔음 — 카드가 아래 JPG 조각보다 1px(1720 기준 2px) 왼쪽으로
        #   밀려 이음매에 세로 계단선이 보였음(선베일 · 세트 포뮬러 블루 카드). 좌우 20px 안쪽 영상(Aeroflow · How it Protects · 포뮬러 · How to Use) 모두 해당
        fg = f'[1]fps={fps},{vf}[g];[0][g]overlay={gx}:{gy}:shortest=1:format=rgb'
        if cover:
            args += ['-i', cover]
            fg += f'[v0];[v0][2]overlay={gx}:{gy}:format=rgb'
        n0 = 3 if cover else 2
        for j, (lp, lx, ly, t0, t1) in enumerate(layers):
            args += ['-i', lp]
            fg += f"[l{j}];[l{j}][{n0 + j}]overlay={lx}:{ly}:format=rgb:enable='between(t,{t0},{t1})'"
        if layers:
            # 단계 카드가 있으면 색표를 둘로 나눠 만듦(2026-12-08): 영상 색은 움직이는 부분 기준(diff)으로 colors - RESERVE개,
            #   카드 색(파랑 글자 · 크림 · 회색 · 흰색 등)은 카드 장면에서 RESERVE개를 따로 뽑아 합침
            #   — full로 한 번에 뽑으면 넓은 카드 바탕이 색을 차지해 영상 화질이 떨어졌고, diff만 쓰면 카드 파랑이 회색이 됐음
            pal = os.path.join(tmp, 'pal-video.png')
            subprocess.run(args + ['-filter_complex', f'{fg},palettegen=max_colors={colors - RESERVE}:stats_mode=diff', '-update', '1', '-frames:v', '1', pal], check=True)
            vids = list(dict.fromkeys(Image.open(pal).convert('RGB').getdata()))[:colors - RESERVE]
            strip = Image.new('RGB', (sum(Image.open(l[0]).width for l in layers), max(Image.open(l[0]).height for l in layers)))
            x = 0
            for l in layers:
                im = Image.open(l[0]).convert('RGB'); strip.paste(im, (x, 0)); x += im.width
            # 카드 후보 64색 중에서 「영상 색표로 가장 못 나타내는 색」(픽셀 수 × 가장 가까운 색과의 거리²)부터 차례로 RESERVE개
            #   — 많이 쓰인 순서로만 고르면 흰색 · 회색만 남고 면적이 작은 파란 글자가 빠졌음
            q = strip.quantize(64, method=Image.Quantize.MEDIANCUT).convert('RGB')
            cand = q.getcolors(64 * 4)
            cols = list(dict.fromkeys(vids))
            for _ in range(RESERVE):
                d2 = lambda c_: min(sum((a_ - b_) ** 2 for a_, b_ in zip(c_, v_)) for v_ in cols)
                n_, best = max(((n_ * d2(c_), c_) for n_, c_ in cand), key=lambda t: t[0])
                if n_ == 0:
                    break
                cols.append(best)
            cols += [cols[-1]] * (256 - len(cols))
            pim = Image.new('RGB', (16, 16)); pim.putdata(cols[:256])
            palp = os.path.join(tmp, 'pal.png'); pim.save(palp)
            args += ['-i', palp, '-filter_complex',
                     f'{fg}[x];[x][{n0 + len(layers)}]paletteuse=dither=none:diff_mode=rectangle', '-loop', '0', out]
        else:
            args += ['-filter_complex',
                     f'{fg},split[a][b];[a]palettegen=max_colors={colors}:stats_mode=diff[p];'
                     f'[b][p]paletteuse=dither=none:diff_mode=rectangle', '-loop', '0', out]
        subprocess.run(args, check=True)
        size = os.path.getsize(out)
        if size <= GIF_LIMIT:
            return fps, colors, size
        print(f'    {fps}fps · {colors}색 {size / 1e6:.1f}MB — 한도 넘음, 낮춤')
    return fps, colors, size


def make_anim_gif(work, v, crop, a, d, full_w, out, tmp, n):
    # 움직임 GIF: 조각 바탕 위 자리(rect)에 capture.mjs가 찍은 프레임을 차례로 얹음
    #   반짝임(Hero 문구 — 사진 위 넓은 띠)은 JPG와 같은 1720폭(이음매에서 선명도가 안 달라지게), 나머지는 848폭
    G = 1 if v['kind'] == 'shine' else GIF_W / full_w
    bg = crop if G == 1 else crop.resize((round(crop.width * G), round(crop.height * G)), Image.LANCZOS)
    r = v['rect']
    x0, y0 = round(r['x'] * d * G), round(r['y'] * d * G) - round(a * G)
    w, h = round(r['w'] * d * G), round(r['h'] * d * G)
    src = os.path.join(work, v['frames']['dir'])
    fdir = os.path.join(tmp, f'{n}-anim')
    os.makedirs(fdir, exist_ok=True)
    for i, f in enumerate(sorted(os.listdir(src))):
        fr = Image.open(os.path.join(src, f)).convert('RGB').resize((w, h), Image.LANCZOS)
        cv = bg.copy(); cv.paste(fr, (x0, y0)); cv.save(os.path.join(fdir, f'f{i:04d}.png'))
    fps = v['frames']['fps']
    dither = 'bayer:bayer_scale=3' if v['kind'] == 'compare' else 'none'  # 사진은 디더링(엘릭서 비교 GIF와 같음)
    for colors in (256, 128, 64):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', os.path.join(fdir, 'f%04d.png'),
                        '-vf', f'split[a][b];[a]palettegen=max_colors={colors}:stats_mode=full[p];[b][p]paletteuse=dither={dither}:diff_mode=rectangle',
                        '-loop', '0', out], check=True)
        size = os.path.getsize(out)
        if size <= GIF_LIMIT:
            break
        print(f'    {colors}색 {size / 1e6:.1f}MB — 한도 넘음, 낮춤')
    return size, fps, colors


def main():
    product = sys.argv[1]
    c = cfg(product)
    if sys.argv[2] == '--html':
        write_html(c, json.load(open(os.path.join(c['out'], 'alts.json'), encoding='utf-8')))
        return
    work = sys.argv[2]
    L = json.load(open(os.path.join(work, 'layout.json')))
    d = L['dpr']
    full = load_full(work)
    arr = np.asarray(full).astype(np.int16)
    white = arr.min(axis=(1, 2)) >= WHITE
    flat = (arr.max(axis=1) - arr.min(axis=1)).max(axis=1) <= FLAT
    H = len(white)

    # 영상 칸 위아래: 가까운(NEAR css 안) 단색 줄까지 넓히고, 없으면 칸 가장자리에서 바로 자름
    #   (사진 · 카드 글이 GIF에 들어가면 848폭 · 제한 색으로 떨어짐 — 칸 가장자리는 내용 경계라 이음매가 안 보임)
    NEAR = int(24 * d)

    def up(y):
        k = y
        while k > max(0, y - NEAR) and not flat[k - 1]:
            k -= 1
        return k if k > max(0, y - NEAR) or flat[k] else y

    def down(y):
        k = y
        while k < min(H, y + NEAR) and not flat[k]:
            k += 1
        return k if k < min(H, y + NEAR) else y

    units = []
    for v in L['videos']:
        top = up(int(v['img']['y'] * d))
        bot = down(int(np.ceil((v['img']['y'] + v['img']['h']) * d)))
        if v.get('steps'):  # 단계 카드까지 GIF에 넣음
            r = v['steps']['rect']
            bot = down(int(np.ceil((r['y'] + r['h']) * d)))
        units.append((top, bot, v))
    for an in L.get('anims', []):  # 움직임 GIF 자리(반짝임 · 비교 · 그래프) — 자리 가장자리에서 바로 자름
        r = an['rect']
        units.append((max(0, int(r['y'] * d)), min(H, int(np.ceil((r['y'] + r['h']) * d))), an))
    units.sort(key=lambda u: u[0])
    # 움직임 자리 사이 좁은 틈(비교 사진과 그래프 사이 2css 등)은 앞 GIF에 붙임 — 실 같은 JPG 조각이 생기지 않게
    for i in range(len(units) - 1):
        (t0, b0, u0), (t1, _, _) = units[i], units[i + 1]
        if u0.get('frames') and 0 < t1 - b0 < 12 * d:
            units[i] = (t0, t1, u0)
    for (t0, b0, u0), (t1, b1, u1) in zip(units, units[1:]):
        if t1 < b0:
            raise SystemExit(f"움직임 · 영상 자리가 겹침: {u0.get('id', u0.get('section'))} · {u1.get('id', u1.get('section'))}")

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
                # 흰 줄이 없으면 단색 줄 중 가장 긴 띠
                for y in range(lo, hi + 1):
                    if flat[y] and run_s is None:
                        run_s = y
                    if (not flat[y] or y == hi) and run_s is not None:
                        e = y if not flat[y] else y + 1
                        if best is None or e - run_s >= best[1] - best[0]:
                            best = (run_s, e)
                        run_s = None
                print(f'  ! 흰 줄 없음 {a / d:.0f}~{hi / d:.0f}css — ' + ('단색 줄에서 자름' if best else '강제로 자름'))
            cut = (best[0] + best[1]) // 2 if best else hi
            out.append((a, cut)); a = cut
        out.append((a, b))
        return out

    pieces, y = [], 0
    for top, bot, v in units:
        if top > y:
            pieces += [('jpg', a, b, None) for a, b in split(y, top)]
        kind = 'anim' if v.get('frames') else 'gif' if c['video_mode'].get(v['section'], 'gif') == 'gif' else 'still'
        pieces.append((kind, top, bot, v)); y = bot
    if y < H:
        pieces += [('jpg', a, b, None) for a, b in split(y, H)]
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

    def run_mid(y, down=False):
        # y가 흰 줄이면 그 흰 띠, 아니면 위(down이면 아래)로 가장 가까운 흰 띠의 가운데
        while 0 < y < H - 1 and not white[y]:
            y += 1 if down else -1
        s0, e0 = y, y
        while s0 > 0 and white[s0 - 1]:
            s0 -= 1
        while e0 < H and white[e0]:
            e0 += 1
        return (s0 + e0) // 2, (e0 - s0) / d

    def split_at(pieces, cut):
        k = next(i for i, p in enumerate(pieces) if p[1] <= cut < p[2])
        kind, a0, b0, _ = pieces[k]
        assert kind == 'jpg', f'나눌 자리({cut / d:.0f}css)가 영상 · 움직임 조각 안에 있음'
        return pieces[:k] + [p for p in [('jpg', a0, cut, None), ('jpg', cut, b0, None)] if p[2] - p[1] > 2 * d] + pieces[k + 1:]

    def insert_at(pieces, cut, imgs):
        pieces = split_at(pieces, cut)
        k = next((i for i, p in enumerate(pieces) if p[1] >= cut), len(pieces))
        return pieces[:k] + [('img', cut, cut, {'path': p_, 'alt': a_}) for p_, a_ in imgs] + pieces[k:]

    sec = {x['name']: x for x in L.get('sections', [])}

    # 바꿔 끼우기(세트 Harmony Ratio → 엘릭서 네이버판 조각): 섹션 위 흰 띠 ~ 기준 요소 아래 흰 띠 사이를 들어내고 그 자리에 이미지
    for rp in c.get('replace', []):
        s_ = sec[rp['section']]
        m_ = L['marks'][rp['until']] if rp.get('until') else sec[rp.get('to_section', rp['section'])]  # until 없으면 섹션(to_section이면 그 섹션) 끝까지
        c0, _ = run_mid(int(s_['y'] * d), down=rp.get('start_down', False))
        c1, _ = run_mid(int(np.ceil((m_['y'] + m_['h']) * d)), down=True)
        pieces = split_at(split_at(pieces, c0), c1)
        ealts = {}
        for img in rp['images']:
            aj = os.path.join(ROOT, os.path.dirname(img), 'alts.json')
            ealts.update({os.path.join(os.path.dirname(img), os.path.basename(x['file'])): x['alt'] for x in json.load(open(aj, encoding='utf-8'))})
        k = next(i for i, p in enumerate(pieces) if p[1] >= c0)
        pieces = [p for p in pieces if not (c0 <= p[1] and p[2] <= c1)]
        pieces[k:k] = [('img', c0, c0, {'path': os.path.join(ROOT, img), 'alt': ealts.get(img, ''), 'replace': rp['section']}) for img in rp['images']]
        print(f"바꿔 끼움 {rp['section']} {c0 / d:.0f}~{c1 / d:.0f}css → {len(rp['images'])}장")

    # 리뷰 자리: 기준 섹션(before_section) 위 · 아래 흰 띠 가운데에서 조각을 나누고 그 사이에 리뷰 이미지를 끼움
    #   below(기본, 선베일): 섹션 경계 구분선 바로 아래 흰 띠 — 구분선 위로 넣으면 디스클레이머 아래에 카드 테두리 · 구분선이 두 줄로 겹쳐 보였음(2026-12-08)
    #   above(세트): 섹션이 색 띠라 띠 바로 위 흰 여백 가운데
    if c.get('reviews'):
        rv = c['reviews']
        if rv['before_section'] not in sec:
            raise SystemExit(f"리뷰 기준 섹션을 못 찾음: {rv['before_section']}")
        ay = min(int(sec[rv['before_section']]['y'] * d), H - 1)
        if rv.get('cut') == 'above':
            cut, run = run_mid(ay - 1)
        else:
            y = ay
            while y < H and not white[y]:  # 섹션 경계선(흰 줄 아닌 줄)을 지나
                y += 1
            cut, run = run_mid(y)
        revs = make_reviews(c, full.width)
        pieces = insert_at(pieces, cut, revs)
        print(f'리뷰 {len(revs) - 1}개 + 제목 → {cut / d:.0f}css(흰 띠 {run:.0f}css 가운데)')

    # 나누기 · 끼우기로 생긴 짧은 흰 JPG 조각(120css 미만)은 앞(없으면 뒤) JPG 조각에 붙임
    out_ = []
    for p in pieces:
        if p[0] == 'jpg' and p[2] - p[1] < 120 * d and white[p[1]:p[2]].all() and out_ and out_[-1][0] == 'jpg' and out_[-1][2] == p[1]:
            out_[-1] = ('jpg', out_[-1][1], p[2], None)
            continue
        out_.append(p)
    pieces = out_

    os.makedirs(c['out'], exist_ok=True)
    for f in os.listdir(c['out']):
        os.remove(os.path.join(c['out'], f))
    items = sorted([(t['y'] * d, t['t']) for t in L['texts']] + [(a['y'] * d, a['t']) for a in L['alts']], key=lambda x: x[0])
    tmp = tempfile.mkdtemp(prefix='naver-hybrid-gif-')
    result = []
    for n, (kind, a, b, v) in enumerate(pieces, 1):
        ext = 'gif' if kind in ('gif', 'anim') or (kind == 'img' and v['path'].endswith('.gif')) else 'jpg'
        name = f'{n:02d}.{ext}'
        path = os.path.join(c['out'], name)
        note = ''
        if kind == 'img':
            im = Image.open(v['path'])
            h_full = round(im.height * full.width / im.width)  # 캡처 폭(1720) 기준 높이
            if ext == 'gif':  # 끼우는 GIF(엘릭서 17 병 일러스트 등)는 움직임 그대로 복사 — 폭 848이라 네이버에서 다른 GIF와 같게 늘어남
                shutil.copyfile(v['path'], path)
            else:
                im = im.convert('RGB')
                if im.width != full.width:
                    im = im.resize((full.width, h_full), Image.LANCZOS)
                im.save(path, quality=92, subsampling=0, optimize=True)
            size = os.path.getsize(path)
            result.append({'file': f'design/{name}', 'y': a / d, 'h': h_full / d, 'bytes': size, 'alt': v['alt'],
                           **({'replace': v['replace']} if v.get('replace') else {'review': True})})
            print(f"{name}  {'바꿔 끼움 ' + v['replace'] if v.get('replace') else '리뷰':14s} 높이 {h_full / d:5.0f}  {size / 1e6:5.2f}MB")
            continue
        crop = full.crop((0, a, full.width, b))
        if kind == 'jpg':
            crop.save(path, quality=95, subsampling=0, optimize=True)
        elif kind == 'anim':
            size, fps, colors = make_anim_gif(work, v, crop, a, d, full.width, path, tmp, n)
            note = f" · {v['kind']} {v['frames']['n']}프레임 {fps}fps {colors}색"
        else:
            src = fetch_video(c, v)
            if kind == 'gif':
                G = GIF_W / full.width
                bg = crop.resize((GIF_W, round((b - a) * G)), Image.LANCZOS)
            else:
                G, bg = 1, crop
            dg = d * G
            gx, gy = round(v['img']['x'] * dg), round(v['img']['y'] * dg) - round(a * G)
            gw, gh = round(v['img']['w'] * dg), round(v['img']['h'] * dg)
            gx, gy, gw, gh = snap_edges(bg, gx, gy, gw, gh)
            vf = cover_filter(v, gw, gh)
            r = round(v['radius'] * dg)
            # 영상 위에 얹는 층 = 둥근 모서리 덮개 + 영상 위 글(capture.mjs fg-NN.png)
            # 모서리: capture.mjs 판정과 배경 판정 중 하나라도 둥글면 둥글게(배경이 바깥과 같은 색인 칸은 배경으로 못 가려서 capture 쪽을 씀)
            corners = [a_ or b_ for a_, b_ in zip(v.get('corners', (True,) * 4), detect_corners(bg, gx, gy, gw, gh, r))] if r else None
            over = corner_cover(bg, gx, gy, gw, gh, r, corners) if r else Image.new('RGBA', (gw, gh), (0, 0, 0, 0))
            fgp = os.path.join(work, v.get('fg', '-'))
            if os.path.exists(fgp):
                fg = Image.open(fgp).convert('RGBA').resize((gw, gh), Image.LANCZOS)
                if fg.getchannel('A').getextrema()[1] > 0:
                    over = Image.alpha_composite(over, fg)
                    note = ' · 영상 위 글'
            has_over = over.getchannel('A').getextrema()[1] > 0
            if kind == 'gif':
                bgp = os.path.join(tmp, f'{n}.png'); bg.save(bgp)
                cp = None
                if has_over:
                    cp = os.path.join(tmp, f'{n}-over.png'); over.save(cp)
                layers = []
                if v.get('steps'):
                    r, shots = v['steps']['rect'], v['steps']['shots']
                    # 바깥으로 1px씩 넓혀 덮음(반올림 틈으로 밑 장면의 활성 카드 색이 비치던 것)
                    x0, y0 = int(r['x'] * dg) - 1, int(r['y'] * dg) - 1
                    x1, y1 = int(np.ceil((r['x'] + r['w']) * dg)) + 1, int(np.ceil((r['y'] + r['h']) * dg)) + 1
                    sx, sy, sw, sh = x0, y0 - round(a * G), x1 - x0, y1 - y0
                    for i, sh_ in enumerate(shots):
                        lp = os.path.join(tmp, f'{n}-step{i}.png')
                        Image.open(os.path.join(work, sh_['file'])).convert('RGB').resize((sw, sh), Image.LANCZOS).save(lp)
                        t0 = 0 if i == 0 else sh_['t']
                        t1 = shots[i + 1]['t'] if i + 1 < len(shots) else 9999
                        layers.append((lp, sx, sy, t0, t1))
                    note += f' · 단계 카드 {len(shots)}장면'
                fps, colors, size = make_gif(bgp, src, vf, gx, gy, cp, path, tmp, layers)
                note += f' · {fps}fps {colors}색'
            else:
                fr = os.path.join(tmp, f'{n}-frame.png')
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(STILL_AT), '-i', src, '-frames:v', '1', '-vf', vf, fr], check=True)
                frame = Image.open(fr).convert('RGBA')
                frame = Image.alpha_composite(frame, over)
                bg.paste(frame.convert('RGB'), (gx, gy))
                bg.save(path, quality=95, subsampling=0, optimize=True)
        alt = ' '.join(t for y0, t in items if a <= y0 < b)
        size = os.path.getsize(path)
        result.append({'file': f'design/{name}', 'y': a / d, 'h': (b - a) / d, 'bytes': size, 'alt': alt,
                       **({'anim': v['id']} if kind == 'anim' else {'video': v['section']} if v else {})})
        print(f'{name}  {a / d:7.0f}~{b / d:7.0f}css  높이 {(b - a) / d:5.0f}  {size / 1e6:5.2f}MB  글 {len(alt)}자{note}')
    json.dump(result, open(os.path.join(c['out'], 'alts.json'), 'w'), ensure_ascii=False, indent=1)
    print(f'{len(result)}장 → {os.path.relpath(c["out"], ROOT)} · 합계 {sum(r["bytes"] for r in result) / 1e6:.1f}MB')
    write_html(c, result)


def write_html(c, result):
    img = '<p style="margin:0;line-height:0;text-align:center;"><img src="images/{}" alt="{}" style="display:block;width:100%;height:auto;margin:0 auto;"></p>'  # 조각 사이 문단 여백 0 — 띠 안 이음매 안 보이게(2026-12-08 사용자)
    body = [img.format(r['file'], html.escape(r['alt'])) for r in result]
    text_path = os.path.join(c['base'], f"{os.path.basename(os.path.dirname(c['base']))}-design-text.html")
    text = open(text_path, encoding='utf-8').read() if os.path.exists(text_path) else ''
    head = f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>{c['title']} — 네이버 스마트에디터 ONE 붙여넣기(하이브리드)</title>
</head>
<body style="margin:0;background:#ffffff;">
<!-- 네이버 하이브리드(엘릭서와 같은 형식). 만들기: tools/naver-hybrid/capture.mjs → design.py — 이 파일은 손으로 고치지 않는다.
     위: 자사몰 라이브 상세를 모바일 배치(폭 480)로 찍은 조각 이미지(JPG 1720 · GIF 848) — 조각마다 그 높이의 문구 전부를 alt로
     아래: {os.path.basename(text_path)}(검색 · AI용 수치 요약 + FAQ) — 고칠 때는 그 파일을 고친 뒤 design.py --html
     이미지 주소: tools/naver-hybrid/apply.py 가 image-urls.tsv 로 바꾼다. -->
<div style="padding:0 0 24px;font-family:'Pretendard','Apple SD Gothic Neo',sans-serif;color:#0077BF;">

'''
    out = head + '\n'.join(body) + '\n' + '<p><br></p>\n' * c.get('text_gap', 3) + '\n' + text + '\n</div>\n</body>\n</html>\n'
    path = os.path.join(c['base'], f"{os.path.basename(os.path.dirname(c['base']))}-design.html")
    open(path, 'w', encoding='utf-8').write(out)
    print('만듦:', os.path.relpath(path, ROOT))


if __name__ == '__main__':
    main()
