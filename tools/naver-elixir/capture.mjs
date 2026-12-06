// BIO Elixir 네이버 스마트스토어용 이미지 · GIF 캡처
//   라이브 상세(ayrow.co product_no=16)를 열어 요소를 그대로 찍는다 — 폰트 · 색 · 차트 모양이 자사몰과 같다.
//   애니메이션은 document.getAnimations()를 멈추고 currentTime을 프레임마다 옮겨 찍은 뒤 ffmpeg로 GIF를 만든다.
//   실행: node capture.mjs [작업 이름 ...]   (없으면 전부) · 예) node capture.mjs charts compare
//         SE ONE용 연하늘 바탕 그래프: node capture.mjs charts hydration-bar --se (→ se-one/src/) 다음 se-images(카드색 여백)
//   결과: bio-elixir/naver/images/ (업로드 순서대로 번호) · 중간 프레임은 /tmp 아래 임시 폴더
//   작업: charts(04 · 08~11) · hydration-bar(07) · compare(05 · 06) · concentrate-title(03) · bottle(15)
//         live-statics(01 · 02) · harmony(20 · 20-1~7) · svgs(12 · 13 · 16~18 · 21) · photos(14 · 22~26) · ltve(19)
//         se-sections(SE ONE용 시각 구역 통이미지 → se-one/sec-*) · se-ltve(SE ONE용 LTVE 글 줄인 판 → se-one/19) · se-pad(SE ONE용 여백 로고 12 · 13 · 21 → images/se-one/) · se-images(SE ONE용 Ritual 2×2 · 아이콘 줄 · STECHA · 여백 GIF 03 · 15) · hero-still(디자인 우선판 Hero 정지 JPG)
//   puppeteer-core는 tools/pdc-compare/node_modules 것을 쓴다(그 폴더에서 npm install 한 번)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const require = createRequire(path.join(import.meta.dirname, '../pdc-compare/package.json'));
const puppeteer = require('puppeteer-core');

const URL = 'https://ayrow.co/product/detail.html?product_no=16';
const OUT = path.resolve(import.meta.dirname, '../../bio-elixir/naver/images');
const HANDOFF = path.resolve(import.meta.dirname, '../../bio-elixir/handoff/bottle-fill-motion/index.html');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'naver-elixir-'));
const DPR = 2;
fs.mkdirSync(OUT, { recursive: true });

// --se: 스마트에디터 ONE용 — 그래프를 연하늘 카드(#EBF2FE) 바탕으로 찍어 images/se-one/에 둔다(2026-12-03).
//       SE ONE에서는 표 칸 배경색으로 카드를 만들고, GIF는 반투명이 안 돼 카드색을 깔고 찍어야 테두리가 안 보인다.
const SE = process.argv.includes('--se');
const SE_CARD = '#EBF2FE';
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const want = (name) => !only.length || only.includes(name);

// ---------- 공통 ----------
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--hide-scrollbars', '--force-color-profile=srgb'],
});

async function openLive(width = 1280, reduce = false, dpr = DPR) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 1000, deviceScaleFactor: dpr });
  if (reduce) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 90000 });
  await page.evaluate(() => document.fonts.ready);
  // 고정 헤더 · 플로팅 버튼 · 팝업이 찍히지 않게 숨긴다
  await page.addStyleTag({ content: `
    #header, header.header, .xans-layout-statelogon, [class*="floating"], [class*="Floating"], .crema-popup, #crema-popup,
    iframe, .channel-talk, #ch-plugin, [id^="ch-plugin"], .top-banner, .layout-header { visibility: hidden !important; }
  ` });
  return page;
}

// 무대: 화면 맨 위에 흰 판을 깔고, 상세의 맥락 클래스를 감싼 채로 요소를 복제해 올린다
async function stage(page, { html, width, bg = '#fff', pad = 0 }) {
  await page.evaluate(({ html, width, bg, pad }) => {
    document.getElementById('naver-stage')?.remove();
    const s = document.createElement('div');
    s.id = 'naver-stage';
    s.style.cssText = `position:fixed;left:0;top:0;z-index:2147483647;background:${bg};padding:${pad}px;width:${width + pad * 2}px;box-sizing:border-box;`;
    s.innerHTML = html;
    // 카페24 지연 로딩은 실제 주소를 ec-data-src에 두고 src를 1px 자리표시로 바꿔 둔다 → 되돌린다
    s.querySelectorAll('img[ec-data-src]').forEach((img) => {
      img.src = img.getAttribute('ec-data-src');
      img.removeAttribute('ec-data-src');
      img.loading = 'eager';
    });
    document.body.appendChild(s);
    window.scrollTo(0, 0);
  }, { html, width, bg, pad });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return page.$('#naver-stage');
}

async function shotEl(handle, file) {
  await handle.screenshot({ path: file, omitBackground: false });
}

// 프레임 찍기: setT(t) → 스크린샷. times는 ms 배열
async function frames(page, handle, dir, times, setT) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  let i = 0;
  for (const t of times) {
    await page.evaluate(setT, t);
    await handle.screenshot({ path: path.join(dir, `f${String(i++).padStart(4, '0')}.png`) });
  }
}

// 무대 안 애니메이션을 모두 멈추고 시간 t(ms)로 옮긴다
function seekStage(t) {
  const root = document.getElementById('naver-stage');
  document.getAnimations().forEach((a) => {
    const el = a.effect && a.effect.target;
    if (el && root.contains(el)) { a.pause(); a.currentTime = t; }
  });
}

function toGif(dir, file, { fps, width, colors = 256, dither = 'sierra2_4a', crop = '' }) {
  const scale = (crop ? `crop=${crop},` : '') + (width ? `scale=${width}:-1:flags=lanczos,` : '');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%04d.png'),
    '-vf', `${scale}split[a][b];[a]palettegen=max_colors=${colors}:stats_mode=full[p];[b][p]paletteuse=dither=${dither}:diff_mode=rectangle`,
    '-loop', '0', file]);
  const kb = Math.round(fs.statSync(file).size / 1024);
  console.log('  GIF', path.basename(file), kb + 'KB');
}

// 0 → end ms를 fps로 나누고, 처음 holdStart ms · 끝 holdEnd ms는 같은 프레임을 반복한다
// 순서는 「완성 상태 정지 → 시작 상태 → 움직임」 — GIF 첫 프레임이 완성 상태가 된다(2026-12-02)
//   데이터 절약 모드 · 불러오기 실패 등으로 첫 프레임만 보일 때도 그래프 · 문구가 다 보이게(시작 상태는 빈 그래프 · MIST)
//   반복하면 「…움직임 → 완성 정지 → 비움 → 움직임…」으로 이어져 보이는 흐름은 같다
function timeline(end, fps, holdStart, holdEnd) {
  const step = 1000 / fps;
  const out = [];
  for (let t = 0; t < holdEnd; t += step) out.push(end);
  for (let t = 0; t < holdStart; t += step) out.push(0);
  for (let t = 0; t <= end; t += step) out.push(t);
  return out;
}

// ---------- 1. 임상 그래프 GIF 6개 ----------
// 선 1.4s · 시작점 0.15s · 끝점 0.9s(+0.42s 페이드) — 라이브 CSS 그대로. 시작 0.5s 비움 · 끝 3.5s 정지 후 반복
const CHARTS = [
  { id: 'pdc-chart-now-title', file: '04-clinical-now-temperature.gif', width: 640 },
  // 24H 보습은 아래 hydration-bar(막대 3개)로 만든다 — 2026-12-02 사용자 B안 선택
  { id: 'pdc-chart-sai-title', file: '08-clinical-4w-skin-aging-index.gif', width: 640 },
  { id: 'pdc-chart-elastic-title', file: '09-clinical-4w-elasticity.gif', width: 640 },
  { id: 'pdc-chart-wrinkle-title', file: '10-clinical-4w-eye-wrinkle.gif', width: 640 },
  { id: 'pdc-chart-texture-title', file: '11-clinical-4w-skin-texture.gif', width: 640 },
];

// 그래프 공통 틀(2026-12-04 사용자 「그래프 좌측 시작 위치 맞추기 · 단위 정리」 추천안)
//   viewBox 0 0 307 198(4주 그래프와 같음) · 모두 640px로 그린다 → 글자 크기 · 선 굵기가 6장 같다
//   왼쪽 기준선 x=0 = 단위 라벨 왼쪽 끝(왼쪽 정렬) — 카드 글 시작선에 맞춘다
//   눈금 숫자는 고정 칸(오른쪽 끝 x=CH.TICK)에 오른쪽 정렬 → 눈금선 시작 x=CH.X1이 6장 같다
//   오른쪽 끝 x=307(끝점 · 끝 수치 · 막대 눈금선 끝) — 카드 글 오른쪽 끝에 맞춘다
const CH = { W: 307, H: 198, TICK: 34, X1: 44, X2: 301, YT: 35.4, YB: 152.1, UNIT_Y: 13.9, LABEL_Y: 184.1,
  F_UNIT: 11, F_TICK: 12.5, F_VALUE: 15.6, F_LABEL: 13.5, R: 6 };
const chText = (cls, x, y, anchor, size, t, extra = '') =>
  `<text class="pdc-chart__${cls}" x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}"${extra}>${t}</text>`;
function chartFrame({ title, unit, ticks, gridEnd = CH.X2 }) {
  // ticks: [{ t, y }] — y는 이미 CH 좌표
  return `<svg class="pdc-chart" viewBox="0 0 ${CH.W} ${CH.H}" role="img"><title>${title}</title>
    ${ticks.map(({ t, y }) => `<line class="pdc-chart__grid" x1="${CH.X1}" y1="${y}" x2="${gridEnd}" y2="${y}"/>
      ${chText('tick', CH.TICK, y, 'end', CH.F_TICK, t, ' dominant-baseline="middle"')}`).join('')}
    ${chText('tick', 0, CH.UNIT_Y, 'start', CH.F_UNIT, unit, ' dominant-baseline="middle"')}`;
}
// 라이브 꺾은선 SVG에서 값 · 글만 읽어 공통 틀로 다시 그린다(좌표는 눈금 위아래 끝 기준으로 옮김)
function lineChartSvg(d) {
  const ys = d.ticks.map((k) => k.y), yt = Math.min(...ys), yb = Math.max(...ys);
  const my = (y) => +(CH.YT + ((y - yt) * (CH.YB - CH.YT)) / (yb - yt)).toFixed(1);
  const x = [CH.X1, CH.X2];
  const pts = d.dots.map((p, i) => ({ x: x[i], y: my(p.cy), open: p.open }));
  const vals = d.values.map((v, i) => {
    const above = v.y < d.dots[i].cy;
    return chText('value', i ? CH.X2 + CH.R : CH.X1 - CH.R, +(pts[i].y + (above ? -12 : 22.9)).toFixed(1), i ? 'end' : 'start', CH.F_VALUE, v.t);
  });
  return `${chartFrame({ title: d.title, unit: d.unit, ticks: d.ticks.map((k) => ({ t: k.t, y: my(k.y) })) })}
    <polyline class="pdc-chart__line" pathLength="1" points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}"/>
    ${pts.map((p, i) => `<circle class="pdc-chart__dot${p.open ? ' pdc-chart__dot--open' : ''}" cx="${p.x}" cy="${p.y}" r="${CH.R}"/>${vals[i]}`).join('')}
    ${d.labels.map((t, i) => chText('label', x[i], CH.LABEL_Y, i ? 'end' : 'start', CH.F_LABEL, t)).join('')}</svg>`;
}
function readLineChart(id) {
  const svg = document.getElementById(id).closest('svg');
  const q = (c) => [...svg.querySelectorAll('.pdc-chart__' + c)];
  const ticks = q('tick').map((e) => ({ t: e.textContent, y: +e.getAttribute('y') }));
  const unit = ticks.reduce((a, b) => (b.y < a.y ? b : a));
  return {
    title: svg.querySelector('title').textContent,
    unit: unit.t, ticks: ticks.filter((k) => k !== unit),
    dots: q('dot').map((e) => ({ cy: +e.getAttribute('cy'), open: e.classList.contains('pdc-chart__dot--open') })),
    values: q('value').map((e) => ({ t: e.textContent, y: +e.getAttribute('y') })),
    labels: q('label').map((e) => e.textContent),
  };
}

// 차트 무대: 상세의 맥락 클래스로 감싸되 섹션 밴드색 · 패널 여백은 끈다(네이버에서는 흰 카드 위에 놓인다)
function chartStageHtml(svg, width, extraCss = '') {
  return `<style>
    #naver-stage section, #naver-stage .pdc-timepoints__panel { background:transparent !important; padding:0 !important; margin:0 !important; min-height:0 !important; border:0 !important; box-shadow:none !important; }
    ${extraCss}
  </style>
  <div class="pdc pdc--elixir" style="background:transparent;"><section class="pdc-clinical pdc-clinical--timepoints pdc-clinical--sv">
    <div class="pdc-timepoints__panel">${svg.replace('<svg ', `<svg style="width:${width}px;max-width:none;height:auto;display:block;margin:0;" `)}</div></section></div>`;
}

// 임상 GIF 속도: 1.7배 느리게(2026-12-02 요청 — 선 1.4s → 약 2.4s). 앞 비움 · 끝 정지 시간은 그대로
const CLINICAL_SLOW = 1.7;

async function chartGif(page, svg, width, file, end, extraCss) {
  const el = await stage(page, { html: chartStageHtml(svg, width, extraCss), width, pad: 12, bg: SE ? SE_CARD : '#fff' });
  await page.evaluate(() => document.querySelector('#naver-stage .pdc-timepoints__panel').classList.add('is-drawn'));
  const dir = path.join(TMP, file);
  // 실제 재생 시간을 늘린 타임라인을 만들고, 애니메이션 시간은 그 비율로 줄여 찍는다
  const times = timeline(end * CLINICAL_SLOW, 25, 500, 3500).map((t) => t / CLINICAL_SLOW);
  await frames(page, el, dir, times, seekStage);
  // --se 결과는 se-one/src/ — se-images가 카드색 여백을 넣어 se-one/에 둔다
  const outDir = SE ? path.join(OUT, 'se-one', 'src') : OUT;
  fs.mkdirSync(outDir, { recursive: true });
  toGif(dir, path.join(outDir, file), { fps: 25, colors: 64 });
}

if (want('charts')) {
  console.log('charts');
  const page = await openLive(1280);
  for (const c of CHARTS) {
    const svg = lineChartSvg(await page.evaluate(readLineChart, c.id));
    await chartGif(page, svg, 640, c.file, 1400); // 폭 640 통일(피부 온도도 560 → 640)
  }
  await page.close();
}

// ---------- 1-b. 24H 보습 막대 3개(추천안 비교용) ----------
// 꺾은선은 「직후 → 24시간 후」를 같은 간격의 직선으로 이어 24시간 동안 고르게 줄어든 것처럼 읽힌다 → 시점별 막대
// 축은 0부터(막대는 0 기준이어야 길이가 값과 비례) · 값 · 유의성 표시 · 축 라벨은 라이브와 같다
// 막대는 0.25s 간격으로 자라고(0.9s) 값은 막대가 다 자란 뒤 나타난다
const HYD = [
  { label: '사용 전', value: 36.403, text: '36.403', before: true },
  { label: '사용 직후', value: 69.365, text: '69.365**' },
  { label: '24시간 후', value: 56.229, text: '56.229**' },
];
function hydrationBarSvg() {
  // 공통 틀(CH) — 0~80 눈금 5줄 · 막대 3개를 눈금선 구간에 고르게 · 눈금선은 오른쪽 끝 307까지(꺾은선의 끝점 가장자리와 같은 선)
  const end = CH.W, per = (CH.YB - CH.YT) / 80, bw = 52;
  const cx = [1, 3, 5].map((k) => +(CH.X1 + ((end - CH.X1) * k) / 6).toFixed(1));
  const ticks = [80, 60, 40, 20, 0].map((v) => ({ t: String(v), y: +(CH.YB - v * per).toFixed(1) }));
  const bars = HYD.map((d, i) => {
    const top = +(CH.YB - d.value * per).toFixed(1), l = cx[i] - bw / 2, r = cx[i] + bw / 2;
    // 각진 막대(라운드 없음 — 2026-12-03 사용자 요청)
    return `<path class="nv-bar${d.before ? ' nv-bar--before' : ''}" style="--i:${i}" d="M${l},${CH.YB} V${top} H${r} V${CH.YB} Z"/>
      ${chText('value nv-bar-value', cx[i], +(top - 8).toFixed(1), 'middle', CH.F_VALUE, d.text, ` style="--i:${i}"`)}
      ${chText('label', cx[i], CH.LABEL_Y, 'middle', CH.F_LABEL, d.label)}`;
  }).join('');
  return `${chartFrame({ title: '피부 보습 36.403에서 사용 직후 69.365, 24시간 후 56.229 (A.U.)', unit: 'A.U.', ticks, gridEnd: end })}${bars}</svg>`;
}
const HYD_BAR_CSS = `
  #naver-stage .nv-bar { fill: var(--primitive-bleu, #0077BF);
    animation: nv-grow 900ms var(--pdc-ease, cubic-bezier(0.22,1,0.36,1)) calc(var(--i) * 250ms) both; }
  #naver-stage .nv-bar--before { fill: var(--primitive-ciel, #BBD5FD); }
  #naver-stage .nv-bar-value { opacity: 0; animation: nv-pop 420ms var(--pdc-ease, ease) calc(var(--i) * 250ms + 700ms) both; }
  /* 늘리지 않고 아래에서 위로 드러낸다 */
  @keyframes nv-grow { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0 0 0 0); } }
  @keyframes nv-pop { from { opacity: 0; } to { opacity: 1; } }`;

if (want('hydration-bar')) {
  console.log('hydration-bar');
  const page = await openLive(1280);
  await chartGif(page, hydrationBarSvg(), 640, '07-clinical-24h-hydration.gif', 1700, HYD_BAR_CSS);
  await page.close();
}

// ---------- 2. B/A 비교 GIF 2개 ----------
// 라이브 비교 슬라이더(손잡이 · BEFORE/AFTER 표시 포함)를 복제해 --pdc-compare 값을 옮겨 가며 찍는다
// 51.07%(라이브 시작 위치) 기준 사인 곡선으로 6.5초에 한 바퀴(이음매 없이 반복) — 2026-12-02 4초 → 6.5초(느리게)
const COMPARES = [
  { img: 'thermal-before', file: '05-clinical-now-swelling-thermal.gif' },
  // 붉은기 AFTER 사진 왼쪽 가장자리(18~22%)에 표시용 상처 자국 → 경계선이 25% 안쪽까지만 가게(2026-12-02)
  { img: 'redness-before', file: '06-clinical-now-redness.gif', minLo: 25 },
];

if (want('compare')) {
  console.log('compare');
  const page = await openLive(1280);
  for (const c of COMPARES) {
    const body = await page.evaluate((cls) => {
      const el = document.querySelector(`.pdc-elixir-compare__img--${cls}`).closest('.pdc-elixir-compare');
      return el.outerHTML.replace(/loading="lazy"/g, 'loading="eager"');
    }, c.img);
    const W = 560;
    const html = `<style>#naver-stage section,#naver-stage .pdc-timepoints__panel,#naver-stage .pdc-timepoints__card{background:transparent!important;padding:0!important;margin:0!important;min-height:0!important;border:0!important;box-shadow:none!important;}
      #naver-stage .pdc-elixir-compare{width:${W}px!important;height:${W}px!important;aspect-ratio:1/1!important;max-width:none!important;border-radius:0!important;}</style>
      <div class="pdc pdc--elixir"><section class="pdc-clinical pdc-clinical--timepoints pdc-clinical--sv"><div class="pdc-timepoints__panel">
      <div style="width:${W}px;">${body}</div></div></section></div>`;
    await stage(page, { html, width: W });
    await page.evaluate(() => Promise.all([...document.querySelectorAll('#naver-stage img')].map((i) => i.decode().catch(() => {}))));
    // 스킨의 이미지 등장 효과(서서히 나타남) · 손잡이 전환이 첫 프레임에 걸리면 반복할 때마다 한 프레임 튄다 → 끄고 잠깐 기다린다
    await page.addStyleTag({ content: '#naver-stage *, #naver-stage *::before, #naver-stage *::after { transition: none !important; animation: none !important; } #naver-stage img { opacity: 1 !important; }' });
    await new Promise((r) => setTimeout(r, 500));
    const handle = await page.$('#naver-stage .pdc-elixir-compare');
    // 이동 범위: 자사몰 pdc-elixir.js limits()와 같다 — 사진이 덮지 못하는 가장자리 · BEFORE/AFTER 라벨(8px)을 침범하지 않는 구간
    const [lo, hi] = await page.evaluate(() => {
      const f = document.querySelector('#naver-stage .pdc-elixir-compare');
      const r = f.getBoundingClientRect();
      const pct = (x) => ((x - r.left) / r.width) * 100;
      let lo = pct(f.querySelector('.pdc-elixir-compare__after .pdc-elixir-compare__img').getBoundingClientRect().left);
      let hi = pct(f.querySelector(':scope > .pdc-elixir-compare__img').getBoundingClientRect().right);
      lo = Math.max(0, lo, pct(f.querySelector('.pdc-timepoints__ba--before').getBoundingClientRect().right + 8));
      hi = Math.min(100, hi, pct(f.querySelector('.pdc-timepoints__ba--after').getBoundingClientRect().left - 8));
      return [lo, hi];
    });
    const mid = 51.07, amp = Math.min(mid - Math.max(lo, c.minLo || 0), hi - mid) - 2; // 라이브 시작 위치(51.07%) 기준으로 양쪽 같은 폭
    console.log(`  ${c.file} 범위 ${lo.toFixed(1)}–${hi.toFixed(1)}% → ${(mid - amp).toFixed(1)}–${(mid + amp).toFixed(1)}%`);
    const fps = 15, dur = 6500;
    const times = [];
    for (let t = 0; t < dur; t += 1000 / fps) times.push(t);
    const dir = path.join(TMP, c.file);
    await page.evaluate((mid, amp) => { window.__nv = { mid, amp }; }, mid, amp);
    await frames(page, handle, dir, times, (t) => {
      const v = window.__nv.mid + window.__nv.amp * Math.sin((t / 6500) * Math.PI * 2);
      const box = document.querySelector('#naver-stage .pdc-elixir-compare');
      box.style.setProperty('--pdc-compare', v.toFixed(2) + '%');
      const range = box.querySelector('input[type=range]');
      if (range) range.value = v;
    });
    // 사진이라 프레임마다 바뀌는 띠가 커서 1.5배(840px)로 줄인다 — 표시 폭 560px 기준
    // 프레임 아래 몇 px은 사진이 덮지 못해 바탕이 띠로 보인다 → 아래 20px(2배 기준) 잘라 낸다
    toGif(dir, path.join(OUT, c.file), { fps, width: 840, colors: 256, dither: 'bayer:bayer_scale=3', crop: 'iw:ih-20:0:0' });
  }
  await page.close();
}

// ---------- 2-b. CONCENTRATE 타이틀 GIF ----------
// 자사몰은 스크롤 위치로 MIST → CONCENTRATE 를 바꾼다(pdc-elixir.js initConcentrateSwap) → 같은 식을 시간으로 돌린다
//   progress 0→1 동안 MIST는 흐려지며 사라지고, CONCENTRATE는 progress 0.3부터 선명해진다
//   앞 1.0s MIST 정지 · 1.6s 전환 · 끝 3.0s CONCENTRATE 정지 후 반복
if (want('concentrate-title')) {
  console.log('concentrate-title');
  const page = await openLive(1280);
  const title = await page.evaluate(() => document.querySelector('.pdc-concentrate__title').outerHTML);
  const W = 720;
  const html = `<div class="pdc pdc--elixir"><section class="pdc-concentrate"><div class="pdc-concentrate__copy" style="display:block;">${title.replace('class="pdc-concentrate__title"', 'class="pdc-concentrate__title" style="display:inline-grid;padding:20px 24px;background:#fff;"')}</div></section></div>`;
  await stage(page, { html, width: W, pad: 8 });
  await page.evaluate(() => document.querySelector('#naver-stage .pdc-concentrate__title-swap').classList.add('is-scroll-linked'));
  const handle = await page.$('#naver-stage .pdc-concentrate__title');
  const fps = 20, dir = path.join(TMP, 'concentrate-title');
  await frames(page, handle, dir, timeline(1600, fps, 1000, 3000), (t) => {
    const p = Math.min(1, t / 1600);
    const swap = document.querySelector('#naver-stage .pdc-concentrate__title-swap');
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    swap.style.setProperty('--pdc-mist-progress', e.toFixed(3));
    swap.style.setProperty('--pdc-concentrate-progress', Math.min(1, Math.max(0, (e - 0.3) / 0.7)).toFixed(3));
  });
  toGif(dir, path.join(OUT, '03-concentrate-title.gif'), { fps, colors: 128 });
  await page.close();
}

// ---------- 3. 병 채우기 GIF ----------
// 모션 전달본(handoff/bottle-fill-motion)을 그대로 재생해 찍는다 — 0~4.8s 진행 · 앞 0.4s 빈 병 · 끝 2.5s 정지 후 반복
if (want('bottle')) {
  console.log('bottle');
  const page = await browser.newPage();
  await page.setViewport({ width: 600, height: 1200, deviceScaleFactor: DPR });
  await page.goto('file://' + HANDOFF + '?ui=0', { waitUntil: 'load' });
  await page.evaluate(() => { for (let i = 0; i < 10000; i++) clearInterval(i); });
  // 병 둘레만 찍는다(무대 전체 폭을 찍으면 흰 여백 때문에 GIF가 커진다)
  await page.addStyleTag({ content: '.stage{display:inline-grid!important;padding:16px 20px!important}.bottle{width:200px!important}' });
  await page.evaluate(() => document.fonts.ready);
  const handle = await page.$('.stage');
  const dir = path.join(TMP, 'bottle');
  await frames(page, handle, dir, timeline(4800, 15, 400, 2500), (t) => {
    document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; });
  });
  // 그러데이션이 매 프레임 전체에서 바뀌어 크기가 커진다 → 1.6배(320px 표시 기준 2배 미만) · 15fps · bayer 디더(프레임 간 차이가 적다)
  toGif(dir, path.join(OUT, '15-botanical-bottle-fill.gif'), { fps: 15, width: 384, colors: 128, dither: 'bayer:bayer_scale=4' });
  await page.close();
}

// ---------- 4. 라이브에서 찍는 정지 이미지 ----------
// 움직임 줄이기 상태로 열고(등장 효과 · 영상 없이 마지막 모습), 지연 로딩 이미지를 모두 되돌린 뒤 요소를 제자리에서 찍는다
async function openStatic(width, dpr = DPR) {
  const page = await openLive(width, true, dpr);
  await page.evaluate(async () => {
    document.querySelectorAll('img[ec-data-src]').forEach((img) => { img.src = img.getAttribute('ec-data-src'); img.removeAttribute('ec-data-src'); img.loading = 'eager'; });
    document.querySelectorAll('[data-scroll-reveal]').forEach((el) => el.classList.add('is-revealed'));
    document.querySelectorAll('video').forEach((v) => v.remove());
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
  return page;
}

async function shotSel(page, sel, file, { hide = [], style = '' } = {}) {
  if (hide.length || style) await page.addStyleTag({ content: `${hide.join(',')}${hide.length ? '{visibility:hidden!important}' : ''}${style}` });
  const el = await page.$(sel);
  await el.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await new Promise((r) => setTimeout(r, 400));
  const tmp = path.join(TMP, file.replace(/\.\w+$/, '.png'));
  await el.screenshot({ path: tmp });
  return tmp;
}

// PNG → JPG(사진) 또는 PNG(투명 · 선 그림) · 폭 지정
function save(tmp, file, width) {
  const out = path.join(OUT, file);
  const vf = width ? ['-vf', `scale=${width}:-1:flags=lanczos`] : [];
  if (file.endsWith('.jpg')) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, ...vf, '-q:v', '2', out]);
  else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, ...vf, out]);
  console.log('  IMG', file, Math.round(fs.statSync(out).size / 1024) + 'KB');
}

if (want('live-statics')) {
  console.log('live-statics');
  // 860px 화면에서 상세 영역은 620px 폭 → 3배로 찍어 1860px(네이버 표시 860px의 2배 이상)
  let page = await openStatic(860, 3);
  save(await shotSel(page, '.pdc-elixir-hero', '01-hero.png', { hide: ['.pdc-elixir-hero__link'] }), '01-hero.jpg');
  await page.close();
  page = await openStatic(1280);
  save(await shotSel(page, '.pdc-concentrate__visual', '02-concentrate-photo.png'), '02-concentrate-photo.jpg');
  await page.close();
}

// ---------- 5. Harmony Ratio 구슬 ----------
// 네이버에서는 마우스 올리기 · 터치 팝업이 안 된다 → 팝업 내용은 HTML에 모두 펼치고, 이미지는 두 가지
//   20-harmony-ratio.jpg      PC 격자에서 소개 글을 빼고 구슬 영역만(7개 모두 번호 · 이름이 보이는 PC 배치)
//   20-1 ~ 20-7-harmony-orb-*.png  펼친 성분 목록 앞에 붙일 구슬 아이콘(+ 표시 · 번호 · 이름 없이 구슬만, 투명 배경)
if (want('harmony')) {
  console.log('harmony');
  const page = await openStatic(1280);
  // + 표시는 「누르면 열린다」는 뜻 — 네이버에서는 눌리지 않고 내용은 아래 목록에 펼쳐 두므로 뺀다
  await page.addStyleTag({ content: '.pdc-harmony__intro{visibility:hidden!important}.pdc-harmony__orb::before,.pdc-harmony__orb::after{display:none!important}' });
  const stageEl = await page.$('.pdc-harmony__stage');
  await stageEl.evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await new Promise((r) => setTimeout(r, 600));
  const clip = await page.evaluate(() => {
    const s = document.querySelector('.pdc-harmony__stage').getBoundingClientRect();
    const intro = document.querySelector('.pdc-harmony__intro').getBoundingClientRect();
    const spots = [...document.querySelectorAll('.pdc-harmony__spot')].map((e) => e.getBoundingClientRect());
    const left = Math.min(...spots.map((r) => r.left)) - 24;
    // page.screenshot의 clip은 문서 기준 좌표 → 스크롤 위치를 더한다
    const x = Math.max(intro.right + 8, left);
    return { x: x + window.scrollX, y: s.top + window.scrollY, width: s.right - x, height: s.height };
  });
  const tmp = path.join(TMP, '20-harmony-ratio.png');
  await page.screenshot({ path: tmp, clip });
  save(tmp, '20-harmony-ratio.jpg');

  // 구슬 아이콘: 구슬 크기를 맞추고(큰 구슬 · 작은 구슬 모두 96px) + 표시를 숨긴다
  await page.addStyleTag({ content: `
    .pdc-harmony__orb{width:96px!important;height:96px!important;}
    .pdc-harmony__orb::before,.pdc-harmony__orb::after{display:none!important;}
    .pdc-harmony__rules,.pdc-harmony__no,.pdc-harmony__name{visibility:hidden!important}` });
  const names = await page.$$eval('.pdc-harmony__name', (els) => els.map((e) => e.textContent.trim()));
  const orbs = await page.$$('.pdc-harmony__orb');
  // 8번째는 이름 없는 장식용 유리 구슬 — 성분 7개만
  for (let i = 0; i < names.length; i++) {
    const slug = names[i].toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const file = `20-${i + 1}-harmony-orb-${slug}.png`;
    // 키운 구슬이 옆 칸 구슬과 겹친다 → 이번 구슬만 보이게
    await page.evaluate((n) => document.querySelectorAll('.pdc-harmony__spot').forEach((li, k) => { li.style.visibility = k === n ? 'visible' : 'hidden'; }), i);
    await orbs[i].screenshot({ path: path.join(OUT, file), omitBackground: true });
    console.log('  IMG', file);
  }
  await page.close();
}

// ---------- 6. 로고 · 아이콘(SVG → PNG) · 사진 정리 ----------
// SVG는 스마트스토어에서 표시가 보장되지 않아 PNG(2배)로 바꾼다 · 사진은 표시 폭 860px 기준 2배 이하로 줄인다
const ASSETS = path.resolve(import.meta.dirname, '../../bio-elixir/assets');
const SVGS = [
  { src: 'safety-check.svg', file: '12-safety-check.png', w: 56, h: 56 },
  { src: 'kist-logo.svg', file: '13-kist-logo.png', w: 300, h: 70 },
  { src: 'icon-leaf.svg', file: '16-icon-leaf.png', w: 33, h: 40 },
  { src: 'icon-drop.svg', file: '17-icon-drop.png', w: 30, h: 41 },
  { src: 'icon-flask.svg', file: '18-icon-flask.png', w: 32, h: 41 },
  { src: 'vegan-society-logo.svg', file: '21-vegan-society-logo.png', w: 168, h: 56 },
];

if (want('svgs')) {
  console.log('svgs');
  const page = await browser.newPage();
  for (const g of SVGS) {
    await page.setViewport({ width: g.w, height: g.h, deviceScaleFactor: DPR });
    const svg = fs.readFileSync(path.join(ASSETS, g.src), 'utf8');
    await page.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}img{display:block;width:${g.w}px;height:${g.h}px}</style>
      <img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`);
    await page.evaluate(() => document.images[0].decode());
    await page.screenshot({ path: path.join(OUT, g.file), omitBackground: true, clip: { x: 0, y: 0, width: g.w, height: g.h } });
    console.log('  IMG', g.file);
  }
  await page.close();
}

// ---------- 6-1. 스마트에디터 ONE용 여백 이미지 ----------
// SE ONE은 붙여 넣은 이미지 크기 지정(width 속성 · style)을 무시하고 본문 폭(PC 약 848px · 모바일 약 363px)에 맞춰 늘린다(2026-12-03 S11).
// → 본문 폭(848) 캔버스 가운데에 로고를 원하는 폭으로 놓고 양옆을 투명 여백으로 채운다. 화면 폭이 바뀌어도 비율은 유지된다.
//   표시 폭(PC / 모바일 약): 안전성 체크 120 / 51 · KIST 400 / 171 · 비건 280 / 120
const SE_CANVAS = 848;
// 바탕은 놓일 카드색으로 칠한다 — 에디터가 주소에 ?type=w860을 붙여 JPEG로 바꿔 주므로 투명이 흰색이 된다(2026-12-03 확인)
const SE_PADS = [
  { src: 'safety-check.svg', file: '12-safety-check.png', w: 120, h: 120, bg: '#EBF2FE' },
  { src: 'kist-logo.svg', file: '13-kist-logo.png', w: 400, h: 400 * 70 / 300, bg: '#EBF2FE' },
  { src: 'vegan-society-logo.svg', file: '21-vegan-society-logo.png', w: 280, h: 280 * 56 / 168, bg: '#F7F1A0' },
];

if (want('se-pad')) {
  console.log('se-pad');
  const dir = path.join(OUT, 'se-one');
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage();
  for (const g of SE_PADS) {
    const h = Math.round(g.h);
    await page.setViewport({ width: SE_CANVAS, height: h, deviceScaleFactor: DPR });
    const svg = fs.readFileSync(path.join(ASSETS, g.src), 'utf8');
    await page.setContent(`<!doctype html><style>html,body{margin:0;background:${g.bg}}img{display:block;width:${g.w}px;height:${h}px;margin:0 auto}</style>
      <img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`);
    await page.evaluate(() => document.images[0].decode());
    await page.screenshot({ path: path.join(dir, g.file), clip: { x: 0, y: 0, width: SE_CANVAS, height: h } });
    console.log('  IMG se-one/' + g.file);
  }
  await page.close();
}

function ff(args) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args]); }

if (want('photos')) {
  console.log('photos');
  // 피뿌리풀 초원: PC 사진 그대로 1720px. 자사몰은 하늘 위에 글을 얹었지만 네이버는 글을 사진 위 남색 띠(HTML)로 올린다
  ff(['-i', path.join(ASSETS, 'plant-origin-field-desktop.jpg'), '-vf', 'scale=1720:-1:flags=lanczos', '-q:v', '3', path.join(OUT, '14-origin-field.jpg')]);
  // Whereable Beauty 4장면: 2:3 원본 → 4:5 가운데 자르기(1080×1350) — 한 장씩 세로로 쌓을 때 너무 길지 않게
  const RITUAL = [['ritual-morning-0405.jpg', '22-ritual-morning.jpg'], ['ritual-work-0420.jpg', '23-ritual-work.jpg'], ['ritual-active-0435.jpg', '24-ritual-active.jpg'], ['ritual-travel-0398.jpg', '25-ritual-travel.jpg']];
  for (const [src, file] of RITUAL) ff(['-i', path.join(ASSETS, src), '-vf', 'crop=1300:1625,scale=1080:-1:flags=lanczos', '-q:v', '3', path.join(OUT, file)]);
  // 사용법: 2:3 원본 그대로(가로 1024) JPG
  ff(['-i', path.join(ASSETS, 'how-to-use.png'), '-q:v', '3', path.join(OUT, '26-how-to-use.jpg')]);
  // 업로드 전 원본 PNG/JPG 크기 확인용
  for (const f of ['14-origin-field.jpg', ...RITUAL.map((r) => r[1]), '26-how-to-use.jpg']) console.log('  IMG', f, Math.round(fs.statSync(path.join(OUT, f)).size / 1024) + 'KB');
}

// LTVE 4단계: 자사몰 PC는 가로 4장 → 네이버(860px · 모바일)에서는 2×2로 다시 배치해 찍는다
if (want('ltve')) {
  console.log('ltve');
  const page = await openStatic(1280);
  save(await shotSel(page, '.pdc-ltve__steps', '19-ltve-steps.png', {
    style: '.pdc-ltve__steps{display:grid!important;grid-template-columns:repeat(2,1fr)!important;gap:16px!important;width:800px!important;max-width:none!important;margin:0!important;background:#fff;}.pdc-ltve__step{aspect-ratio:1/1!important;height:auto!important;}.pdc-ltve__step .pdc-ltve__num{font-size:34px!important;line-height:1.2!important;}.pdc-ltve__step strong,.pdc-ltve__step strong *{font-size:46px!important;line-height:1.25!important;}',
  }), '19-ltve-steps.jpg');
  await page.close();
}

// LTVE 4단계 SE ONE 판: 이미지가 본문 폭(PC 848)으로 늘어나 글이 커진다 → 글만 줄여 se-one/에(2026-12-04)
//   설계 800 · 번호 24 · 단계 32 → PC 약 26 · 34px, 모바일 약 11 · 15px
if (want('se-ltve')) {
  console.log('se-ltve');
  const page = await openStatic(1280);
  // 영문은 굵기 한 단계 낮춤(2026-12-04, 디자인 우선판 영문 라벨 규칙과 같게) — 단계 글 안 영문 덩어리만 span으로 감싸 -100
  await page.evaluate(() => {
    document.querySelectorAll('.pdc-ltve__step strong').forEach((s) => {
      const w = parseInt(getComputedStyle(s).fontWeight, 10);
      const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
      const nodes = []; for (let n; (n = walker.nextNode());) nodes.push(n);
      nodes.forEach((n) => {
        if (!/[A-Za-z]/.test(n.data)) return;
        const html = n.data.replace(/[A-Za-z][A-Za-z0-9 .'&™-]*[A-Za-z0-9™]|[A-Za-z]/g, (m) => `<span style="font-weight:${w - 100}">${m}</span>`);
        const t = document.createElement('template'); t.innerHTML = html; n.replaceWith(t.content);
      });
    });
  });
  save(await shotSel(page, '.pdc-ltve__steps', 'se-ltve.png', {
    style: '.pdc-ltve__steps{display:grid!important;grid-template-columns:repeat(2,1fr)!important;gap:16px!important;width:800px!important;max-width:none!important;margin:0!important;background:#fff;}.pdc-ltve__step{aspect-ratio:1/1!important;height:auto!important;}.pdc-ltve__step .pdc-ltve__num{font-size:24px!important;line-height:1.2!important;}.pdc-ltve__step strong,.pdc-ltve__step strong *{font-size:32px!important;line-height:1.25!important;}',
  }), 'se-one/19-ltve-steps.jpg');
  await page.close();
}

// 시각 구역 통이미지(SE ONE 1번안, 2026-12-04): 분위기 구역은 자사몰 모바일 배치 그대로 이미지로, 정보 구역(임상 · 함량 · 성분 · 사용법 · FAQ)은 텍스트로
//   폭 480(모바일 배치) · 3배 → 1440px. 표시: 모바일 약 0.76배 · PC 약 1.8배
const SE_SECTIONS = [
  ['.pdc-concentrate', 'sec-concentrate.jpg'],
  ['.pdc-origin', 'sec-origin.jpg'],
  ['.pdc-ltve', 'sec-ltve.jpg'],
  ['.pdc-ritual', 'sec-ritual.jpg'],
];
if (want('se-sections')) {
  console.log('se-sections');
  const page = await openStatic(480, 3);
  // 고정 바(목차 · 구매 · 떠 있는 버튼) · 링크 · 버튼은 숨기고, Ritual 가로 넘김은 2×2로, LTVE 「LEARN ABOUT」은 펼쳐서 찍는다
  await page.addStyleTag({ content: `
    .toc-bar, .product-actions, .floating-stack, .pdc-timepoints__nav, header.header { display:none!important; }
    .pdc__section a[class*="link"], .pdc__section [class*="cta"], .pdc-ritual__dots { display:none!important; }
    .pdc-ritual__carousel { overflow:visible!important; padding:0 20px!important; }
    .pdc-ritual__list { display:grid!important; grid-template-columns:1fr 1fr!important; gap:12px!important; transform:none!important; overflow:visible!important; padding:0!important; margin:0!important; }
    .pdc-ritual__item { width:auto!important; min-width:0!important; flex:none!important; margin:0!important; opacity:1!important; transform:none!important; }
    .pdc-disclosure__summary { pointer-events:none; }
  ` });
  await page.evaluate(() => document.querySelectorAll('.pdc-ltve__more').forEach((d) => { d.open = true; }));
  for (const [sel, file] of SE_SECTIONS.filter(([, f]) => !process.env.SE_ONLY || process.env.SE_ONLY.split(',').includes(f))) {
    save(await shotSel(page, sel, file.replace('.jpg', '.png')), 'se-one/' + file);
  }
  await page.close();
}

// ---------- 7. Hero 영상(글 · 금박 합성) ----------
// 스마트스토어에서 video 태그가 된다(0단계 T12, 2026-12-02) → Hero를 영상으로
//   배경: 자사몰 Hero 영상(4K · 4.42s · 24fps)을 860px 화면 Hero와 같게 세로로 자른다(object-fit: cover 계산 그대로)
//   글: 라이브 Hero에서 배경을 빼고 글 층만 투명 PNG로 프레임마다 찍는다 — 반투명 그림자 · 글자 가장자리가 그대로 남는다
//   금박(pdc-elixir-shine 8s)은 영상 2바퀴(8.83s)에 한 바퀴 돌게 맞춰 이음매 없이 반복
//   결과: bio-elixir/naver/video/01-hero-loop.mp4 (H.264 · 소리 없음 · faststart) + 포스터는 images/01-hero.jpg
const HERO_SRC = 'https://smvt.b-cdn.net/BIO-ELIXIR_hero_loop_4k.mp4';
const VIDEO_OUT = path.resolve(import.meta.dirname, '../../bio-elixir/naver/video');

if (want('hero-video')) {
  console.log('hero-video');
  fs.mkdirSync(VIDEO_OUT, { recursive: true });
  const src = path.join(TMP, 'hero_4k.mp4');
  execFileSync('curl', ['-s', '-o', src, HERO_SRC]);
  const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-count_frames', '-show_entries', 'stream=nb_read_frames,width,height', '-of', 'csv=p=0', src]).toString().trim().split(',');
  const [vw, vh, nb] = probe.map(Number);
  // ZOOM: 네이버는 상세 폭(860px)을 넘지 못해 병이 작다 → 영상만 키운다(글 크기 · 자리는 그대로). 기준점(AX, AY)은 병 가운데쯤 — 병이 위 글과 겹치지 않게
  const LOOPS = 2, FPS = 24, frames = nb * LOOPS, SCALE = 2, ZOOM = Number(process.env.HERO_ZOOM || 1.25), AX = 0.5, AY = Number(process.env.HERO_AY || 0.45);
  // TEXT_DY: 글 층을 아래로 내리는 양(CSS px) — 2026-12-03 Hero 글 위 여백 요청 · 뚜껑과 겹치지 않게 AY도 0.55 → 0.45
  const TEXT_DY = Number(process.env.HERO_TEXT_DY || 24);
  // 1배일 때 잰 값: 글 층 5.9~24.1% · 병 뚜껑 가장 높이 34.5% · 병 바닥 가장 낮게 80% → 1.25배 · 기준 55%면 뚜껑 29.4%(글과 띄움) · 바닥 86%

  const page = await openLive(860, false, SCALE);
  await page.evaluate(() => document.querySelectorAll('[data-scroll-reveal]').forEach((el) => el.classList.add('is-revealed')));
  const hero = await page.$('.pdc-elixir-hero');
  await hero.evaluate((e) => e.scrollIntoView({ block: 'start' }));
  // 배경 자르기 값: 포스터 img의 object-fit: cover 계산을 영상에 그대로 쓴다
  const geo = await page.evaluate(() => {
    const h = document.querySelector('.pdc-elixir-hero').getBoundingClientRect();
    const img = document.querySelector('.pdc-elixir-hero__bg');
    const r = img.getBoundingClientRect();
    const pos = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    return { W: h.width, H: h.height, iw: r.width, ih: r.height, ix: r.left - h.left, iy: r.top - h.top, px: pos[0], py: pos[1] };
  });
  console.log('  hero', geo);
  // 글 층만: 배경 사진 · 영상 · 버튼 숨기고 바탕 투명
  // Hero를 감싼 요소들(상품 상세 틀)의 흰 바탕까지 투명하게 — 안 그러면 글 층이 흰 바탕째 찍혀 영상을 덮는다
  await page.evaluate(() => { for (let el = document.querySelector('.pdc-elixir-hero'); el; el = el.parentElement) el.style.setProperty('background', 'transparent', 'important'); });
  await page.addStyleTag({ content: `
    html, body, .pdc, .pdc-elixir-hero { background: transparent !important; }
    .pdc-elixir-hero picture, .pdc-elixir-hero__bg, .pdc-elixir-hero video, .pdc-elixir-hero__link { visibility: hidden !important; }
    .pdc-elixir-hero::before, .pdc-elixir-hero::after { display: none !important; }` });
  await new Promise((r) => setTimeout(r, 1200));
  const dir = path.join(TMP, 'hero-text');
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < frames; i++) {
    await page.evaluate((k, n) => {
      document.querySelectorAll('.pdc-elixir-hero *').forEach((el) => el.getAnimations().forEach((a) => {
        a.pause();
        const name = a.animationName || '';
        if (name.includes('shine')) a.currentTime = (k / n) * 8000; // 금박: 전체 길이에 한 바퀴
        else a.currentTime = 100000; // 등장 효과는 끝난 상태
      }));
    }, i, frames);
    await hero.screenshot({ path: path.join(dir, `t${String(i).padStart(4, '0')}.png`), omitBackground: true });
  }
  await page.close();

  // 영상: cover 크기로 키운 뒤 Hero 박스만큼 자르기 → 글 층 얹기
  const W = Math.round(geo.W * SCALE / 2) * 2, H = Math.round(geo.H * SCALE / 2) * 2;
  // object-fit: cover — 영상 비율을 지키며 Hero 박스를 덮는 크기 · object-position(px, py)만큼 넘치는 부분을 나눠 자른다
  //   (img 요소의 박스는 Hero 박스와 같아서 그 크기를 그대로 쓰면 영상이 찌그러진다)
  const cover = Math.max(W / vw, H / vh);
  const bw = vw * cover, bh = vh * cover;
  const bx = (bw - W) * geo.px, by = (bh - H) * geo.py; // 덮는 크기에서 잘라 낼 왼쪽 · 위 위치
  const sw = Math.round(bw * ZOOM / 2) * 2, sh = Math.round(bh * ZOOM / 2) * 2;
  // 기준점(AX·W, AY·H)이 확대 전후 같은 자리에 오도록 자르는 위치를 옮긴다
  const cx = Math.round((bx + AX * W) * ZOOM - AX * W), cy = Math.round((by + AY * H) * ZOOM - AY * H);
  const out = path.join(VIDEO_OUT, '01-hero-loop.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-stream_loop', String(LOOPS - 1), '-i', src, '-framerate', String(FPS), '-i', path.join(dir, 't%04d.png'),
    '-filter_complex', `[0:v]scale=${sw}:${sh}:flags=lanczos,crop=${W}:${H}:${cx}:${cy},setsar=1[bg];[1:v]scale=${W}:${H}[fg];[bg][fg]overlay=0:${TEXT_DY * SCALE}:shortest=1,format=yuv420p[v]`,
    '-map', '[v]', '-an', '-frames:v', String(frames), '-c:v', 'libx264', '-profile:v', 'high', '-crf', '24', '-preset', 'slow', '-movflags', '+faststart', out]);
  console.log('  VIDEO', path.basename(out), `${W}×${H}`, Math.round(fs.statSync(out).size / 1024) + 'KB', (frames / FPS).toFixed(2) + 's');
}

// Hero 정지판(2026-12-04): Hero GIF(약 19MB)가 무거워 한 장짜리 JPG도 — 하이브리드 맨 위에 GIF 대신 쓸 수 있게
//   hero-video와 같은 자르기(ZOOM · AY · TEXT_DY)로 4K 원본의 한 장면을 배경으로, 글 층은 860px 그대로 다시 찍어 얹는다(영상 압축을 거치지 않아 글이 선명)
//   글이 하늘색 바탕에 묻혀 → 글 뒤 위쪽만 남색 그러데이션으로 어둡게(글자 그림자는 쓰지 않음 — 사용자 선호, 2026-12-04) · BIO ELIXIR는 흰색 + 옅은 금색 그러데이션
//   결과: images/se-one/design/00-hero-still.jpg (폭 1720 — HERO_W로 바꿈)
if (want('hero-still')) {
  console.log('hero-still');
  const src = path.join(TMP, 'hero_4k.mp4');
  execFileSync('curl', ['-s', '-o', src, HERO_SRC]);
  const [vw, vh] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src]).toString().trim().split(',').map(Number);
  const T = Number(process.env.HERO_T || 2.0), SHINE = Number(process.env.HERO_SHINE || 0.8);
  const ZOOM = Number(process.env.HERO_ZOOM || 1.25), AX = 0.5, AY = Number(process.env.HERO_AY || 0.45), TEXT_DY = Number(process.env.HERO_TEXT_DY || 24);
  const page = await openLive(860, false, 1);
  await page.evaluate(() => document.querySelectorAll('[data-scroll-reveal]').forEach((el) => el.classList.add('is-revealed')));
  const hero = await page.$('.pdc-elixir-hero');
  await hero.evaluate((e) => e.scrollIntoView({ block: 'start' }));
  const geo = await page.evaluate(() => {
    const h = document.querySelector('.pdc-elixir-hero').getBoundingClientRect();
    const img = document.querySelector('.pdc-elixir-hero__bg');
    const pos = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    return { W: h.width, H: h.height, px: pos[0], py: pos[1] };
  });
  // Hero 박스(약 620px)를 결과 폭에 맞춰 찍는다 — 배율 K. 2026-12-04 사용자 「GIF 빼고 x2」 → 1720(HERO_W=860이면 예전 크기)
  const K = Number(process.env.HERO_W || 1720) / geo.W;
  await page.setViewport({ width: 860, height: 1200, deviceScaleFactor: K });
  await hero.evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => { for (let el = document.querySelector('.pdc-elixir-hero'); el; el = el.parentElement) el.style.setProperty('background', 'transparent', 'important'); });
  await page.addStyleTag({ content: `
    html, body, .pdc, .pdc-elixir-hero { background: transparent !important; }
    .pdc-elixir-hero picture, .pdc-elixir-hero__bg, .pdc-elixir-hero video, .pdc-elixir-hero__link { visibility: hidden !important; }
    .pdc-elixir-hero::before, .pdc-elixir-hero::after { display: none !important; }` });
  // 금박 글자(BIO ELIXIR)는 금색보다 흰색 쪽으로(2026-12-04 사용자) — 흰색에서 옅은 금색으로 넓게 퍼지는 그러데이션
  await page.evaluate(() => {
    document.querySelectorAll('.pdc-elixir-hero *').forEach((el) => {
      const cs = getComputedStyle(el);
      if ((cs.webkitBackgroundClip || cs.backgroundClip) === 'text') {
        el.style.setProperty('background', 'linear-gradient(100deg,#FFFDF7 0%,#F8E6BC 22%,#F2DCA8 50%,#F8E6BC 78%,#FFFDF7 100%)', 'important');
        el.style.setProperty('-webkit-background-clip', 'text', 'important');
        el.style.setProperty('background-clip', 'text', 'important');
        el.style.setProperty('-webkit-text-fill-color', 'transparent', 'important');
        el.style.setProperty('animation', 'none', 'important');
      }
    });
  });
  await new Promise((r) => setTimeout(r, 1200));
  await page.evaluate((shine) => {
    document.querySelectorAll('.pdc-elixir-hero *').forEach((el) => el.getAnimations().forEach((a) => {
      a.pause();
      a.currentTime = (a.animationName || '').includes('shine') ? shine * 8000 : 100000;
    }));
  }, SHINE);
  const text = path.join(TMP, 'hero-still-text.png');
  await hero.screenshot({ path: text, omitBackground: true });
  await page.close();
  const { width: W, height: H } = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'json', text]).toString().match(/"width": (\d+)[\s\S]*"height": (\d+)/).slice(1).map(Number).reduce((o, v, i) => Object.assign(o, [{ width: v }, { height: v }][i]), {});
  const cover = Math.max(W / vw, H / vh);
  const bw = vw * cover, bh = vh * cover, bx = (bw - W) * geo.px, by = (bh - H) * geo.py;
  const sw = Math.round(bw * ZOOM / 2) * 2, sh = Math.round(bh * ZOOM / 2) * 2;
  const cx = Math.round((bx + AX * W) * ZOOM - AX * W), cy = Math.round((by + AY * H) * ZOOM - AY * H);
  // 위쪽 그러데이션: 글 층이 있는 위 40%만 남색(빨강 -52% · 초록 -42% · 파랑 -24% → 0) — 「텍스트가 잘 보이는 쪽으로」
  const grad = `geq=r='r(X,Y)*(1-0.52*max(0,1-Y/(H*0.40)))':g='g(X,Y)*(1-0.42*max(0,1-Y/(H*0.40)))':b='b(X,Y)*(1-0.24*max(0,1-Y/(H*0.40)))'`;
  const out = path.join(OUT, 'se-one/design/00-hero-still.jpg');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(T), '-i', src, '-i', text,
    '-filter_complex', `[0:v]scale=${sw}:${sh}:flags=lanczos,crop=${W}:${H}:${cx}:${cy},setsar=1,format=rgb24,${grad}[bg];[bg][1:v]overlay=0:${Math.round(TEXT_DY * K)}`,
    '-frames:v', '1', '-q:v', '1', out]);
  console.log('  IMG se-one/design/00-hero-still.jpg', `${W}×${H}`, Math.round(fs.statSync(out).size / 1024) + 'KB');
}

// ---------- 9. 스마트에디터 ONE용 모바일 이미지(하이브리드) ----------
// SE ONE은 이미지 나란히 · 크기 지정 · 사진 위 글을 못 한다(2026-12-03 S10 · S11) → 배치가 내용인 부분만 이미지로.
// 설계 폭 400px(모바일 본문 약 363px에 가깝게) · 4배(1600px)로 찍는다 — 이미지 안 글자는 휴대폰에서 원래 크기의 약 0.9배, PC에서는 약 2.1배.
// 여백 GIF(03 · 15)는 본문 폭에 맞춰 늘어나므로 양옆 흰 여백으로 표시 폭을 줄인다.
const SE_W = 400;
const dataUri = (file) => {
  const ext = path.extname(file).slice(1).replace('jpg', 'jpeg').replace('svg', 'svg+xml');
  return `data:image/${ext};base64,${fs.readFileSync(file).toString('base64')}`;
};
const img = (f) => dataUri(path.join(OUT, f));
const svgImg = (f) => dataUri(path.join(ASSETS, f));
const SE_FONT = "font-family:'Pretendard','Apple SD Gothic Neo',sans-serif;color:#0077BF;letter-spacing:-0.01em;word-break:keep-all;";

const SE_IMAGES = [
  {
    // Ritual 4장 2×2 — 사진만(2026-12-04: 사진 위 라벨은 PC에서 약 2배로 커지고, 아래 2×2 글과 겹쳐 뺌)
    file: 'ritual-2x2.jpg',
    html: () => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#fff;">${[
      '22-ritual-morning.jpg', '23-ritual-work.jpg', '24-ritual-active.jpg', '25-ritual-travel.jpg',
    ].map((f) => `<img src="${img(f)}" style="display:block;width:100%;height:auto;border-radius:8px;">`).join('')}</div>`,
  },
  {
    // 아이콘 3개만(2026-12-04: 글은 상세에서 3칸 텍스트 표로) — 설계 폭 600 → PC 약 1.4배 · 모바일 약 0.6배(아이콘 약 70 · 30px)
    // 칸 3개를 같은 폭으로 둬서 아래 3칸 표의 칸 가운데와 아이콘이 맞는다
    file: 'icons-row.png',
    w: 600,
    html: () => `<div style="display:grid;grid-template-columns:repeat(3,1fr);background:#fff;padding:8px 0;">${[
      ['icon-leaf.svg', 33], ['icon-drop.svg', 30], ['icon-flask.svg', 32],
    ].map(([s, w]) => `<div><img src="${svgImg(s)}" style="display:block;width:${w * 1.2}px;height:${41 * 1.2}px;margin:0 auto;"></div>`).join('')}</div>`,
  },
  {
    // STECHA — 남색 바탕 · 사진 하늘 위에 글(HTML 버전과 같은 배치)
    file: 'stecha.jpg',
    html: () => `<div style="${SE_FONT}display:grid;background:#0F1E39;color:#ffffff;text-align:center;">
      <div style="grid-area:1/1;z-index:1;padding:48px 20px 380px;">
        <p style="margin:0;font-size:26px;line-height:1.3;font-weight:700;">STECHA™</p>
        <p style="margin:0 0 24px;font-size:16px;">FROM STELLERA</p>
        <p style="margin:0 0 20px;font-size:16px;line-height:1.7;">척박한 환경에서 살아남은 몽골 약용식물,<br><em>Stellera chamaejasme.</em></p>
        <p style="margin:0;font-size:16px;line-height:1.7;">오래전부터 피부를 돌보는 데 활용되어 온 약용식물을<br>바이오 피부과학으로 다시 발견했습니다.</p>
      </div>
      <img src="${img('14-origin-field.jpg')}" style="grid-area:1/1;display:block;width:100%;height:100%;object-fit:cover;object-position:28% 100%;"></div>`,
  },
];
// 여백 GIF: [원본, 결과, 본문 폭 대비 표시 비율] — 03 타이틀 PC 약 636 · 모바일 272px, 15 용기 PC 약 280 · 모바일 120px
// 임상 GIF(그래프 · B/A 사진): 흰 바탕 상세(2026-12-04 타사 참고 개편) → images/ 원본(흰 바탕)에 흰 여백, 본문 폭의 75%(PC 약 636 · 모바일 약 272px)
// (이전: 연하늘 카드 안 70% · se-one/src/ 카드색 원본 — 카드를 없애며 안 씀 → 2026-12-04 컬러 블록으로 다시 카드색)
const SE_CARD_GIF = 0.75;
const SE_PAD_GIFS = [
  ['03-concentrate-title.gif', '03-concentrate-title.gif', 0.75],
  ['15-botanical-bottle-fill.gif', '15-botanical-bottle-fill.gif', 0.33],
  // 2026-12-04 원에디터판 임상이 컬러 블록(#EBF2FE)이 됨 → 그래프는 카드색 바탕판(se-one/src, --se charts), 사진은 원본 · 여백도 카드색
  ...['04-clinical-now-temperature.gif', '07-clinical-24h-hydration.gif', '08-clinical-4w-skin-aging-index.gif',
    '09-clinical-4w-elasticity.gif', '10-clinical-4w-eye-wrinkle.gif', '11-clinical-4w-skin-texture.gif']
    .map((f) => ['se-one/src/' + f, f, SE_CARD_GIF, '0xEBF2FE']),
  ...['05-clinical-now-swelling-thermal.gif', '06-clinical-now-redness.gif'].map((f) => [f, f, SE_CARD_GIF, '0xEBF2FE']),
];

if (want('se-images')) {
  console.log('se-images');
  const dir = path.join(OUT, 'se-one');
  fs.mkdirSync(dir, { recursive: true });
  const page = await openLive(1280, true, 4);
  for (const g of SE_IMAGES.filter((g) => !process.env.SE_ONLY || process.env.SE_ONLY.split(',').includes(g.file))) {
    const el = await stage(page, { html: g.html(), width: g.w || SE_W });
    await page.evaluate(() => Promise.all([...document.querySelectorAll('#naver-stage img')].map((i) => i.decode().catch(() => {}))));
    const out = path.join(dir, g.file);
    await el.screenshot({ path: out, ...(g.file.endsWith('.jpg') ? { type: 'jpeg', quality: 88 } : {}) });
    console.log('  IMG se-one/' + g.file);
  }
  await page.close();
  for (const [src, file, ratio, color = 'white'] of SE_PAD_GIFS.filter(([, f]) => !process.env.SE_ONLY || process.env.SE_ONLY.split(',').includes(f))) {
    const out = path.join(dir, file);
    ff(['-i', path.join(OUT, src), '-vf',
      `pad=ceil(iw/${ratio}/2)*2:ih:(ow-iw)/2:0:${color},split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=diff_mode=rectangle`,
      '-loop', '0', out]);
    console.log('  GIF se-one/' + file, Math.round(fs.statSync(out).size / 1024) + 'KB');
  }
}

await browser.close();
console.log('done →', OUT);
