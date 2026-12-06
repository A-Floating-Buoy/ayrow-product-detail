#!/usr/bin/env python3
"""스마트에디터에 올린 이미지 주소 확인 — 주소마다 내려받아 로컬 이미지와 픽셀로 짝을 맞춘다.

업로드 순서가 섞여도 픽셀로 짝을 찾으므로 주소 순서는 상관없다.
주소 끝 ?type=w860 같은 꼬리는 떼고 받는다(붙이면 네이버가 줄여서 준다).

실행:
  python3 tools/naver-elixir/verify-urls.py <로컬 이미지 폴더> [주소 파일]
  · 주소 파일을 안 주면 붙여 넣기로 받는다(주소를 붙여 넣고 Ctrl+D)
  · 예) pbpaste | python3 tools/naver-elixir/verify-urls.py bio-elixir/naver/images/se-one
결과: 파일마다 크기 · 픽셀 차이 · GIF 프레임 수를 표로 보이고, 끝에 「파일 이름<TAB>주소」 줄을 출력한다.
판정: 크기 같음 · 픽셀 차이 2 이하 · 프레임 수 같음 → OK
"""
import io
import os
import re
import sys
import urllib.request

from PIL import Image, ImageChops, ImageStat

EXT = ('.png', '.jpg', '.jpeg', '.gif')


def thumb(im):
    """첫 프레임을 흰 바탕에 얹어 64px로 줄인 RGB — 투명 PNG도 같은 기준으로 비교"""
    im.seek(0)
    rgba = im.convert('RGBA')
    bg = Image.new('RGBA', rgba.size, (255, 255, 255, 255))
    return Image.alpha_composite(bg, rgba).convert('RGB').resize((64, 64), Image.LANCZOS)


def diff(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3


def frames(im):
    return getattr(im, 'n_frames', 1)


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    folder = sys.argv[1]
    text = open(sys.argv[2], encoding='utf-8').read() if len(sys.argv) > 2 else sys.stdin.read()
    urls = [u.split('?')[0] for u in re.findall(r'https://[^\s"\'<>]+', text)]
    urls = list(dict.fromkeys(urls))  # 중복 제거 · 순서 유지
    if not urls:
        sys.exit('주소를 찾지 못했습니다.')

    locals_ = {}
    for f in sorted(os.listdir(folder)):
        if f.lower().endswith(EXT):
            im = Image.open(os.path.join(folder, f))
            locals_[f] = {'size': im.size, 'frames': frames(im), 'thumb': thumb(im)}

    print(f'로컬 {len(locals_)}장 · 주소 {len(urls)}개\n')
    matched, bad = {}, 0
    for url in urls:
        try:
            im = Image.open(io.BytesIO(fetch(url)))
        except Exception as e:  # noqa: BLE001 — 받기 실패도 결과 표에 남긴다
            print(f'  X  받기 실패  {url}  ({e})')
            bad += 1
            continue
        t = thumb(im)
        name, d = min(((n, diff(t, v['thumb'])) for n, v in locals_.items()), key=lambda x: x[1])
        loc = locals_[name]
        ok = im.size == loc['size'] and d <= 2 and frames(im) == loc['frames']
        bad += not ok
        fr = f" · 프레임 {frames(im)}/{loc['frames']}" if loc['frames'] > 1 else ''
        size = f'{im.size[0]}×{im.size[1]}' + ('' if im.size == loc['size'] else f" (로컬 {loc['size'][0]}×{loc['size'][1]})")
        print(f"  {'OK' if ok else 'X '} {name:<40} {size} · 차이 {d:.2f}{fr}")
        if name in matched:
            print(f'     ↳ 같은 파일에 주소가 두 개 짝지어짐 — 앞 주소: {matched[name]}')
            bad += 1
        matched[name] = url

    missing = [n for n in locals_ if n not in matched]
    for n in missing:
        print(f'  -  {n:<40} 주소 없음')
    print(f"\n결과: {'통과' if not bad and not missing else f'확인 필요 {bad + len(missing)}건'}\n")
    for n in locals_:
        if n in matched:
            print(f'{n}\t{matched[n]}')


if __name__ == '__main__':
    main()
