# 네이버 하이브리드 상세 — 선베일 · 세트 (2026-12-07)

엘릭서 하이브리드(`bio-elixir/naver/`)와 같은 형식을 자사몰 라이브 페이지에서 바로 뽑는다.
모바일 화면(폭 480) → 흰 줄에서 자른 JPG 조각(1720px) + 영상은 GIF(848px) → 그 높이의 글은 alt에 → 아래 텍스트 블록(수치 요약 + FAQ).

| 제품 | 라이브 | 결과 폴더 |
|---|---|---|
| sun-veil | product_no=12 | `sun-veil/naver/` |
| set | product_no=19 | `set/naver/` |

## 순서

1. 캡처: `node tools/naver-hybrid/capture.mjs <제품>` → 마지막 줄이 작업 폴더
   - 리워드 배너 · FAQ · 앵커 링크 · 「더 알아보기」 · 마우스 안내 뺌, 스와이퍼 · 탭 · 순환 줄은 세로로 펼침, 배너 아래 노란 문구 띠 잘라냄
2. 조각: `python3 tools/naver-hybrid/design.py <제품> <작업 폴더>`
   - 영상마다 GIF(19.5MB 넘으면 fps · 색 수를 줄임). 정지 사진으로 바꾸려면 design.py `PRODUCTS[<제품>]['video_mode']`에서 그 구역을 `'still'`로
   - 텍스트 블록만 고쳤으면 `--html`
3. 업로드: 스마트에디터에 `images/design/` 순서대로 올림 → 콘솔로 주소 뽑기(엘릭서 WORKLOG 스니펫)
   → `pbpaste | python3 tools/naver-elixir/verify-urls.py <제품>/naver/images/design` 「통과」 확인
   → 끝 줄들을 `<제품>/naver/image-urls.tsv`에 옮김(이름 앞에 `design/`)
4. 붙여넣기: `python3 tools/naver-hybrid/apply.py <제품> --clip` → 에디터에서 Cmd+A 두 번으로 비운 뒤 Cmd+V

## FAQ 텍스트

`python3 tools/naver-hybrid/faq-text.py <제품>/cafe24-admin/<제품>-pdc.html [구역[=탭 이름] ...]`
- 선베일: `full-faq`
- 세트: `set-faq-kit=레디 키트 faq=바이오 엘릭서 full-faq=선베일`

출력을 `<제품>-design-text.html` 끝 FAQ 자리에 바꿔 넣는다. 문구는 원본 그대로(`<strong>`만 남김).
