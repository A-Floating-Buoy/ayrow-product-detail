// 하이브리드 리뷰 구간 제목 이미지(2026-12-07) — 원본(bio-elixir-naver.html) 섹션 제목과 같은 글꼴 · 크기 · 색을
//   같은 배율(폭 480 → 1720px)로 찍는다. se-design.py --reviews 가 부른다.
//   실행: node tools/naver-elixir/se-review-title.mjs <결과 png> <영문 라벨> <한글 제목> [출처 표기]
//   출처 표기(2026-12-08): 제목 아래 작은 회색 15px #7C7C7C(원본 회색 보조문과 같은 값) · 있으면 아래 여백 16 → 32px
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(path.join(import.meta.dirname, '../pdc-compare/package.json'));
const puppeteer = require('puppeteer-core');

const [out, label, title, source] = process.argv.slice(2);
const W = 480;
const DPR = 1720 / W;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const html = `<!DOCTYPE html><html><body style="margin:0;background:#fff;">
<div id="t" style="background:#ffffff;color:#0077BF;font-family:'Pretendard','Apple SD Gothic Neo',sans-serif;font-size:16px;line-height:1.7;letter-spacing:-0.01em;word-break:keep-all;text-align:center;padding:48px 24px ${source ? 32 : 16}px;">
  <p style="margin:0 0 12px;font-size:15px;font-weight:700;">${esc(label)}</p>
  <p style="margin:0;font-size:30px;letter-spacing:-0.02em;line-height:1.35;font-weight:600;">${esc(title)}</p>${source ? `
  <p style="margin:12px 0 0;font-size:15px;line-height:1.5;color:#7C7C7C;">${esc(source)}</p>` : ''}
</div></body></html>`;

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--hide-scrollbars', '--force-color-profile=srgb'],
});
const page = await browser.newPage();
await page.setViewport({ width: W, height: 400, deviceScaleFactor: DPR });
await page.setContent(html, { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready);
await (await page.$('#t')).screenshot({ path: out });
await browser.close();
