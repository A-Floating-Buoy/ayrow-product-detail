// 네이버 상세 HTML 미리보기 — PC(860) · 모바일(390) 전체 화면을 찍어 일정 높이로 잘라 저장한다
//   실행: node preview.mjs [출력 폴더]   (기본: /tmp 아래 임시 폴더)
//   스마트스토어 화면과 같지는 않다(폰트 · 바깥 여백) — 배치 · 줄 바꿈 · 이미지 비율 점검용
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(path.join(import.meta.dirname, '../pdc-compare/package.json'));
const puppeteer = require('puppeteer-core');
const HTML = path.resolve(import.meta.dirname, '../../bio-elixir/naver/bio-elixir-naver.html');
const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'naver-preview-'));
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
for (const [name, width] of [['pc', 860], ['mobile', 390]]) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 1000, deviceScaleFactor: 1 });
  await page.goto('file://' + HTML, { waitUntil: 'load' });
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  // fullPage는 Chrome 최대 높이(16384px)에서 잘린다 → 구간마다 clip으로 찍는다
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = 2400;
  for (let y = 0, i = 1; y < h; y += step, i++) {
    await page.screenshot({ path: path.join(OUT, `${name}-${String(i).padStart(2, '0')}.png`), clip: { x: 0, y, width, height: Math.min(step, h - y) }, captureBeyondViewport: true });
  }
  console.log(name, width + 'px', '높이', h + 'px');
  await page.close();
}
await browser.close();
console.log('→', OUT);
