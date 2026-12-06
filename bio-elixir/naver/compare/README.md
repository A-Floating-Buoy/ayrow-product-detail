# 네이버 상세 3가지 방식 비교

세 파일 모두 이미지 · 영상 주소가 들어간 최종본이다. 손으로 고치지 않고, 원본을 고친 뒤 다시 만든다.

| 번호 | 파일 | 방식 | 원본 | 넣는 곳 |
| --- | --- | --- | --- | --- |
| 1 | `1-responsive.html` | 반응형 HTML | `../bio-elixir-naver.html` | 상품 수정 → 상세설명 「HTML 작성」에 코드 그대로 |
| 2 | `2-se-one.html` | 스마트에디터 ONE 기본 서식 | `../se-one-full.html` | 스마트에디터 ONE에 서식 붙여넣기 |
| 3 | `3-hybrid.html` | 하이브리드(이미지 + 아래 텍스트 블록) | `../se-one-design.html` | 스마트에디터 ONE에 서식 붙여넣기 |

## 클립보드에 올리기

```
python3 tools/naver-elixir/compare.py 1   # 1번: 코드 텍스트 → 「HTML 작성」에서 기존 코드 지우고 Cmd+V
python3 tools/naver-elixir/compare.py 2   # 2번: 서식 HTML → 에디터에서 Cmd+A 두 번으로 비운 뒤 Cmd+V
python3 tools/naver-elixir/compare.py 3   # 3번: 서식 HTML → 같은 방법
```

번호 없이 실행하면 세 파일만 다시 만든다(원본이나 `image-urls*.tsv`를 고친 뒤).

## 버전별로 따로 할 일

- 1 반응형: Hero는 코드 안 `<video>`(Vimeo 주소)라 따로 할 일 없음. 모바일은 네이버가 축소 미리보기를 먼저 보여 줘 「원본보기」를 눌러야 제대로 보인다 — 비교할 때 이 상태 그대로 본다.
- 2 SE ONE 기본 서식: 맨 위 Hero 자리(01-hero.jpg)를 지우고 에디터 「동영상」으로 `../video/01-hero-loop.mp4`를 올린다.
- 3 하이브리드: 맨 위에 Hero가 두 장 — 정지판(00-hero-still.jpg, 108KB) 위 · GIF(00-hero.gif, 19MB) 아래. 비교할 때 쓸 것 하나만 남기고 지운다.

## 비교할 때 볼 것

- 모바일 첫 화면이 바로 선명하게 보이는지
- PC에서 글자 크기 · 여백 · 카드 모양
- Hero · 그래프 GIF 움직임과 첫 화면 로딩 속도
- 수정이 필요할 때 드는 일(1 코드 · 2 에디터 · 3 다시 찍고 바뀐 이미지 올리기)
