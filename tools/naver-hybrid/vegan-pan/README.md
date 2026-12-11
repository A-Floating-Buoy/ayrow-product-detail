# 비건 사진 패닝 GIF (선베일 29.gif · 세트 62.gif)

자사몰처럼 사진이 왼쪽으로 흐르다(2.5s, ease-in-out) E안 위치(-548px)에서 2.5s 멈추는 GIF. `design.py`를 다시 돌리면 JPG로 돌아가므로 그 뒤 다시 만든다.

```sh
TX=$(python3 -c "import math; print(' '.join(f'{300+248*(0.5-0.5*math.cos(math.pi*k/25)):.2f}' for k in range(26)))")
node tools/naver-hybrid/vegan-pan/render.mjs tools/naver-hybrid/vegan-pan/tmp 3.5833333333333335 $TX   # zsh는 ${=TX}
python3 tools/naver-hybrid/vegan-pan/build.py <조각 JPG(design.py가 만든 29.jpg · 62.jpg)> <사진 시작 y: 선베일 63 · 세트 64> <out.gif>
```

`build.py`는 자기 폴더의 `f*.png`를 읽으므로 render 출력 폴더와 같은 곳에 두거나 경로를 맞출 것.
