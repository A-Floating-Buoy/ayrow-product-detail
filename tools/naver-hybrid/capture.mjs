// 네이버 하이브리드 1단계 — 자사몰 라이브 상세를 모바일 배치(폭 480)로 열어 찍는다(2026-12-07, 선베일 · 세트)
//   엘릭서(tools/naver-elixir/se-design-capture.mjs)와 같은 규칙: 폭 480 · 결과 1720px(DPR 1720/480) · 타일 1992css
//   엘릭서는 반응형 인라인 원본(bio-elixir-naver.html)을 찍었지만, 선베일 · 세트는 라이브 상세(스킨 CSS 그대로)를 바로 찍는다
//   찍기 전 손질: 리워드 배너 · FAQ(아래 텍스트 블록) 뺌 · 펼침(아코디언 · details) 모두 열기 · 넘김(At a Glance) 세로로 풀기 ·
//                 가로로 넘치는 비교표를 칸 안에 맞춤 · 움직임은 끝 상태로 · 영상은 숨기고 자리만 기록(2단계가 GIF로 겹침)
//   결과: /tmp 아래 작업 폴더에 tile-NN.png · layout.json(영상 자리 · 글 위치 · alt)
//   실행: node tools/naver-hybrid/capture.mjs <sun-veil|set> → 마지막 줄에 작업 폴더 경로
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(path.join(import.meta.dirname, '../pdc-compare/package.json'));
const puppeteer = require('puppeteer-core');

const PRODUCTS = {
  'sun-veil': { url: 'https://ayrow.co/product/detail.html?product_no=12' },
  set: { url: 'https://ayrow.co/product/detail.html?product_no=19' },
};
const product = process.argv[2];
if (!PRODUCTS[product]) throw new Error('제품: ' + Object.keys(PRODUCTS).join(' | '));
const W = 480;
const DPR = 1720 / 480;
const TILE = 1992;
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), `naver-hybrid-${product}-`));

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  protocolTimeout: 600000,
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage();
await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36');
await page.setViewport({ width: W, height: 900, deviceScaleFactor: DPR });
for (let k = 0; ; k++) {
  await page.goto(PRODUCTS[product].url, { waitUntil: 'networkidle2', timeout: 120000 });
  // 연결이 불안정하면 CSS 파일이 빠진 채 열림(2026-12-07 세트 — 스타일 없는 화면이 찍힘) → 다시 열기
  const missing = await page.evaluate(() => [...document.querySelectorAll('link[rel=stylesheet]')].filter((l) => !l.sheet).map((l) => l.href));
  if (!missing.length) break;
  console.log(`CSS ${missing.length}개 못 불러옴 — 다시 열기`, missing.slice(0, 3));
  if (k === 2) throw new Error('CSS를 불러오지 못함 — 연결 확인 후 다시');
}

// 2026-12-11 레디 키트 색소침착 임상 사진 선명도 개선(B안 · 1425×1203) — 자사몰 관리자 HTML에 붙이기 전에도 새 파일로 찍게 바꿔 끼움
//   라이브가 -1425.jpg로 바뀐 뒤에는 바꿀 것이 없어 그대로 지나감
await page.evaluate(async () => {
  const imgs = [...document.querySelectorAll('img[src*="kit-clinical-pigment-s20-2w-"][src$="-clean.jpg"]')];
  for (const i of imgs) i.src = i.src.replace(/-clean\.jpg$/, '-1425.jpg');
  await Promise.all(imgs.map((i) => i.decode().catch(() => {})));
});

// 지연 로딩 · 스크롤 등장 효과가 모두 끝나게 끝까지 내려 본다
await page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
  scrollTo(0, 0);
});
await new Promise((r) => setTimeout(r, 2500));
console.log('스크롤 끝 — 펼치기 · 측정');

// 2026-12-10 클라이언트 QA(docs/qa/2026-12-10-ayrow-naver-smart-store/brief.md) — 찍기 전 손질
//   8번(선베일 · 세트): 필름 vs 나노 섬유 표 마지막 줄 「피부가 숨 막히는 필름막」을 항목 이름 칸(「피부착용」 줄)에서 시작 — 빈 머리 칸을 빼고 두 칸 차지
//   4번(세트): 임상 요약(2주 · 4주) 「피부결을 / 종합적으로 평가한 …」로 줄바꿈
//     (2026-12-11 클라이언트: 흰 박스는 자사몰처럼 다시 둠 — 12-10에 없앴던 것을 되돌림, 엘릭서 네이버판도 흰 박스로)
//   9번(선베일): 「이런 순간」 아코디언 제목 옆 − 표시(펼친 상태 · 자사몰과 같은 가로선) — 위 공통 규칙은 +/− 둘 다 빼므로 가로선만 되살림
//     크기 12 → 11px 길이(사용자): 네이버는 모바일 배치라 제목 글자가 PC보다 작아 − 가 글자 대비 커 보였음 → 자사몰 PC 비율(길이 ÷ 글자 높이 0.80)에 맞춤
//     두께는 2px 그대로 — 1.8px처럼 소수 두께는 자리마다 픽셀 맞춤이 달라 4번째만 반 두께로 찍혔음(2026-12-10 「들쭉날쭉」)
await page.evaluate((product) => {
  const root = document.querySelector('[data-pdc]');
  root.querySelectorAll('.pdc-compare-table__quote-row').forEach((tr) => {
    const th = tr.querySelector('th'); const td = tr.querySelector('td');
    if (th && td) { th.remove(); td.colSpan = 2; }
  });
  const st = document.createElement('style');
  if (product === 'set') {
    // 「종합적으로」 앞에서 줄바꿈 — 스킨 스크립트가 한글을 span(ml-ko)으로 감쌀 수 있어 글 노드를 찾아 그 앞에 <br>
    root.querySelectorAll('.pdc-clinical__summary-note').forEach((p) => {
      const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const k = n.data.indexOf('종합적으로');
        if (k < 0) continue;
        const rest = n.splitText(k);
        if (n.data.endsWith(' ')) n.data = n.data.trimEnd();
        rest.parentNode.insertBefore(document.createElement('br'), rest);
        break;
      }
    });
  }
  if (product === 'sun-veil') {
    st.textContent = `
      [data-pdc] .pdc-why-intro__accordion-title.accordion-ui__title::before { display: block !important; transition: none !important; width: 11px !important; height: 2px !important; }`;
  }
  document.head.appendChild(st);
}, product);

const layout = await page.evaluate(async () => {
  const root = document.querySelector('[data-pdc]');
  // 상세 밖(헤더 · 갤러리 · 플로팅 · 리뷰)은 찍히지 않게 숨긴다
  const st = document.createElement('style');
  st.textContent = `
    #header, body > header, .site-header, .floating-stack, .product-actions, [class*="floating"], iframe, #ch-plugin, [id^="ch-plugin"],
    .crema-popup, .top-banner { visibility: hidden !important; }
    [data-pdc] *, [data-pdc] *::before, [data-pdc] *::after { transition: none !important; }
    [data-pdc] [data-scroll-reveal], [data-pdc] .is-revealed { opacity: 1 !important; transform: none !important; }
    /* 아코디언(이런 순간 · 그 밖) 펼침 */
    /* 아코디언 +/− 아이콘: 네이버는 펼친 채 정지 화면이라 뺌(2026-12-08 사용자) */
    [data-pdc] .accordion-ui__title::before, [data-pdc] .accordion-ui__title::after { display: none !important; }
    /* 「보호는 필요하지만, 드러나고 싶지 않을 때」 · 「피부가 예민해졌을 때는 더더욱」 칸 카드 글 전부 가운데(2026-12-09 사용자) — 라이브는 sm--left 왼쪽 */
    [data-pdc] .pdc-why-intro__card .accordion-ui__title, [data-pdc] .pdc-why-intro__card .accordion-ui__content, [data-pdc] .pdc-why-intro__card .accordion-ui__content p,
    [data-pdc] .pdc-why-intro__card li { text-align: center !important; justify-content: center !important; }
    /* How to Use 단계 카드(01 Ready · 02 Set · 03 Go): 배치는 라이브 그대로(단계 이름 | 설명 두 칸), 글자만 키움(2026-12-09 사용자 — 모바일에서 너무 작음)
       바이오 엘릭서 네이버판 본문 16px에 맞춤 · 단계 이름 20px(600) — 24px은 「01 · Ready」가 왼쪽 칸에 안 들어감 · 왼쪽 칸 100 → 118px
       한글은 .ml-ko 칸에 따로 작은 글자 크기가 있어 안쪽까지 지정(안 하면 라틴만 커짐) */
    [data-pdc] .pdc-usage__steps :is(article, button) { grid-template-columns: 118px 1fr !important; }
    [data-pdc] .pdc-usage__steps :is(article, button) > strong, [data-pdc] .pdc-usage__steps :is(article, button) > strong * { font-size: 20px !important; line-height: 1.3 !important; }
    [data-pdc] .pdc-usage__steps p, [data-pdc] .pdc-usage__steps p * { font-size: 16px !important; line-height: 1.6 !important; }
    /* At a Glance 01 얼굴 위 패치 윤곽선: 그리는 애니메이션 대신 다 그려진 상태(라이브 동작 줄이기와 같음) */
    [data-pdc] .pdc-at-glance__shape-mask-path { opacity: 1 !important; animation: none !important; stroke-dashoffset: 0 !important; }
    /* Reverse AG Code 포뮬러 카드: 배경을 영상 배경색(#0076BF, mp4에서 잰 값)에 맞춤 — 원래 #0082C8이라 영상 칸과 경계가 보였음(2026-12-08 사용자) */
    [data-pdc] .pdc-formula-code__hero { --pdc-formula-hero-bg: #0076BF !important; }
    /* 포뮬러 하단 비건 성분 사진(모바일 480×599 칸에서 좌우 왕복): 네이버는 정지 — 포도송이 · 유리병 / 유리볼 · 장미가 2×2로 차게
       높이 622px(원본의 0.4858배) · 왼쪽으로 593px: 포도송이는 왼쪽으로 흘러 나가고, 유리병 뚜껑이 오른쪽 끝에 맞닿고, 블루베리 · 유리돔은 빠짐(2026-12-08 사용자, section-preview로 맞춤)
       593 → 548(2026-12-09 사용자, 후보 7개 비교 후 E안): 593은 오른쪽 끝에 유리돔 가장자리가 걸쳤음. 548은 맨 왼쪽 블루베리가 살짝 잘려 화면 밖으로 이어지고
       포도송이 · 유리볼이 가운데 쪽으로, 위 칸 유리병은 오른쪽 벽이 잘려 4분의 3쯤 보임. 유리돔은 안 들어옴 */
    [data-pdc] .pdc-formula-code-banner__frame[data-pdc-scroll-pan] img { animation: none !important; height: 622px !important; transform: translate3d(-548px, 0, 0) !important; }
    /* 리버스 AG 코드 선베일 카드: 닫힌 상태(다이어그램)만, 친절한 설명 버튼 · 펼친 글은 뺌(2026-12-08 사용자) */
    [data-pdc] .pdc-standard-detail { display: none !important; }
    [data-pdc] .accordion-ui__content { display: block !important; height: auto !important; max-height: none !important; opacity: 1 !important; visibility: visible !important; overflow: visible !important; }
    /* 넘김(Swiper: At a Glance · 검증 데이터 카드) 세로로 풀기 */
    [data-pdc] .swiper { overflow: visible !important; }
    [data-pdc] .swiper-wrapper { flex-direction: column !important; transform: none !important; gap: 16px !important; height: auto !important; }
    [data-pdc] .swiper-slide { width: 100% !important; margin-right: 0 !important; height: auto !important; opacity: 1 !important; visibility: visible !important; transform: none !important; }
    [data-pdc] .swiper-slide * { opacity: 1 !important; }
    [data-pdc] .pdc-at-glance__copy { max-height: none !important; overflow: visible !important; opacity: 1 !important; transform: none !important; }
    [data-pdc] .pdc-proof-data__slide::before { display: none !important; }
    [data-pdc] .pdc-proof-data__swiper--metric .pdc-proof-data__slide + .pdc-proof-data__slide { padding-left: 0 !important; }
    /* 「데이터로 검증된 기술」 수치(투습도 · UVB …): 세로로 펼친 항목 사이 가로 구분선 — 라이브는 가로 넘김용 세로 선(2026-12-08 사용자) */
    [data-pdc] .pdc-proof-data__swiper--metric .swiper-wrapper { gap: 0 !important; }
    [data-pdc] .pdc-proof-data__swiper--metric .pdc-proof-data__slide { padding: 24px 0 !important; }
    [data-pdc] .pdc-proof-data__swiper--metric .pdc-proof-data__slide + .pdc-proof-data__slide { border-top: 1px solid var(--pdc-proof-data-rule-color, #BFDDEF) !important; }
    /* 수치 묶음 상자(2026-12-09 사용자 「자사몰처럼 박스」 → 같은 날 「모바일처럼」): 자사몰 모바일과 같이 화면 끝에서 끝까지(전체 폭) 상자 — 네 변 테두리(좌우는 사용자 추가 요청) · 항목 사이 가로선
       상자 안 글 · 제목 · 각주(FITI · 원단 기준 · Dermatest)는 모두 페이지 여백(20px) 선에 맞음 */
    [data-pdc] .pdc-proof-data__swiper--metric { padding: 0 !important; border: 1px solid var(--pdc-proof-data-rule-color, #BFDDEF) !important; max-width: none !important; width: auto !important; margin-left: -20px !important; margin-right: -20px !important; }
    [data-pdc] .pdc-proof-data__swiper--metric::before, [data-pdc] .pdc-proof-data__swiper--metric::after { display: none !important; }
    [data-pdc] .pdc-proof-data__swiper--metric .pdc-proof-data__slide, [data-pdc] .pdc-proof-data__swiper--metric .pdc-proof-data__slide + .pdc-proof-data__slide { padding: 24px 20px !important; }
    /* 검증 카드 4장(피부 적합성 · 물성 & 설계 · 숨 쉬는 구조 데이터 · 자외선 차단 성능) 2×2(2026-12-08 사용자, section-preview.mjs로 비교 후 결정)
       항목 이름 위 · 값 아래(굵게, 괄호 설명은 같은 줄) · 항목은 위에서부터 · 각주는 카드 바닥에 한 줄(10.5px — em은 카드 글자 기준이라 커짐)
       자외선 카드(4번째)는 값이 짧아 이름-값 좌우 한 줄 — 4항목이어도 옆 카드보다 길어지지 않게 */
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .swiper-wrapper { display: grid !important; grid-template-columns: 1fr 1fr !important; gap: 8px !important; flex-direction: unset !important; }
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .pdc-proof-data__slide { width: auto !important; min-width: 0 !important; }
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .pdc-proof-data__card { display: flex !important; flex-direction: column !important; min-height: 0 !important; height: 100% !important; padding: 20px 14px !important; }
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .pdc-proof-data__card h3 { padding-bottom: 12px !important; }
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .pdc-proof-data__table { flex: none !important; }
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .pdc-proof-data__row { display: block !important; padding-bottom: 10px !important; }
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .pdc-proof-data__row dt { opacity: .75; margin-bottom: 2px !important; }
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .pdc-proof-data__row dd { font-weight: 700 !important; }
    [data-pdc] .pdc-proof-data__row dd br { display: none !important; }
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .pdc-proof-data__footnote { margin-top: auto !important; padding-top: 16px !important; font-size: 10.5px !important; letter-spacing: -0.03em !important; white-space: nowrap !important; }
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .pdc-proof-data__slide:nth-child(4) .pdc-proof-data__row { display: flex !important; justify-content: space-between !important; align-items: baseline !important; gap: 8px !important; }
    [data-pdc] .pdc-proof-data__swiper:not(.pdc-proof-data__swiper--metric) .pdc-proof-data__slide:nth-child(4) .pdc-proof-data__row dt { margin-bottom: 0 !important; }
    [data-pdc] .swiper-pagination, [data-pdc] .swiper-button-prev, [data-pdc] .swiper-button-next, [data-pdc] .swiper-notification { display: none !important; }
    /* 엘릭서 임상 탭 패널: 모두 보이게 · 4주 그래프 줄은 세로로 */
    [data-pdc] .pdc-timepoints__panels { display: block !important; }
    [data-pdc] .pdc-timepoints__panel { display: block !important; opacity: 1 !important; visibility: visible !important; transform: none !important; margin-bottom: 32px !important; }
    [data-pdc] .pdc-timepoints__row { display: flex !important; flex-direction: column !important; overflow: visible !important; gap: 16px !important; transform: none !important; }
    [data-pdc] .pdc-timepoints__row > * { width: 100% !important; min-width: 0 !important; max-width: none !important; flex: none !important; opacity: 1 !important; }
    [data-pdc] .naver-tp-head { margin: 0 0 16px; }
    [data-pdc] .naver-tp-head > button { width: 100% !important; pointer-events: none; }
    [data-pdc] .pdc-chart__value, [data-pdc] .pdc-chart__tick, [data-pdc] .pdc-chart__label, [data-pdc] .pdc-timepoints__card * { opacity: 1 !important; }
    [data-pdc] [data-pdc-swiper-pagination], [data-pdc] .pdc-swiper-pagination { display: none !important; }
    /* 엘릭서 「A New Way to MIST → CONCENTRATE」: 끝 상태(CONCENTRATE) · 74 + 4 수치(병 채우기 뒤에 나타남): 보이게 */
    [data-pdc] .pdc-concentrate__title-old { opacity: 0 !important; animation: none !important; }
    [data-pdc] .pdc-concentrate__title-main { opacity: 1 !important; filter: none !important; animation: none !important; }
    [data-pdc] .pdc-botanical__stat > *, [data-pdc] .pdc-botanical__stats-kicker, [data-pdc] .pdc-botanical__stats-title, [data-pdc] .pdc-botanical__stats-note { opacity: 1 !important; animation: none !important; }
    /* 키트 임상(set-proof): 돌아가며 한 장씩 보이는 카드 줄 → 모두 세로로 · 점 표시 숨김 */
    [data-pdc] .pdc-set-proof__row { display: flex !important; flex-direction: column !important; gap: 16px !important; height: auto !important; }
    [data-pdc] .pdc-set-proof__row > * { visibility: visible !important; opacity: 1 !important; position: relative !important; inset: auto !important; transform: none !important; grid-area: auto !important; width: 100% !important; }
    [data-pdc] .pdc-set-proof__dots { display: none !important; }
    /* 비교표: 가로 스크롤 대신 칸 안에 */
    [data-pdc] .pdc-compare__cards { overflow: visible !important; }
    [data-pdc] .pdc-compare__cards > *, [data-pdc] .pdc-compare__cards table { width: 100% !important; min-width: 0 !important; }
    /* 선베일 비교표: 2열(기존 선패치) · 3열(에이로우 선베일) 같은 폭 — 1열(항목)만 고정, 나머지를 반씩(2026-12-08 사용자) */
    [data-pdc] .pdc-compare-table__col-ayrow { width: auto !important; }
    /* 비교표 글자 크기(2026-12-08 사용자): 본문 14px · 인용 15px 한 줄 · 1열 64px · 줄바꿈은 균형 있게(형태 줄만 두 줄)
       글자 크기가 안쪽 span.ml-ko에 따로 걸려 있어 그것까지 지정 */
    [data-pdc] .pdc-compare-table__col-label { width: 64px !important; }
    [data-pdc] .pdc-compare-table tbody th, [data-pdc] .pdc-compare-table tbody td, [data-pdc] .pdc-compare-table tbody th .ml-ko, [data-pdc] .pdc-compare-table tbody td .ml-ko { font-size: 14px !important; letter-spacing: -0.02em !important; }
    [data-pdc] .pdc-compare-table tbody td { text-wrap: balance !important; }
    /* 3열 넓힘(2026-12-08 사용자): 2열 폭 156px 고정 · 2열 오른쪽 여백 1.25em · 3열 왼쪽 12px → 3열 약 300px */
    [data-pdc] .pdc-compare-table__col-standard { width: 156px !important; }
    [data-pdc] .pdc-compare-table tr > :nth-child(2) { padding-right: 1.25em !important; }
    [data-pdc] .pdc-compare-table th:last-child, [data-pdc] .pdc-compare-table td:last-child { padding-left: 12px !important; }
    [data-pdc] .pdc-compare-table__check { left: -15px !important; } /* 왼쪽 여백 12px라 체크가 글자에 겹쳐 왼쪽으로 */
    [data-pdc] .pdc-compare-table tbody tr.pdc-compare-table__quote-row td, [data-pdc] .pdc-compare-table tbody tr.pdc-compare-table__quote-row td .ml-ko { font-size: 15px !important; letter-spacing: -0.04em !important; white-space: nowrap !important; }
    /* 선베일 웰니스 기프팅 배너: 아래 노란 띠(GIFT READY · 9회분 세트 구성 문구)는 빼고 사진만(2026-12-07 사용자) — 원본 1772×2763, 띠는 2374부터 */
    [data-pdc] .pdc-banner__figure { overflow: hidden !important; aspect-ratio: 1772 / 2374 !important; height: auto !important; }
    [data-pdc] .pdc-banner__image { width: 100% !important; height: auto !important; max-width: none !important; }
    /* LEARN ABOUT LTVE™ · VIEW THE STUDY 펼침 +/− 아이콘: 펼친 채 정지 화면이라 뺌(2026-12-08 사용자, 세트) */
    [data-pdc] .pdc-disclosure__icon { display: none !important; }
    /* 엘릭서 Hero 영상 아래 CONCENTRATE 사진: 사진 층이 섹션 위 여백으로 튀어나오게(병 -80px · 카드 -40px) 짜여 있어 Hero GIF에 붙어 보임 → 48px 내림(2026-12-08 사용자, 세트) */
    [data-pdc] .pdc-concentrate__visual { margin-top: 48px !important; }
    /* 영상 위 전체화면 단추 */
    [data-pdc] .media-fullscreen-button { display: none !important; }
  `;
  document.head.appendChild(st);
  document.body.style.margin = '0';

  // 뺄 구역: 리워드 배너(기간 행사) · 전체 FAQ(아래 텍스트 블록으로)
  root.querySelectorAll('[data-pdc-section$="reward"], .pdc-reward, [data-pdc-section*="faq"]').forEach((e) => e.remove());
  // 「피부 변화 ↓」 같은 안쪽 이동 링크 · 바깥 링크
  root.querySelectorAll('a[href^="#"]').forEach((a) => a.remove());
  // 세트 TWO FORMS 선베일 설명: 「Reverse / AG Code™」로 갈라지던 것을 「Reverse AG Code™」 한 덩어리로(2026-12-09 사용자) — Reverse 앞에서 줄이 바뀜
  root.querySelectorAll('.pdc-set-forms__desc p').forEach((p) => {
    p.innerHTML = p.innerHTML.replace(/Reverse AG Code(<span class="pdc__tm">™<\/span>)?/, '<span style="white-space:nowrap">$&</span>');
  });
  // 선베일 「피부가 예민해졌을 때는 더더욱」 첫 카드: 「피부 시술 후,」 뒤 줄바꿈 대신 「중요하지만」 뒤에서 — 두 줄로 고르게(2026-12-09 사용자)
  root.querySelectorAll('.pdc-why-intro__card li').forEach((li) => {
    if (!li.textContent.startsWith('피부 시술 후,')) return;
    // 라이브는 한글을 .ml-ko span으로 감싸 「후,</span><br>」 — 글자 패턴 대신 <br> 요소를 직접 공백으로 바꿈
    li.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
    li.innerHTML = li.innerHTML.replace(/중요하지만\s*/, '중요하지만<br>');
  });
  // 엘릭서 임상 탭(NOW · 24H · 4 WEEKS, 7초마다 자동 넘김): 복제로 바꿔 끼워 스크립트를 끊고 세 패널을 차례로 펼침
  //   패널마다 앞에 그 탭 카드(활성 모양)를 제목처럼 둠 — 엘릭서 네이버판도 세 시점을 위에서 아래로 차례로 펼쳤음
  root.querySelectorAll('[data-pdc-timepoints]').forEach((tp0) => {
    const tp = tp0.cloneNode(true); tp0.replaceWith(tp);
    const tabs = [...tp.querySelectorAll('.pdc-timepoints__tab')];
    tp.querySelectorAll('.pdc-timepoints__panel').forEach((panel, i) => {
      panel.hidden = false; panel.classList.add('is-active', 'is-drawn');
      if (tabs[i]) {
        const head = document.createElement('div'); head.className = 'naver-tp-head';
        const t = tabs[i].cloneNode(true); t.classList.add('is-active'); t.setAttribute('aria-selected', 'true'); t.removeAttribute('aria-controls'); // 세 시점 모두 선택 모양(크림 배경 · 채운 알약) — 세트는 aria-selected로 칠해 첫 탭만 크림이었음(2026-12-09 사용자)
        head.appendChild(t); panel.prepend(head);
      }
    });
    tp.querySelector('.pdc-timepoints__nav')?.remove();
  });
  root.querySelectorAll('.pdc-set-proof__row').forEach((r0) => { const r = r0.cloneNode(true); r0.replaceWith(r); r.classList.remove('is-rotating'); });
  // 그래프: 그려진 상태로(수치 · 눈금은 is-drawn일 때 나타남)
  root.querySelectorAll('svg.pdc-chart, [class*="__chart"], .pdc-timepoints__panel, .pdc-set-proof__chart').forEach((e) => e.classList.add('is-drawn'));
  // 펼침
  root.querySelectorAll('details:not(.pdc-standard-detail)').forEach((d) => { d.open = true; });
  // 아코디언만 펼침(구슬 팝업 등 다른 [hidden] · aria-expanded는 그대로 — 2026-12-07 Harmony 팝업 7개가 한꺼번에 열렸음)
  root.querySelectorAll('.accordion-ui__title[aria-expanded="false"]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
  root.querySelectorAll('.accordion-ui__content[hidden]').forEach((e) => { e.hidden = false; });
  // 스크롤 등장 요소: 등장 클래스를 붙임(엘릭서 병은 is-revealed일 때 병 · 수치 2단 배치가 됨)
  root.querySelectorAll('[data-scroll-reveal], .pdc-botanical__bottle').forEach((e) => e.classList.add('is-revealed'));
  // 넘김 점 표시: 스킨 CSS가 우선순위가 높아 인라인 !important로 숨김
  root.querySelectorAll('.swiper-pagination, [data-pdc-swiper-pagination], .pdc-set-proof__dots').forEach((e) => e.style.setProperty('display', 'none', 'important'));
  // 네이버에서 쓸 수 없는 것: 외부 링크(Reverse AG Code™ 더 알아보기) · 마우스 안내(엘릭서 네이버판과 같게 뺌)
  root.querySelectorAll('.pdc-harmony__more, .pdc-harmony__hint').forEach((e) => e.remove());
  // 넘김 카드: 활성 카드만 설명이 펼쳐짐 → 모두 활성으로
  root.querySelectorAll('.swiper-slide').forEach((e) => e.classList.add('is-active', 'swiper-slide-active'));
  // 숫자 올라가는 효과: 끝 값으로
  root.querySelectorAll('[data-count-to]').forEach((e) => {
    const v = Number(e.dataset.countTo), dec = Number(e.dataset.countDecimals || 0);
    e.textContent = e.dataset.countGrouping === 'true' ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
  });
  // 스크롤에 따라 줄마다 켜지는 글(「필름막」을 버리고): 모든 줄 켬
  root.querySelectorAll('[data-pdc-scroll-highlight] [class*="__line"]').forEach((e) => { e.classList.add('is-active'); e.style.setProperty('color', 'rgb(0, 119, 191)', 'important'); });
  // 움직임: 한 번 도는 것은 끝으로, 계속 도는 것은 한 바퀴 끝 무렵에 멈춤
  document.getAnimations().forEach((a) => {
    const t = a.effect?.getTiming();
    if (!t) return;
    if (t.iterations === Infinity) { a.pause(); a.currentTime = (Number(t.delay) || 0) + Number(t.duration) * 0.999; } else a.finish();
  });
  // 카페24 지연 로딩: 실제 주소가 ec-data-src에, src는 1px 자리표시 → 되돌림
  root.querySelectorAll('img[ec-data-src]').forEach((i) => { i.src = i.getAttribute('ec-data-src'); i.removeAttribute('ec-data-src'); });
  await Promise.all([...root.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }); }));
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 500));

  const top = root.getBoundingClientRect().top + scrollY;
  const rect = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY - top, w: r.width, h: r.height }; };
  // 영상: 자리 · 둥근 모서리 · 주소. 영상 칸(object-fit)과 같은 모양으로 2단계가 잘라 맞춤
  const videos = [...root.querySelectorAll('video')].map((v) => {
    const box = v.closest('.fr-video')?.parentElement || v;
    const cs = getComputedStyle(v);
    let radius = parseFloat(cs.borderTopLeftRadius) || 0;
    // 둥근 모서리: 영상 자체면 네 모서리 모두, 감싼 칸(overflow hidden)이면 영상 가장자리가 칸 가장자리와 맞닿은 모서리만
    //   (2026-12-08 세트 Reverse AG Code 포뮬러 — 영상이 카드 위쪽만 채우는데 아래 모서리까지 둥글게 덮어 카드 왼쪽 경계가 흰 선으로 비쳤음)
    let corners = [true, true, true, true];
    for (let p = v.parentElement; p && p !== root && !radius; p = p.parentElement) {
      if (getComputedStyle(p).overflow === 'hidden') radius = parseFloat(getComputedStyle(p).borderTopLeftRadius) || 0;
    }
    // 둥근 모서리는 색 있는 카드 가장자리에 맞닿은 모서리만(2026-12-08 세트 Reverse AG Code 포뮬러 — 영상이 파란 카드 위쪽만 채우는데
    //   아래 모서리까지 둥글게 바탕을 덮어, 영상보다 1px 안쪽인 카드 왼쪽 경계가 하단 좌측에 흰 선으로 비쳤음). 흰 · 연회색 바탕 위면 네 모서리 모두
    if (radius) {
      for (let p = v.parentElement; p && p !== root; p = p.parentElement) {
        const m = getComputedStyle(p).backgroundColor.match(/\d+(\.\d+)?/g)?.map(Number) || [];
        if (m.length >= 3 && (m[3] ?? 1) > 0.9 && !(m[0] > 240 && m[1] > 240 && m[2] > 240)) {
          const a = v.getBoundingClientRect(), b = p.getBoundingClientRect(), near = (x, y) => Math.abs(x - y) < 1.5;
          corners = [near(a.top, b.top), near(a.top, b.top), near(a.bottom, b.bottom), near(a.bottom, b.bottom)];
          break;
        }
      }
    }
    return { src: v.currentSrc || v.querySelector('source')?.src, section: v.closest('[data-pdc-section]')?.dataset.pdcSection,
      fit: cs.objectFit, pos: cs.objectPosition, vw: v.videoWidth, vh: v.videoHeight, radius, corners, img: rect(v), unit: rect(v) };
  });
  // 글 위치(대체텍스트용)
  const texts = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const t = n.textContent.replace(/\s+/g, ' ').trim();
    if (!t || n.parentElement.closest('.visually-hidden, script, style')) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    const b = r.getBoundingClientRect();
    if (b.height) texts.push({ y: b.top + scrollY - top, t });
  }
  const alts = [...root.querySelectorAll('img[alt]')].filter((i) => i.alt && i.getBoundingClientRect().height).map((i) => ({ y: rect(i).y, t: i.alt }));
  // 점검: 글이 있는데 안 보이는 요소(투명 · 숨김) · 아직 안 불러온 이미지 — layout.json에 남김
  const unseen = [...root.querySelectorAll('*')].filter((e) => {
    if (!e.textContent.trim() || e.closest('.visually-hidden')) return false;
    const cs = getComputedStyle(e);
    return +cs.opacity < 0.99 || cs.visibility === 'hidden';
  }).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} op=${getComputedStyle(e).opacity} ${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)}`);
  const dots = [...root.querySelectorAll('*')].filter((e) => /pagination|bullet|__dot/.test(e.className?.toString()) && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`.slice(0, 120));
  const unloaded = [...root.querySelectorAll('img')].filter((i) => i.naturalWidth < 2).map((i) => `${[...i.classList].join('.')} ${i.getAttribute('src')?.slice(0, 60)} ${JSON.stringify(i.dataset)}`);
  root.querySelectorAll('video').forEach((v) => { v.pause(); v.style.visibility = 'hidden'; });
  scrollTo(0, 0);
  return { unseen, unloaded, dots, top, height: root.getBoundingClientRect().height, width: root.getBoundingClientRect().width, left: root.getBoundingClientRect().left, videos, texts, alts,
    sections: [...root.querySelectorAll('[data-pdc-section]')].map((e) => ({ name: e.dataset.pdcSection, ...rect(e) })),
    // 2단계가 조각을 나눌 기준 요소(세트 Harmony Ratio를 엘릭서 네이버판 조각으로 바꿔 끼울 때 그리드 끝)
    marks: Object.fromEntries(['.pdc-harmony__stage'].map((q) => [q, root.querySelector(q) && rect(root.querySelector(q))]).filter((e) => e[1])) };
});

// 화면 높이(vh) 기준 크기 고정 — captureBeyondViewport가 찍는 동안 화면 높이를 타일 높이로 늘려
// vh로 정한 요소(세트의 엘릭서 Hero 등)가 커지면 그 아래가 밀려 영상 자리와 어긋남(2026-12-07 세트에서 발견)
// → 높이를 바꿔 재 보고, 달라지는 요소는 원래(900) 높이로 못 박는다
console.log('측정 끝 — vh 고정');
const H0 = 900;
const measure = () => page.evaluate(() => {
  const els = [...document.querySelectorAll('[data-pdc] *')];
  window.__vhEls = els;
  return els.map((e) => e.getBoundingClientRect().height);
});
const before = await measure();
await page.setViewport({ width: W, height: TILE, deviceScaleFactor: DPR });
const after = await page.evaluate(() => window.__vhEls.map((e) => e.getBoundingClientRect().height));
const changed = before.map((h, i) => (Math.abs(h - after[i]) > 0.5 ? i : -1)).filter((i) => i >= 0);
await page.evaluate((idx, hs) => {
  idx.forEach((i) => { const s = window.__vhEls[i].style; ['height', 'min-height', 'max-height'].forEach((p) => s.setProperty(p, `${hs[i]}px`, 'important')); });
}, changed, before);
const rootH = await page.evaluate(() => document.querySelector('[data-pdc]').getBoundingClientRect().height);
await page.setViewport({ width: W, height: H0, deviceScaleFactor: DPR });
console.log(`화면 높이에 따라 바뀌는 요소 ${changed.length}개 고정 · 높이 ${Math.round(rootH)} (측정 ${Math.round(layout.height)})`);
if (Math.abs(rootH - layout.height) > 1) console.log('  ! 고정 뒤에도 높이가 다름 — 결과 확인 필요');

for (let y = 0, n = 0; y < layout.height; y += TILE, n++) {
  const h = Math.min(TILE, layout.height - y);
  await page.screenshot({ path: path.join(OUT, `tile-${String(n).padStart(2, '0')}.png`), clip: { x: layout.left, y: layout.top + y, width: layout.width, height: h }, captureBeyondViewport: true });
}
// 영상 위 글 층(Hero 문구 · Aeroflow™ 라벨 등): 영상과 그 조상 배경을 투명으로 두고 영상 칸만 투명 PNG로 → 2단계가 영상 위에 다시 얹는다
for (let k = 0; k < layout.videos.length; k++) {
  const v = layout.videos[k];
  await page.evaluate((k) => {
    const vid = document.querySelectorAll('[data-pdc] video')[k];
    window.__fgSaved = [];
    for (let e = vid.parentElement; e; e = e.parentElement) {
      window.__fgSaved.push([e, e.style.getPropertyValue('background'), e.style.getPropertyPriority('background')]);
      e.style.setProperty('background', 'transparent', 'important');
    }
  }, k);
  await page.screenshot({ path: path.join(OUT, `fg-${String(k).padStart(2, '0')}.png`), omitBackground: true, captureBeyondViewport: true,
    clip: { x: layout.left + v.img.x, y: layout.top + v.img.y, width: v.img.w, height: v.img.h } });
  await page.evaluate(() => { window.__fgSaved.forEach(([e, val, pri]) => e.style.setProperty('background', val, pri)); });
  v.fg = `fg-${String(k).padStart(2, '0')}.png`;
}
// 영상과 맞물린 단계 카드(How to Use 01 Ready · 02 Set · 03 Go): 영상 시간(data-pdc-usage-time)에 따라 활성 카드가 바뀜
//   → 카드 묶음을 단계마다 하나씩 활성으로 찍어 두고, 2단계가 GIF에서 같은 시간에 바꿔 얹는다(2026-12-08 사용자)
for (let k = 0; k < layout.videos.length; k++) {
  const info = await page.evaluate((k) => {
    const vid = document.querySelectorAll('[data-pdc] video')[k];
    const g = vid.closest('[data-pdc-section]')?.querySelector('[data-pdc-usage-steps]');
    if (!g) return null;
    const top = document.querySelector('[data-pdc]').getBoundingClientRect().top + scrollY;
    const r = g.getBoundingClientRect();
    const steps = [...g.querySelectorAll('[data-pdc-usage-step]')];
    return { rect: { x: r.left, y: r.top + scrollY - top, w: r.width, h: r.height }, times: steps.map((e) => Number(e.dataset.pdcUsageTime) || 0) };
  }, k);
  if (!info) continue;
  const v = layout.videos[k];
  v.steps = { rect: info.rect, shots: [] };
  for (let i = 0; i < info.times.length; i++) {
    await page.evaluate((k, i) => {
      const g = document.querySelectorAll('[data-pdc] video')[k].closest('[data-pdc-section]').querySelector('[data-pdc-usage-steps]');
      g.querySelectorAll('[data-pdc-usage-step]').forEach((e, j) => e.classList.toggle('is-active', j === i));
    }, k, i);
    const file = `steps-${String(k).padStart(2, '0')}-${i}.png`;
    await page.screenshot({ path: path.join(OUT, file), captureBeyondViewport: true,
      clip: { x: layout.left + info.rect.x, y: layout.top + info.rect.y, width: info.rect.w, height: info.rect.h } });
    v.steps.shots.push({ file, t: info.times[i] });
  }
  console.log(`단계 카드 ${info.times.length}장면 (${v.section}: ${info.times.join(' · ')}초)`);
}
// 움직임 GIF(2026-12-08 사용자, 세트): Hero 「피부에 깊이를 더하는 · 피부 위에 보호를 더하는」 반짝임 · 임상 비교 슬라이더 · 그래프
//   자리마다 프레임을 찍어 두고 2단계(design.py)가 GIF로 만든다. 규칙은 엘릭서 네이버판(tools/naver-elixir/capture.mjs)과 같다
//   반짝임: 라이브 애니메이션(pdc-set-hero-shine 4.8초 반복, 두 줄이 반 바퀴 어긋남) 시간을 옮겨 가며 10fps
//   비교: 시작 위치(--pdc-compare) 기준 사인 곡선 6.5초 한 바퀴 · 손잡이가 BEFORE/AFTER 표시를 넘지 않는 폭(붉은기 사진은 왼쪽 상처 자국 때문에 25%까지)
//   그래프: 완성 상태 3.5초 → 빈 그래프 0.5초 → 선 1.4초(1.7배 느리게) · 시작점은 0.15초, 끝점 · 수치는 0.9초부터 나타남
const anims = await page.evaluate(() => {
  const root = document.querySelector('[data-pdc]');
  const top = root.getBoundingClientRect().top + scrollY;
  const rect = (e, pad = 0) => { const r = e.getBoundingClientRect(); return { x: r.left - pad, y: r.top + scrollY - top - pad, w: r.width + pad * 2, h: r.height + pad * 2 }; };
  const vis = (e) => e.getBoundingClientRect().height > 0;
  const out = [];
  root.querySelectorAll('.pdc-set-hero__pair').forEach((e, i) => { e.dataset.nvAnim = `shine-${i}`; out.push({ id: e.dataset.nvAnim, kind: 'shine', rect: rect(e, 4) }); });
  [...root.querySelectorAll('[data-pdc-compare]')].filter(vis).forEach((e, i) => {
    e.dataset.nvAnim = `compare-${i}`;
    const r = e.getBoundingClientRect(), pct = (x) => ((x - r.left) / r.width) * 100;
    let lo = 0, hi = 100;
    const b = e.querySelector('.pdc-timepoints__ba--before'), a = e.querySelector('.pdc-timepoints__ba--after');
    if (b) lo = pct(b.getBoundingClientRect().right + 8);
    if (a) hi = pct(a.getBoundingClientRect().left - 8);
    if (e.querySelector('[class*="--redness-"]')) lo = Math.max(lo, 25);
    const mid = parseFloat(getComputedStyle(e).getPropertyValue('--pdc-compare')) || 50;
    out.push({ id: e.dataset.nvAnim, kind: 'compare', rect: rect(e), mid, amp: Math.max(0, Math.min(mid - lo, hi - mid) - 2) });
  });
  [...root.querySelectorAll('svg.pdc-chart')].filter(vis).forEach((e, i) => { e.dataset.nvAnim = `chart-${i}`; out.push({ id: e.dataset.nvAnim, kind: 'chart', rect: rect(e, 6) }); });
  return out;
});
const SLOW = 1.7;
const seq = (end, fps) => { const o = []; for (let t = 0; t < end; t += 1000 / fps) o.push(t); return o; };
for (const a of anims) {
  const fps = a.kind === 'shine' ? 10 : 12;
  let times = a.kind === 'shine' ? seq(4800, fps) : a.kind === 'compare' ? seq(6500, fps) : null;
  if (a.kind === 'chart') {
    const end = 1400 * SLOW, step = 1000 / fps;
    times = [];
    for (let t = 0; t < 3500; t += step) times.push(end);
    for (let t = 0; t < 500; t += step) times.push(0);
    for (let t = 0; t <= end; t += step) times.push(t);
    times = times.map((t) => t / SLOW);
  }
  const dir = `anim-${a.id}`;
  fs.mkdirSync(path.join(OUT, dir));
  for (let i = 0; i < times.length; i++) {
    await page.evaluate((a, t) => {
      const e = document.querySelector(`[data-nv-anim="${a.id}"]`);
      if (a.kind === 'shine') {
        e.querySelectorAll('.pdc-set-hero__role').forEach((r) => r.getAnimations().forEach((an) => { an.pause(); an.currentTime = t; }));
      } else if (a.kind === 'compare') {
        e.style.setProperty('--pdc-compare', (a.mid + a.amp * Math.sin((t / 6500) * Math.PI * 2)).toFixed(2) + '%');
      } else {
        const ease = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 4);
        const set = (el, k, v) => el.style.setProperty(k, v, 'important');
        e.querySelectorAll('.pdc-chart__line').forEach((l) => { if (!l.getAttribute('pathLength')) l.setAttribute('pathLength', '1'); set(l, 'stroke-dasharray', '1'); set(l, 'stroke-dashoffset', String(1 - ease(t / 1400))); });
        e.querySelectorAll('.pdc-chart__dot, .pdc-chart__value, .pdc-set-proof__bracket').forEach((m) => {
          const early = m.classList.contains('pdc-chart__dot--open') || m.getAttribute('text-anchor') === 'start';
          const t0 = early ? 150 : 900;
          set(m, 'opacity', String(ease((t - t0) / 420)));
        });
      }
    }, a, times[i]);
    await page.screenshot({ path: path.join(OUT, dir, `f${String(i).padStart(4, '0')}.png`), captureBeyondViewport: true,
      clip: { x: layout.left + a.rect.x, y: layout.top + a.rect.y, width: a.rect.w, height: a.rect.h } });
  }
  a.frames = { dir, n: times.length, fps };
  console.log(`움직임 ${a.id} ${times.length}프레임 · ${fps}fps${a.kind === 'compare' ? ` · ${(a.mid - a.amp).toFixed(1)}–${(a.mid + a.amp).toFixed(1)}%` : ''}`);
}
layout.anims = anims;
fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({ product, ...layout, dpr: DPR, tile: TILE }, null, 1));
await browser.close();
if (layout.unseen.length) console.log('안 보이는 글:\n  ' + layout.unseen.join('\n  '));
if (layout.dots.length) console.log('보이는 점 표시:\n  ' + [...new Set(layout.dots)].join('\n  '));
if (layout.unloaded.length) console.log('안 불러온 이미지:\n  ' + layout.unloaded.join('\n  '));
console.log(`높이 ${Math.round(layout.height)}px · 폭 ${Math.round(layout.width)} · 영상 ${layout.videos.length}개 · 글 ${layout.texts.length}조각`);
console.log(OUT);
