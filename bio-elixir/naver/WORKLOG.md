# 엘릭서 네이버 상세 — 작업 인계 로그

마지막 갱신: 2026-12-03 (저녁)

> 다음 세션은 **모든 답을 한국어로** 한다(사용자가 여러 번 지적).

## 1. 지금까지 결과물

| 파일 | 내용 |
|---|---|
| `bio-elixir-naver.html` | 원본(이미지 경로 `images/` 상대). 인라인 스타일만, flex-wrap 반응형(2컬럼↔1컬럼) |
| `bio-elixir-naver.upload.html` | `apply-urls.py`로 이미지·영상 주소 치환본. 스마트스토어 "HTML 작성"에 붙여 넣는 파일 |
| `image-urls.tsv` | 이미지 33장 + Hero 영상(Vimeo progressive 링크) 주소 전부 채움 |
| `se-one-test-now.html` | 스마트에디터 ONE 붙여넣기 시험 파일(NOW 임상 구간) |
| `se-one-probe.html` | SE ONE 허용 범위 시험(S01~S16) — 결과 대기 |
| `probe.html` | 0단계 지원 여부 테스트(T00~T13) |
| `video/01-hero-loop.mp4` | Hero 영상(텍스트 24px 아래, AY 0.45) |
| `tools/naver-elixir/capture.mjs` | 그래프 GIF · Hero 영상 생성 스크립트 |

문구는 **클라이언트 결정으로 변경 금지**. 줄바꿈 추가만 허용.

## 2. 발견한 문제 — "HTML 작성" 방식의 모바일 미리보기

- HTML 작성으로 등록한 상세는 모바일에서 약 670px로 렌더링한 **축소 이미지(미리보기)**를 먼저 보여 줌.
  - 글씨가 작고 흐림, 그래프가 1컬럼으로 떨어져 커짐, 영상·GIF 정지.
  - **원본보기**를 눌러야 제대로 보임. HTML로는 끌 수 없음.
- 통이미지로 바꾸는 안은 "텍스트를 최대한 살린다"는 목표와 맞지 않아 제외.
- **결정: 스마트에디터 ONE 혼합형** — 글은 텍스트, 그래프·사진은 이미지.

## 3. 스마트에디터 ONE 시험 결과 (`se-one-test-now.html`)

붙여넣기 방법:
- 파일을 그대로 복사하면 **소스 코드가 글자로 들어감** (1차 실패).
- 서식 HTML을 클립보드에 넣어 붙여 넣어야 함. 아래 명령을 쓴다.
  ```bash
  cd bio-elixir/naver && python3 - <<'EOF' > /tmp/se.hex
  import re
  s=open('se-one-test-now.html',encoding='utf-8').read()
  s=re.sub(r'<!--.*?-->','',s,flags=re.S)
  body=re.search(r'<body[^>]*>(.*)</body>',s,re.S).group(1).strip()
  print(('<meta charset="utf-8">'+body).encode('utf-8').hex())
  EOF
  osascript -e "set the clipboard to «data HTML$(cat /tmp/se.hex)»"
  ```
  - 대안: Finder에서 파일을 Chrome으로 끌어다 열고, 화면에서 Cmd+A → Cmd+C.
- 에디터에서는 **Cmd+A 두 번**으로 전체를 선택해 지운 뒤 붙여 넣어야 함. 안 그러면 중복·뒤섞임 발생(2차 때 3번 중복됨).

3차 결과(모바일 캡처 확인):
- 원본보기 없이 바로 표시됨.
- 텍스트, 파란색 · 회색, 글자 크기, 가운데 정렬이 유지됨.
- GIF가 움직임(붓기 슬라이더 위치가 캡처마다 다름).
- 2차 때 보였던 "전부 굵게"는 중복 붙여넣기 탓이었음. 에디터에서 B 버튼 꺼져 있음 확인.
- 표(`table`)는 모바일에서 첫 열이 한 글자씩 끊겨 **목록형(항목명 굵게 + 내용)으로 교체**함.

남은 문제:
- 한국어가 단어 중간에서 끊김("인체적용시/험", "피부/의"). 에디터가 keep-all을 무시함 → 긴 문장에 수동 `<br>`(문구 그대로).
- 마지막 줄 "인체적용시험 결과가…"가 왼쪽 정렬로 들어감 → 확인 필요.
- VIEW THE STUDY 항목 사이 간격이 없음 → 빈 줄 추가.
- PC에서 그래프가 거의 전체 폭임(`width` 속성 무시됨) → 에디터 이미지 크기 옵션으로 조정(옵션 종류는 아직 확인 안 함).

## 4. 다음 할 일

0. `se-one-probe.html` 결과 확인(2026-12-03 클립보드에 넣음). S08 · S09(표 칸 배경)가 되면 카드 · 띠를 표로 살리고, S10이 되면 Ritual 2장씩 배치.

전체 파일 계획(시험 결과에 따라 조정):

전체를 스마트에디터 ONE 붙여넣기 파일(`se-one-full.html` 예정)로 만들기.
- 형식은 시험 파일과 같음: `p` · `strong` · `span` · `img` · `hr`만, 가운데 정렬. 글자 크기는 11·13·15·16·19·24·28·30·34 중에서.
- 카드 배경, 2컬럼, 둥근 모서리는 사라짐 → 간격·구분선으로 구획.
- 표는 쓰지 않음(목록형). 74/4 · FORMULA SUPPORT · Ritual · 사용방법 카드도 텍스트 + 이미지 세로 나열.
- STECHA: 사진 위에 텍스트를 얹을 수 없음 → 텍스트 먼저, 사진 다음.
- Hero 영상: 붙여넣기로 안 들어감 → 에디터 "동영상" 버튼으로 `video/01-hero-loop.mp4` 업로드(사용자 작업). 붙여넣기 파일에는 영상 자리를 남기거나 포스터 이미지를 둠.
- 긴 문장은 모바일 기준으로 수동 줄바꿈.
- 완성 후 위 명령으로 클립보드에 넣어 주고, 사용자가 붙여 넣은 뒤 모바일·PC 캡처로 확인.

## 5. 참고

- 이미지 주소는 `image-urls.tsv` 또는 `bio-elixir-naver.upload.html`에서 가져옴(전부 shop-phinf.pstatic.net).
- 브랜드 색: Bleu #0077BF, 띠 #EBF2FE, Creme #F7F1A0, 남색 #0F1E39, 회색 #7C7C7C.
- 작업 기록: `docs/changelog/2026-12-03.md`, 미결 사항: `docs/changelog/open-items.md`.
- 아직 커밋 안 함.

## 6. 2026-12-03 저녁 — SE ONE 전체 파일

- 시험(`se-one-probe.html`) 결과는 README 「SE ONE 결과」. 카드 · 띠 = 한 칸 표 + 칸 배경색 / 이미지 크기 · 나란히 · 자간 · 모바일 행간 안 됨.
- 결정: 하이브리드. 이미지로 만든 것 = 그래프 GIF(연하늘 바탕) · Ritual 2×2 · 아이콘 3개 줄 · STECHA(사진 위 글) · 여백 이미지(03 타이틀 · 15 용기 · 12 · 13 · 21 로고). Harmony 구슬은 기존 20번 이미지에 이미 있어 목록은 텍스트만.
- `se-one-full.html` 완성. 주소 5장(03 · 15 · icons-row · stecha · ritual-2x2) 업로드 대기 → README 「SE ONE 등록 순서」.
- 주소 뽑기(에디터 화면 개발자 도구 콘솔):
  ```js
  (() => {
    const docs = [document, ...[...document.querySelectorAll('iframe')].map(f => { try { return f.contentDocument; } catch { return null; } }).filter(Boolean)];
    const urls = docs.flatMap(d => [...d.querySelectorAll('img')].map(i => i.currentSrc || i.src))
      .filter(s => s.includes('shop-phinf.pstatic.net'))
      .filter((s, i, a) => a.indexOf(s) === i);
    copy(urls.join('\n'));
    console.log(urls.length + '개 복사됨\n' + urls.join('\n'));
  })();
  ```
