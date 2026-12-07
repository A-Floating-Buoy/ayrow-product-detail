# BIO Elixir 네이버 스마트스토어 상세

자사몰 상세(`../cafe24-admin/bio-elixir-pdc.html`, ver 20261201000002)를 스마트스토어 **상세 설명 > HTML 작성**용으로 옮긴 것.
문구는 고객사 확정본 그대로이고, 스타일은 inline style만 쓴다.

## 파일

| 파일 | 용도 |
|---|---|
| `bio-elixir-naver.html` | 원본. 이미지는 `images/` 상대 경로(브라우저로 열면 미리보기) |
| `image-urls.tsv` | 업로드한 이미지 주소를 적는 표(파일 이름 ↹ 주소) |
| `bio-elixir-naver.upload.html` | 붙여 넣을 파일 — `apply-urls.py`가 만든다(주소 교체 · 주석 제거) |
| `probe.html` | 0단계 허용 범위 확인용 |
| `se-one-full.html` | **스마트에디터 ONE 붙여넣기용 전체 상세**(하이브리드 — 글은 텍스트, 배치가 내용인 부분만 이미지) |
| `se-one-probe.html` | SE ONE 허용 범위 시험(S01~S16) |
| `image-urls-se-one.tsv` | `images/se-one/` 이미지 주소 |
| `images/se-one/` | SE ONE용 이미지 — 연하늘 바탕 그래프 GIF · 여백 로고 · 여백 GIF(03 · 15) · Ritual 2×2 · 아이콘 줄 · STECHA · 하이브리드용 `orbs/`(그림자 지운 Harmony 구슬) · `how-to-steps.gif`(How to Use 단계 GIF) |
| `images/` | 업로드할 이미지 33장(업로드 순서 = 파일 이름 순서) |
| `video/01-hero-loop.mp4` | Hero 영상(1240×1520 · 8.8초 반복 · 2.5MB) — 회사 CDN에 올린다 |

도구는 `tools/naver-elixir/`에 있다.
- `capture.mjs`: 라이브 상세에서 이미지 · GIF 다시 만들기
- `check.py`: 문구 대조 · 금지 요소 · 이미지 검사
- `apply-urls.py`: 주소 넣기
- `preview.mjs`: PC · 모바일 미리보기 캡처
- `verify-urls.py`: 올린 이미지 주소를 내려받아 로컬과 픽셀 대조
- `se-apply.py`: SE ONE 파일에 주소 넣기 · `--clip`이면 서식 HTML로 클립보드에

## 등록 순서

1. **0단계 확인**: 테스트 상품(비공개)의 HTML 작성에 `probe.html` 내용을 붙여 넣는다. PC와 모바일 앱에서 T00~T10을 확인해 아래 표에 적는다.
2. **영상 업로드**: `video/01-hero-loop.mp4`를 회사 CDN(`smvt.b-cdn.net` 등)에 올리고, 주소를 `image-urls.tsv`의 `video/01-hero-loop.mp4` 줄에 적는다. 스마트에디터는 영상 주소를 주지 않는다.
3. **이미지 업로드**: 스마트에디터로 `images/` 33장을 이름 순서대로 올린다. 각 이미지 주소(`https://shop-phinf.pstatic.net/…`)를 `image-urls.tsv`의 같은 줄 탭 뒤에 적는다.
4. **검사**: `python3 tools/naver-elixir/check.py` — 「결과: 통과」를 확인한다.
5. **주소 넣기**: `python3 tools/naver-elixir/apply-urls.py` → `bio-elixir-naver.upload.html`이 만들어진다.
6. **붙여 넣기**: `bio-elixir-naver.upload.html` 내용 전체를 상품의 HTML 작성에 붙여 넣는다. PC와 모바일 앱에서 확인한다(GIF가 움직이는지, 반복되는지).

## 0단계 결과

| 항목 | 내용 | PC | 모바일 앱 | 안 될 때 |
|---|---|---|---|---|
| T00 | inline style | | | 전부 다시 설계 |
| T01 | 글자 크기 · 굵기 · 자간 · 행간 | | | — |
| T02 | 둥근 모서리 · 배경 · 안쪽 여백 | | | 각진 상자로 둔다(내용 영향 없음) |
| T03 | 테두리 선 | | | 선 없이 간격만 |
| T04 | 표 배치(아이콘 + 글) | | | 성분 목록 · 아이콘 줄을 아이콘 위 · 글 아래로 |
| T05 | 외부 이미지 · 너비 100% · 둥근 모서리 | | | — |
| T06 | strong · em · sup · ™ · br | | | — |
| T07 | 크림색 밑줄(border-bottom) | | | 굵게로 대신 |
| T08 | 알약 태그(inline-block) | | | 「·」로 이은 한 줄 |
| T09 | 남색 띠 · 가운데 정렬 | | | — |
| T10 | 폰트(없으면 기본 고딕) | | | — |
| T11 | GIF 움직임 · 반복 | | | 첫 프레임(완성 상태)으로 보임 — 내용은 다 보인다 |
| T12 | 동영상(video 태그) 자동 재생 · 반복 · 화면 안 재생 | O(2026-12-02) | | Hero는 정지 이미지(01-hero.jpg) |
| T13 | 반응형 2컬럼(flex-wrap) | | | 임상 그래프 카드가 PC에서도 1컬럼(지금과 같음) |

## SE ONE 결과 (`se-one-probe.html`, 2026-12-03 PC · 모바일 웹 캡처)

| 항목 | 내용 | PC | 모바일 | 메모 |
|---|---|---|---|---|
| S01 | 글자 크기 19 · 20 · 28 · 40 | O | O | 비단계값도 화면상 유지. 에디터 크기 칸 값은 미확인 |
| S02 | 글자색(연파랑 · 남색 · 크림) | O | O | |
| S03 | 글자 배경색(형광펜) | O | O | 크림 밑줄 강조를 형광펜으로 대신할 수 있음 |
| S04 | 밑줄 · 기울임 · 위첨자 · ™ · Ŧ | O | O | 취소선만 빠짐(쓸 곳 없음) |
| S05 | 행간 | O | X | PC만 차이 남. 모바일은 두 문단 행간 같음 → 행간에 기대지 않는다 |
| S06 | 자간 | X | X | 두 줄 같음 — 자간은 빠짐 |
| S07 | nowrap 어절 묶음 | — | — | 모바일에서 일반 문단도 어절 단위로 넘어감(두 문단 같은 자리에서 줄바꿈) → 이번엔 재현 안 됨. 3차의 「인체적용시/험」 끊김 조건은 미확인 |
| S08 | 표 칸 배경색(카드) | O | O | PC 폭 약 80% · 모바일 전체 폭 · 각진 모서리. GIF 흰 바탕이 안쪽 흰 상자로 보임 |
| S09 | 남색 띠 + 흰 글자 | O | O | 폭 S08과 같음 |
| S10 | 이미지 두 장 한 줄 | X | X | 각각 전체 폭으로 위아래 |
| S11 | 이미지 크기(width 속성 · style) | X | X | 둘 다 무시, 전체 폭에 가깝게 커짐 |
| S12 | 아이콘 + 글(표 2칸) | O | O | 모바일도 아이콘 왼쪽 · 글 어절 단위 줄바꿈 |
| S13 | 구분선 3종 | △ | △ | 셋 다 같은 기본 회색 선 · 전체 폭 · 위아래 여백 큼(스타일 빠짐) |
| S14 | 인용구 | △ | △ | 따옴표형 인용구 컴포넌트로 바뀜(명조 기울임 · 검정, 파란색 빠짐) |
| S15 | 점 · 번호 목록 | O | O | |
| S16 | 마지막 줄 가운데 | O | O | 3차 때 문제는 재현 안 됨 |

## SE ONE 등록 순서

1. `images/se-one/` 새 이미지를 스마트에디터에 올린다.
2. 에디터 화면 콘솔에서 주소를 복사한다(WORKLOG 「주소 뽑기」) → `pbpaste | python3 tools/naver-elixir/verify-urls.py bio-elixir/naver/images/se-one` → 「통과」면 끝 줄들을 `image-urls-se-one.tsv`에 옮긴다.
3. `python3 tools/naver-elixir/se-apply.py --clip` → 에디터에서 Cmd+A 두 번으로 비운 뒤 Cmd+V.
4. 맨 위 Hero 사진을 지우고 에디터 「동영상」 버튼으로 `video/01-hero-loop.mp4`를 올린다.
5. PC · 모바일 캡처로 확인.

## 자사몰과 다른 점

- **뺀 것**
  - 12월 리워드 배너: 자사몰 크리마 이벤트
  - 「피부 변화 확인하기 ↓」 앵커
  - Reverse AG Code™ 「더 알아보기」 외부 링크: 외부몰 유도 금지. FAQ의 「Reverse AG Code™ 페이지」 문구는 링크 없이 남겼다
  - 「공에 마우스를 올리거나…」 안내
  - 구조화 데이터(JSON-LD)
- **펼친 것**
  - 임상 탭: NOW · 24H · 4 WEEKS를 위에서 아래로 차례로
  - VIEW THE STUDY 표 3개
  - Harmony 구슬 팝업 7개: 묶음 제목 CORE ENGINE · SUPPORTING ACTIVES 아래 목록
  - FAQ 답변 9개
- **이미지로 바꾼 것**
  - 글까지 이미지 · 영상 안에 넣은 것: Hero(영상 — 리드 문구 · BIO ELIXIR™ 금박 움직임까지, 병은 1.25배), CONCENTRATE 타이틀(GIF), LTVE 4단계 번호 · 이름
  - 그래프: 그래프 6개와 B/A 2개를 GIF로. 수치 · 제목 · 유의성 주석은 HTML 글
  - 각 이미지의 alt에 안의 글을 적었다
- **모양**
  - 24H 보습 그래프는 막대 3개다. 자사몰은 꺾은선이다. 시점 간격이 달라 막대가 데이터에 맞아서 바꿨다(2026-12-02 결정)
  - 피뿌리풀 초원은 자사몰처럼 사진 위에 글을 얹었다. position 대신 grid 한 칸(`grid-area:1/1`)에 글과 사진을 겹친다. 모바일처럼 글이 사진보다 길면 칸이 늘고 사진은 `object-fit:cover`로 채운다. grid가 막히면 남색 바탕 글 → 사진 순서로 보인다
  - Vegan 카드는 자사몰처럼 PC에서 제목 왼쪽 · 로고 오른쪽, 모바일에서 로고가 위로 간다(`flex-wrap:wrap-reverse`). 모바일도 왼쪽 정렬이다(자사몰은 가운데 — 미디어 쿼리 없이는 바꿀 수 없음)
  - 사용방법은 PC에서 사진 왼쪽 · 단계 오른쪽, 모바일에서 위아래(flex-wrap)
  - 긴 가운데 설명글(A New Way to · Harmony Ratio · Vegan 본문)은 `max-width` + `text-wrap:balance`로 줄 길이를 고르게 했다
- **GIF 첫 프레임은 완성 상태**: 첫 프레임만 보이는 환경에서도 그래프 · 문구가 다 보인다.
- **2컬럼 배치**: 24H 개선율 두 개 · 74% / 4% 카드 · FORMULA SUPPORT는 표(table)로 늘 2컬럼이다. Whereable Beauty™ 4장면 카드는 임상 그래프처럼 flex-wrap으로 PC 2컬럼 · 모바일 1컬럼이다. 표마다 글자색 · 글꼴을 직접 준다(문서 모드에 따라 표는 물려받지 않음).
- **임상 그래프 · B/A**: 카드 폭을 꽉 채우고, 위 수치와 32px 띄웠다.
- **임상 그래프 반응형**: 붓기 · 붉은기 B/A 2장과 4주 그래프 4장은 `display:flex; flex-wrap:wrap`, 카드 `flex:1 1 300px`로 넓은 화면(약 616px 이상)에서 2컬럼, 좁으면 1컬럼이 된다. 미디어 쿼리 없이 된다. flex가 막혀도 1컬럼으로 보인다. 온도 · 24H 보습 카드는 안에서 글(`flex:1 1 260px`) · 그래프(`flex:1.4 1 300px`)를 같은 방식으로 나눠 PC에서 글 왼쪽 · 그래프 오른쪽, 모바일에서 위아래가 된다.

## 이미지

| 파일 | 크기 | 비고 |
|---|---|---|
| 01-hero.jpg | 1240×1520 | Hero 영상 첫 프레임 — 포스터 · 영상이 안 될 때 대체 사진 |
| 02-concentrate-photo.jpg | 902×1128 | 라이브 제품 사진 |
| 03-concentrate-title.gif | 796×298 | A NEW WAY TO MIST → CONCENTRATE · 첫 프레임 CONCENTRATE |
| 04-clinical-now-temperature.gif | 1168×1092 | 기울기 그래프 · 1.7배 느리게 |
| 05-clinical-now-swelling-thermal.gif | 840×825 | B/A 왕복 6.5초 · 경계선 17~85% · 1.4MB |
| 06-clinical-now-redness.gif | 840×825 | B/A 왕복 6.5초 · 경계선 27~75%(표시용 상처 자국 안 보이게) · 1.6MB |
| 07-clinical-24h-hydration.gif | 1328×1132 | 막대 3개(0 기준) |
| 08~11-clinical-4w-*.gif | 1328×874 | SAI · 탄력 · 눈가 주름 · 피부결 |
| 12-safety-check.png | 112×112 | SVG → PNG |
| 13-kist-logo.png | 600×140 | SVG → PNG |
| 14-origin-field.jpg | 1720×971 | PC 사진 |
| 15-botanical-bottle-fill.gif | 384×1165 | 병 채우기 모션(전달본) · 1.4MB |
| 16~18-icon-*.png | 2배 | SVG → PNG |
| 19-ltve-steps.jpg | 1600×1600 | 2×2 · 글자 키움 |
| 20-harmony-ratio.jpg | 1304×1208 | 구슬 배치(+ 표시 뺌) |
| 20-1~20-7-harmony-orb-*.png | 192×192 | 목록 아이콘(투명) |
| 21-vegan-society-logo.png | 336×112 | SVG → PNG |
| 22~25-ritual-*.jpg | 1080×1349 | 2:3 → 4:5 가운데 자르기 |
| 26-how-to-use.jpg | 1024×1536 | 원본 |

자사몰 상세가 바뀌면 `check.py`가 빠진 문구를 알려 준다. 이미지는 `node tools/naver-elixir/capture.mjs [작업]`으로 다시 만든다.
