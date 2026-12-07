// SE ONE 디자인 우선판 1단계 — 반응형 원본(bio-elixir-naver.html)을 모바일 배치로 열어 찍는다(2026-12-04)
//   폭 480 · 약 1.79배(결과 860px). Hero 영상(에디터 「동영상」으로 따로 올림)과 FAQ(아래 텍스트 블록)는 뺀다.
//   자르는 곳은 한 가지 색으로만 된 줄(흰색 또는 임상 띠 연하늘) — se-design.py
//     (2026-12-07 자사몰처럼 연하늘 띠 + 흰 카드로 되돌림. 예전에는 흰 줄에서만 자르려고 띠 · 카드 색을 뒤집어 찍었다.
//      SE ONE은 이미지 사이에 간격을 거의 넣지 않으므로(2026-12-04 PC 캡처) 띠 안 연하늘 줄에서 잘라도 이어 보인다)
//   Harmony 성분 구슬: 원 밖에 구워진 그림자가 네모로 잘려 보여 그림자 지운 판(images/se-one/orbs, se-design.py --orbs)으로
//   How to Use 01~03: 자사몰처럼 2.5초마다 한 단계씩 크림색으로 — 세 상태를 찍어 GIF(images/se-one/how-to-steps.gif)로 만들어 그 자리에 넣는다
//   GIF는 숨기고 찍는다 — 2단계(se-design.py)가 GIF를 제자리에 겹쳐 움직이는 카드 GIF로 만든다
//   결과: /tmp 아래 작업 폴더에 tile-NN.png(세로 조각) · layout.json(GIF 자리 · 카드 · 글 위치)
//   실행: node tools/naver-elixir/se-design-capture.mjs → 마지막 줄에 작업 폴더 경로
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(path.join(import.meta.dirname, '../pdc-compare/package.json'));
const puppeteer = require('puppeteer-core');

const SRC = path.resolve(import.meta.dirname, '../../bio-elixir/naver/bio-elixir-naver.html');
const W = 480;
// 결과 폭: 기본 1720(x2, 2026-12-04 사용자 「GIF 빼고 x2」) — JPG 조각은 이 폭 그대로, GIF 카드는 se-design.py가 860으로 줄여 만든다
//   SE_SCALE=1이면 860(네이버 표시 폭 ?type=w860과 같음 — 예전 방식)
const SCALE = Number(process.env.SE_SCALE || 2);
// SE_SECTIONS=1: 원에디터판(2번) 구역 통이미지 sec-*를 이 원본(하이브리드와 같은 줄바꿈 · 자간 · 영문 굵기)에서 3배(1440px)로 찍는다(2026-12-04)
const SECTIONS = !!process.env.SE_SECTIONS;
const DPR = SECTIONS ? 3 : (860 * SCALE) / 480;
const TILE = 1992; // 조각 높이(css px) — 24의 배수라 ×43/24 · ×43/12(=860 · 1720/480)가 정수(이어 붙일 때 어긋남 없음)
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'se-design-'));

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--allow-file-access-from-files'],
});
const page = await browser.newPage();
await page.setViewport({ width: W, height: 1000, deviceScaleFactor: DPR });
await page.goto('file://' + SRC, { waitUntil: 'networkidle0' });

// 그래프 GIF 좌우 그림 범위(se-design.py --bounds)
const GRAPHS = ['04-clinical-now-temperature', '07-clinical-24h-hydration', '08-clinical-4w-skin-aging-index', '09-clinical-4w-elasticity', '10-clinical-4w-eye-wrinkle', '11-clinical-4w-skin-texture'].map((n) => `images/${n}.gif`);
const BOUNDS = JSON.parse(execFileSync('python3', [path.join(import.meta.dirname, 'se-design.py'), '--bounds', ...GRAPHS]).toString());

// 1) 준비: 뺄 것 · 바꿀 것 · 굵기 조정
await page.evaluate(async (BOUNDS) => {
  document.body.style.margin = '0';
  const root = document.querySelector('body > div');
  root.style.maxWidth = 'none';
  root.querySelector('video')?.remove();
  // FAQ 구역(마지막 블록)은 텍스트로 넣으므로 뺀다
  const blocks = [...root.children].filter((e) => e.tagName === 'DIV');
  const faq = blocks.find((b) => /^\s*FAQ\s*$/.test(b.querySelector('p')?.textContent || ''));
  faq?.remove();
  // 임상 띠: 자사몰처럼 연하늘 바탕 + 흰 카드 그대로 찍는다(2026-12-07). 그래프 GIF도 흰 바탕 원본(images/)
  const band = blocks.find((b) => b.style.background.replace(/\s/g, '') === 'rgb(235,242,254)' && b.querySelector('img[src$=".gif"]'));
  if (band) {
    // 그래프 좌우 빈 여백을 잘라 카드 글 여백에 맞춤(2026-12-04): GIF를 그림 범위 [L, R]이 박스 폭이 되게 키우고 넘치는 부분은 감춤
    band.querySelectorAll('img').forEach((i) => {
      const b = BOUNDS[i.getAttribute('src')];
      if (!b) return;
      const span = b.R - b.L + 1;
      const wrap = document.createElement('div');
      wrap.style.overflow = 'hidden';
      i.replaceWith(wrap); wrap.appendChild(i);
      i.style.width = `${(b.W / span) * 100}%`;
      i.style.maxWidth = 'none';
      i.style.marginLeft = `${(-b.L / span) * 100}%`;
    });
  }
  // Harmony 성분 구슬 — 그림자 지운 판(2026-12-07)
  root.querySelectorAll('img[src*="-harmony-orb-"]').forEach((i) => i.setAttribute('src', i.getAttribute('src').replace('images/', 'images/se-one/orbs/')));
  // 굵기를 직접 준 글(600 · 700) 안의 <strong>(SE ONE용)은 bolder로 900이 된다 → 부모 굵기 그대로(2026-12-04 「01 · Apply」 너무 굵음)
  root.querySelectorAll('strong').forEach((s) => {
    if (s.parentElement.style.fontWeight) s.style.fontWeight = 'inherit';
  });
  // 영문 라벨 굵기 한 단계 낮춤(2026-12-04 사용자 요청 「상세 전체 영문 라벨」): 한글 없이 영문만 있는 글 덩어리 중 600 이상 → -100
  const TXT = 'p, span, strong, b, th, td';
  const eng = (e) => /[A-Za-z]/.test(e.textContent) && !/[가-힣]/.test(e.textContent);
  root.querySelectorAll(TXT).forEach((e) => {
    const up = e.parentElement.closest(TXT);
    if (!eng(e) || (up && root.contains(up) && eng(up))) return; // 가장 바깥 덩어리만
    const w = parseInt(getComputedStyle(e).fontWeight, 10);
    if (w >= 600) {
      e.style.fontWeight = String(w - 100);
      e.querySelectorAll('*').forEach((c) => { c.style.fontWeight = 'inherit'; });
    }
  });
  // LTVE 4단계: 글이 큰 자사몰판(번호 34 · 단계 46) 대신 글 줄인 SE판(24 · 32, 영문 굵기 -100 — capture.mjs se-ltve)
  root.querySelectorAll('img[src="images/19-ltve-steps.jpg"]').forEach((i) => i.setAttribute('src', 'images/se-one/19-ltve-steps.jpg'));
  await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
  await document.fonts.ready;
}, BOUNDS);

// How to Use 단계 GIF(2026-12-07): 01 · 02 · 03 칸을 하나씩 크림색(#F7F1A0)으로, 나머지는 연회색(#F7F7F7) — 자사몰 data-pdc-steps-autoplay 2500ms ·
//   준비(굵기 조정)가 끝난 뒤 찍어야 본문 조각과 글 굵기가 같다. 배경색 전환 약 0.3초. 세 상태를 찍어 xfade로 잇고 처음 상태로 돌아와 반복. 폭은 GIF 카드와 같은 배율(848/480)로 줄여 둔다
const STEPS_GIF = path.join(path.dirname(SRC), 'images/se-one/how-to-steps.gif');
if (!SECTIONS && !process.env.FIGMA_HTML) {
  const has = await page.evaluate(() => {
    const first = [...document.querySelectorAll('strong')].find((e) => e.textContent.trim() === '01 · Apply');
    const col = first?.closest('div[style*="flex:1 1 300px"]');
    if (!col) return false;
    col.id = 'se-steps';
    return true;
  });
  if (has) {
    const shots = [];
    for (let k = 0; k < 3; k++) {
      await page.evaluate((k) => {
        [...document.getElementById('se-steps').children].forEach((c, i) => { c.style.background = i === k ? '#F7F1A0' : '#F7F7F7'; });
      }, k);
      const png = path.join(OUT, `steps-${k}.png`);
      await (await page.$('#se-steps')).screenshot({ path: png });
      shots.push(png);
    }
    const HOLD = 2.5, FADE = 0.3;
    const ins = [...shots, shots[0]].flatMap((f, i) => ['-loop', '1', '-t', String(i === 3 ? FADE : HOLD + FADE), '-i', f]);
    const w = Math.round((await page.evaluate(() => document.getElementById('se-steps').getBoundingClientRect().width)) * 848 / 480);
    const fc = `[0][1]xfade=transition=fade:duration=${FADE}:offset=${HOLD}[a];[a][2]xfade=transition=fade:duration=${FADE}:offset=${HOLD * 2}[b];` +
      `[b][3]xfade=transition=fade:duration=${FADE}:offset=${HOLD * 3},fps=10,scale=${w}:-1:flags=lanczos,split[x][y];[x]palettegen=stats_mode=full[p];[y][p]paletteuse=dither=none`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...ins, '-filter_complex', fc, '-loop', '0', STEPS_GIF]);
    console.log(`  GIF se-one/how-to-steps.gif ${Math.round(fs.statSync(STEPS_GIF).size / 1024)}KB`);
    await page.evaluate(() => { [...document.getElementById('se-steps').children].forEach((c, i) => { c.style.background = i ? '#F7F7F7' : '#F7F1A0'; }); });
  }
}

// 2) 단계 칸을 GIF로 바꾸고 GIF 자리 · 글 위치를 잰다
const layout = await page.evaluate(async () => {
  const root = document.querySelector('body > div');
  // How to Use 단계 → 미리 만든 GIF(위 STEPS_GIF)로 바꾼다. 글은 alt로
  const steps = document.getElementById('se-steps');
  if (steps) {
    const img = document.createElement('img');
    img.src = 'images/se-one/how-to-steps.gif';
    img.alt = [...steps.children].map((c) => c.textContent.replace(/\s+/g, ' ').trim()).join(' / ');
    img.style.cssText = `display:block;width:${steps.getBoundingClientRect().width}px;height:auto;`;
    steps.replaceWith(img);
  }
  await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));

  const top = root.getBoundingClientRect().top + scrollY;
  const rect = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY - top, w: r.width, h: r.height }; };
  const bg = (e) => getComputedStyle(e).backgroundColor;
  // 카드: 바탕색이 있는 가장 가까운 칸(흰 카드 포함 — 2026-12-07 임상 띠 흰 카드). 맨 바깥 root(흰 바탕)는 칸으로 치지 않음
  const opaque = (e) => !['rgba(0, 0, 0, 0)', 'transparent'].includes(bg(e));
  const gifs = [...root.querySelectorAll('img')].filter((i) => /\.gif$/.test(i.getAttribute('src')));
  // GIF 단위: GIF를 하나만 품은 가장 가까운 색 카드, 없으면 GIF 자체(흰 바탕)
  const units = gifs.map((g) => {
    let u = g;
    for (let p = g.parentElement; p && p !== root; p = p.parentElement) {
      if (p.querySelectorAll('img[src$=".gif"]').length > 1) break;
      if (opaque(p)) { u = p; break; }
    }
    return { src: g.getAttribute('src'), radius: parseFloat(getComputedStyle(g).borderTopLeftRadius) || 0, img: rect(g), unit: rect(u), bg: u === g ? null : bg(u) };
  });
  // 글 위치(대체텍스트용): 글 조각마다 맨 윗줄 위치
  const texts = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const t = n.textContent.replace(/\s+/g, ' ').trim();
    if (!t) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    const b = r.getBoundingClientRect();
    if (b.height) texts.push({ y: b.top + scrollY - top, t });
  }
  const alts = [...root.querySelectorAll('img[alt]')].filter((i) => i.alt).map((i) => ({ y: rect(i).y, t: i.alt }));
  gifs.forEach((g) => { g.style.visibility = 'hidden'; });
  return { top, height: root.scrollHeight, width: root.getBoundingClientRect().width, units, texts, alts };
});

// SE_SECTIONS 모드: 블록 첫 글로 구역을 찾아 블록째 찍는다 → images/se-one/sec-*.jpg
//   GIF는 첫 장면(완성 상태 — 타이틀은 CONCENTRATE)으로 고정해서 찍는다
if (SECTIONS) {
  const BASE = path.dirname(SRC);
  const srcs = await page.evaluate(() => [...new Set([...document.images].map((i) => i.getAttribute('src')).filter((s) => /\.gif$/.test(s)))]);
  const first = {};
  for (const s of srcs) first[s] = 'data:image/png;base64,' + execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(BASE, s), '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-']).toString('base64');
  await page.evaluate(async (first) => {
    await Promise.all([...document.images].filter((i) => first[i.getAttribute('src')]).map((i) => { i.style.visibility = ''; i.src = first[i.getAttribute('src')]; return i.decode().catch(() => {}); }));
  }, first);
  // 큰 제목(24px 이상) 행간은 이미지에서만 1.22로 좁힌다(원본 1.35는 통이미지로 보면 넓다 — 2026-12-04 피드백)
  await page.evaluate(() => { for (const p of document.querySelectorAll('p')) if (parseFloat(getComputedStyle(p).fontSize) >= 24) p.style.lineHeight = '1.22'; });
  const SECS = [['Layerable Skin Longevity Concentrate', 'sec-concentrate'], ['Discover STECHA', 'sec-origin'], ['Low Temperature Vacuum Extraction', 'sec-ltve'], ['From Routine to Ritual', 'sec-ritual']];
  const blocks = await page.$$('body > div > div');
  const OUTD = path.join(BASE, 'images/se-one');
  for (const b of blocks) {
    const t = await b.evaluate((e) => (e.querySelector('p')?.textContent || '').replace(/\s+/g, ' ').trim());
    const hit = SECS.find(([k]) => t.startsWith(k));
    if (!hit) continue;
    const png = path.join(OUT, hit[1] + '.png');
    await b.screenshot({ path: png, captureBeyondViewport: true });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-q:v', '2', path.join(OUTD, hit[1] + '.jpg')]);
    console.log(`  IMG se-one/${hit[1]}.jpg ${Math.round(fs.statSync(path.join(OUTD, hit[1] + '.jpg')).size / 1024)}KB`);
  }
  await browser.close();
  process.exit(0);
}

// FIGMA_HTML=경로: 찍는 대신 이 상태의 DOM을 이미지 내장 HTML로 내보낸다(Figma html_to_figma용, 2026-12-04)
//   블록마다 class="fig-sec" · data-name. GIF는 마지막 장면 PNG, Hero는 정지판(00-hero-still.jpg)
if (process.env.FIGMA_HTML) {
  const BASE = path.dirname(SRC);
  const srcs = await page.evaluate(() => [...new Set([...document.images].map((i) => i.getAttribute('src')))]);
  const data = {};
  for (const s of srcs) {
    const f = path.join(BASE, s);
    if (/\.gif$/.test(s)) {
      const png = execFileSync('ffmpeg', ['-v', 'error', '-sseof', '-0.3', '-i', f, '-frames:v', '1', '-update', '1', '-f', 'image2pipe', '-vcodec', 'png', '-']);
      data[s] = 'data:image/png;base64,' + png.toString('base64');
    } else data[s] = `data:image/${/\.png$/.test(s) ? 'png' : 'jpeg'};base64,` + fs.readFileSync(f).toString('base64');
  }
  const hero = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(BASE, 'images/se-one/design/00-hero-still.jpg')).toString('base64');
  const html = await page.evaluate((data, hero) => {
    const root = document.querySelector('body > div');
    document.querySelectorAll('img').forEach((i) => { i.style.visibility = ''; i.src = data[i.getAttribute('src')] || i.src; i.removeAttribute('loading'); });
    const h = document.createElement('div');
    h.innerHTML = `<img src="${hero}" alt="" style="display:block;width:100%;">`;
    root.prepend(h);
    const blocks = [...root.children].filter((e) => e.tagName === 'DIV');
    blocks.forEach((b, n) => {
      const t = (b.querySelector('p')?.textContent || (n ? 'image' : 'Hero')).replace(/\s+/g, ' ').trim().slice(0, 24);
      b.classList.add('fig-sec');
      b.dataset.name = `${String(n).padStart(2, '0')} ${t}`;
    });
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;width:480px}</style></head><body>${root.outerHTML}</body></html>`;
  }, data, hero);
  fs.writeFileSync(process.env.FIGMA_HTML, html);
  console.log(`FIGMA_HTML ${(html.length / 1048576).toFixed(1)}MB · 블록 ${(html.match(/fig-sec/g) || []).length}개`);
  await browser.close();
  process.exit(0);
}

for (let y = 0, n = 0; y < layout.height; y += TILE, n++) {
  const h = Math.min(TILE, layout.height - y);
  await page.screenshot({ path: path.join(OUT, `tile-${String(n).padStart(2, '0')}.png`), clip: { x: 0, y: layout.top + y, width: W, height: h }, captureBeyondViewport: true });
}
fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({ ...layout, dpr: DPR, tile: TILE }, null, 1));
await browser.close();
console.log(`높이 ${Math.round(layout.height)}px · GIF ${layout.units.length}개 · 글 ${layout.texts.length}조각`);
console.log(OUT);
