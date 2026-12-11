# 자사몰 ↔ 네이버 비교 (2026-12-11)

자사몰 라이브(모바일 폭 480)와 네이버 결과(`<제품>-design.html` = 이미지 조각 + 텍스트 블록)를 같은 폭으로 찍어 나란히 본다.

```
node tools/naver-compare/build.mjs              # 6개 소스 모두 찍기(약 3분)
node tools/naver-compare/build.mjs naver-set    # 고친 소스만 다시
node tools/naver-compare/build.mjs --viewer     # 보기 페이지만 다시(viewer.html 고쳤을 때)
open tools/naver-compare/out/index.html
```

소스: `live-elixir · live-sun-veil · live-set`(ayrow.co 16 · 12 · 19) · `naver-elixir · naver-sun-veil · naver-set`(로컬 design.html)

## 보는 법

- 위쪽 단추: 엘릭서 · 선베일 · 레디 키트(자사몰 ↔ 네이버), 키트 ↔ 엘릭서 · 선베일(같은 섹션이 두 번 만들어진 곳 대조)
- **제목 맞춤**: 자사몰 제목(글자 17px 이상)을 양쪽에서 찾아 짝지음. 파란 선 = 양쪽에 있음, 빨간 선 = 한쪽에만. 누르면 두 화면이 그 자리로
- **함께 스크롤**: 짝지은 제목 사이를 비례로 맞춰 두 화면이 같이 움직임(화면 가운데 줄 기준)
- **문구 차이**: 한쪽 화면 글이 다른 쪽(네이버는 이미지 alt 포함)에 없으면 목록에. 띄어쓰기 · 줄바꿈 · 기호는 무시
- 네이버 이미지 속 글 위치는 alt를 이미지 높이에 비례해 펼친 추정값 — 조각 안에서 수백 px 어긋날 수 있음

## 한계

- 자사몰은 찍을 때 그대로(탭 · 아코디언 닫힘, 넘김 첫 장만) — 그 안의 글은 「네이버에만」으로 나온다(예: 엘릭서 24시간 · 4주 탭)
- 자사몰 프로모션 배너(DECEMBER REWARD 등) · 리뷰는 네이버에 없는 것이 정상
- 픽셀 대조는 하지 않음(배치가 달라서) — 같은 자리 눈으로 보기용
