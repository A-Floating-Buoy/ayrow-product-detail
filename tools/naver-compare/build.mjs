// 자사몰 ↔ 네이버 스마트스토어 비교 도구 1단계 — 페이지를 찍고 글 위치를 모은다(2026-12-11)
//   자사몰 라이브(모바일 폭 480, 상세 [data-pdc]만)와 네이버 결과(<제품>-design.html: 이미지 조각 + 텍스트 블록)를 같은 폭으로 찍어
//   out/<소스>/tile-NN.jpg(세로 2000px씩) + out/<소스>.json(높이 · 제목 · 글 조각 위치)을 만든다.
//   글 위치: 화면 글(text node)은 그 자리 · 이미지 조각은 alt(그 높이의 글을 위→아래로 이어 붙인 것)를 이미지 높이에 비례해 펼침
//   보기: out/index.html(viewer.html) — 두 소스를 골라 나란히 · 같은 제목끼리 맞춰 함께 스크롤 · 한쪽에만 있는 제목 · 문구 표시
//   실행: node tools/naver-compare/build.mjs [소스 ...]   (없으면 전부) · --viewer 보기 페이지만
//   소스: live-elixir live-sun-veil live-set naver-elixir naver-sun-veil naver-set
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(path.join(import.meta.dirname, '../pdc-compare/package.json'));
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(import.meta.dirname, 'out');
const LIVE = (no) => `https://ayrow.co/product/detail.html?product_no=${no}`;
const SOURCES = {
  'live-elixir': { label: '자사몰 · 바이오 엘릭서', url: LIVE(16), root: '[data-pdc]' },
  'live-sun-veil': { label: '자사몰 · 선베일', url: LIVE(12), root: '[data-pdc]' },
  'live-set': { label: '자사몰 · 레디 키트', url: LIVE(19), root: '[data-pdc]' },
  'naver-elixir': { label: '네이버 · 바이오 엘릭서', file: 'bio-elixir/naver/se-one-design.html', root: 'body' },
  'naver-sun-veil': { label: '네이버 · 선베일', file: 'sun-veil/naver/sun-veil-design.html', root: 'body' },
  'naver-set': { label: '네이버 · 레디 키트', file: 'set/naver/set-design.html', root: 'body' },
};
const W = 480;
const TILE = 2000;

// --viewer: 찍지 않고 보기 페이지(out/index.html)만 다시 만듦
const ARGS = process.argv.slice(2);
const want = ARGS.includes('--viewer') ? [] : ARGS.length ? ARGS : Object.keys(SOURCES);
for (const k of want) if (!SOURCES[k]) throw new Error(`소스: ${Object.keys(SOURCES).join(' | ')}`);
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  protocolTimeout: 600000,
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--allow-file-access-from-files'],
});

for (const key of want) {
  const src = SOURCES[key];
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
  await page.setViewport({ width: W, height: 900, deviceScaleFactor: 1 });
  const url = src.url || pathToFileURL(path.join(ROOT, src.file)).href;
  console.log(key, url);
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 120000 });
  if (src.file) {
    // 네이버 모바일처럼: 여백 없이 폭 꽉 채움(조각 img는 width:100%)
    await page.addStyleTag({ content: 'html,body{margin:0!important;padding:0!important;background:#fff;} body{width:480px;} img{display:block!important;width:100%!important;height:auto!important;margin:0 auto!important;}' });
  } else {
    // 상세 밖 고정 요소(헤더 · 플로팅 · 채팅)가 찍히지 않게
    await page.addStyleTag({ content: `#header, body > header, .site-header, .floating-stack, .product-actions, [class*="floating"], iframe, #ch-plugin, [id^="ch-plugin"], .crema-popup, .top-banner { visibility: hidden !important; }` });
  }
  // 지연 로딩 · 등장 효과
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 100)); }
    scrollTo(0, 0);
    await Promise.all([...document.images].map((i) => (i.loading = 'eager', i.complete ? 0 : Promise.race([new Promise((r) => { i.onload = i.onerror = r; }), new Promise((r) => setTimeout(r, 8000))]))));
    await document.fonts.ready;
  });
  await new Promise((r) => setTimeout(r, 1500));

  const data = await page.evaluate((sel) => {
    const root = document.querySelector(sel);
    const R = root.getBoundingClientRect();
    const top0 = R.top + scrollY;
    const vis = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05; };
    const chunks = []; // { y, h, t, img? }
    const titles = []; // { y, t, size }
    // 글: text node마다 그 줄 위치
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const seenEl = new Set();
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = n.data.replace(/\s+/g, ' ').trim();
      if (!t) continue;
      const el = n.parentElement;
      if (!el || !vis(el) || el.closest('script,style,noscript')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const r = rg.getBoundingClientRect();
      if (!r.height || !r.width) continue;
      chunks.push({ y: Math.round(r.top + scrollY - top0), h: Math.round(r.height), t });
      // 제목 후보: 글자 17px 이상 · 짧은 블록
      const block = el.closest('h1,h2,h3,h4,h5,p,strong,b,span,div,li,th,td,dt,dd,button,a') || el;
      if (seenEl.has(block)) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      const bt = (block.innerText || '').replace(/\s+/g, ' ').trim();
      if (fs >= 17 && bt.length >= 3 && bt.length <= 70) {
        // 안쪽 요소가 이미 같은 글로 들어갔으면 건너뜀
        seenEl.add(block);
        const br = block.getBoundingClientRect();
        titles.push({ y: Math.round(br.top + scrollY - top0), t: bt, size: Math.round(fs) });
      }
    }
    // 이미지 alt(네이버 조각)
    for (const img of root.querySelectorAll('img[alt]')) {
      const a = img.alt.replace(/\s+/g, ' ').trim();
      const r = img.getBoundingClientRect();
      if (!a || r.height < 40 || !vis(img)) continue;
      chunks.push({ y: Math.round(r.top + scrollY - top0), h: Math.round(r.height), t: a, img: 1 });
    }
    // 자사몰 섹션 이름
    const sections = [...root.querySelectorAll('[data-pdc-section]')].filter(vis).map((s) => ({ y: Math.round(s.getBoundingClientRect().top + scrollY - top0), name: s.dataset.pdcSection }));
    chunks.sort((a, b) => a.y - b.y);
    titles.sort((a, b) => a.y - b.y);
    // 같은 줄 중복 제목 정리
    const T = titles.filter((x, i) => !titles.slice(Math.max(0, i - 3), i).some((p) => p.t === x.t || (Math.abs(p.y - x.y) < 4 && p.t.includes(x.t))));
    return { x: Math.round(R.left), top: Math.round(top0), w: Math.round(R.width), h: Math.round(R.height), chunks, titles: T, sections };
  }, src.root);

  const dir = path.join(OUT, key);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const tiles = [];
  for (let y = 0, i = 0; y < data.h; y += TILE, i++) {
    const h = Math.min(TILE, data.h - y);
    const f = `tile-${String(i).padStart(2, '0')}.jpg`;
    await page.screenshot({ path: path.join(dir, f), type: 'jpeg', quality: 78, captureBeyondViewport: true, clip: { x: data.x, y: data.top + y, width: data.w, height: h } });
    tiles.push({ f: `${key}/${f}`, h });
  }
  const meta = { key, label: src.label, url, built: new Date().toISOString(), w: data.w, h: data.h, tiles, titles: data.titles, chunks: data.chunks, sections: data.sections };
  fs.writeFileSync(path.join(OUT, `${key}.json`), JSON.stringify(meta));
  console.log(`  ${data.w}×${data.h} · 조각 ${tiles.length} · 제목 ${data.titles.length} · 글 ${data.chunks.length}`);
  await page.close();
}
await browser.close();

// 보기 페이지: 모든 소스 json을 한 파일에 넣어 file://로 바로 열리게
const all = Object.keys(SOURCES).filter((k) => fs.existsSync(path.join(OUT, `${k}.json`))).map((k) => JSON.parse(fs.readFileSync(path.join(OUT, `${k}.json`), 'utf8')));
const viewer = fs.readFileSync(path.join(import.meta.dirname, 'viewer.html'), 'utf8').replace('/*DATA*/null', JSON.stringify(all));
fs.writeFileSync(path.join(OUT, 'index.html'), viewer);
console.log('열기:', path.join(OUT, 'index.html'));
