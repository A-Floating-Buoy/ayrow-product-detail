// 네이버 하이브리드 — 한 구역만 캡처 규칙(capture.mjs 의 CSS) 그대로 찍어 보기(2026-12-08)
//   전체를 다시 찍기 전에 배치 안(예: 카드 2컬럼)을 빠르게 비교하려고 쓴다. 결과는 1720px 폭 PNG
//   실행: node tools/naver-hybrid/section-preview.mjs <sun-veil|set> <CSS 선택자> <결과.png> [덧붙일 CSS 파일]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(path.join(import.meta.dirname, '../pdc-compare/package.json'));
const puppeteer = require('puppeteer-core');

const URLS = {
  'sun-veil': 'https://ayrow.co/product/detail.html?product_no=12',
  set: 'https://ayrow.co/product/detail.html?product_no=19',
};
const [product, selector, out, extraPath] = process.argv.slice(2);
if (!URLS[product] || !selector || !out) throw new Error('사용: <sun-veil|set> <선택자> <결과.png> [덧붙일.css]');

// capture.mjs 의 손질 CSS(st.textContent = `...`)를 그대로 가져옴 — 규칙이 한곳에만 있게
const src = fs.readFileSync(path.join(import.meta.dirname, 'capture.mjs'), 'utf8');
const base = src.match(/st\.textContent = `([\s\S]*?)`;/)[1];
const extra = extraPath ? fs.readFileSync(extraPath, 'utf8') : '';

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--hide-scrollbars', '--force-color-profile=srgb'],
});
const page = await browser.newPage();
await page.setViewport({ width: 480, height: 900, deviceScaleFactor: 1720 / 480 });
await page.goto(URLS[product], { waitUntil: 'networkidle2', timeout: 120000 });
await page.evaluate(async (css, sel) => {
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
  const el = document.querySelector(sel);
  el.scrollIntoView();
  await new Promise((r) => setTimeout(r, 2500)); // 숫자 올라가는 효과가 시작 · 끝난 뒤에 끝 값으로 덮음
  el.querySelectorAll('.swiper-slide').forEach((e) => e.classList.add('is-active', 'swiper-slide-active'));
  el.querySelectorAll('[data-count-to]').forEach((e) => {
    const v = Number(e.dataset.countTo), dec = Number(e.dataset.countDecimals || 0);
    e.textContent = e.dataset.countGrouping === 'true' ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
  });
  el.querySelectorAll('img[ec-data-src]').forEach((i) => { i.src = i.getAttribute('ec-data-src'); i.removeAttribute('ec-data-src'); });
  await Promise.all([...el.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }); }));
  document.getAnimations().forEach((a) => { try { a.finish(); } catch { a.cancel(); } });
}, base + '\n' + extra, selector);
await new Promise((r) => setTimeout(r, 800));
const el = await page.$(selector);
await el.screenshot({ path: out, captureBeyondViewport: true });
await browser.close();
console.log(out);
