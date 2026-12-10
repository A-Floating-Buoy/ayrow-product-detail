// 하이브리드 리뷰 카드(2026-12-07) — 자사몰 크리마 리뷰 디자인(글꼴 · 색 · 별 · 배지)을 살리고 배치 · 크기만 바꿔 찍는다
//   배치: 별점 ─── [태그](한 줄) / 작성자 · 날짜 / 본문 + 첫 사진(오른쪽)
//   크기: 폭 480(하이브리드 다른 조각과 같은 모바일 배치) → 1696px(네이버 PC 848 × 2). 모바일(약 360px)에서 본문 12px
//         = 480 배치에서 16px. 나머지는 크리마 비율(본문 14 · 작성자 13 · 날짜 13 · 배지 12 · 별 16)을 16/14배
//   하이라이트: 브랜드 크림 #F7F1A0 반투명 + multiply
//   원문: bio-elixir/naver/reviews.json ([[ ]] = 하이라이트 · [br] = 문단 안 줄바꿈)
//   마지막 카드 아래: 디스클레이머(DISCLAIMER, 12px · 행간 1.6 회색 — 원본 임상 각주와 같은 크기, 2026-12-08) · 사진: bio-elixir/naver/images/reviews/cards/photo-NN.jpg
//   실행: node tools/naver-elixir/se-review-cards.mjs <결과 폴더> [reviews.json] [사진 폴더] [폭px] → card-01.png ~ (se-design.py --reviews 가 부름)
//   다른 제품(2026-12-08 선베일): 셋째 · 넷째 · 다섯째 인자로 원문 · 사진 · 폭(하이브리드 조각과 같은 1720)을 준다. 사진이 null이면 글만, 피부 정보가 없으면 그 태그만 뺌
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(path.join(import.meta.dirname, '../pdc-compare/package.json'));
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(import.meta.dirname, '../..');
const [out, dataArg, photosArg, widthArg] = process.argv.slice(2);
const DATA = JSON.parse(fs.readFileSync(path.resolve(dataArg || path.join(ROOT, 'bio-elixir/naver/reviews.json')), 'utf8')).reviews;
const PHOTOS = path.resolve(photosArg || path.join(ROOT, 'bio-elixir/naver/images/reviews/cards'));
const W = 480;
const DPR = Number(widthArg || 1696) / W;

// 크리마 별(icons.svg #icon-star) · 색
const STAR = '<svg viewBox="0 0 14 14" width="18" height="18" style="display:block;fill:#3375B9;"><path d="M6.882.584L4.95 4.681l-4.33.662c-.112.017-.167.193-.07.291l3.12 3.18-.736 4.487c-.023.142.097.234.189.183L7 11.35l3.877 2.134c.092.05.212-.04.19-.183l-.736-4.487 3.119-3.18c.097-.098.042-.274-.07-.291L9.05 4.68 7.118.584c-.053-.112-.183-.112-.236 0z" fill-rule="evenodd"/></svg>';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const body = (t) => t.split(/\n\s*\n/).map((p) => '<p>' + esc(p.replace(/\s*\n\s*/g, ' ')).replace(/\[\[(.+?)\]\]/g, '<mark>$1</mark>').replace(/\[br\]/g, '<br>') + '</p>').join('');
export const DISCLAIMER = '※ 개인의 사용 경험에 따른 후기이며, 사용 결과는 개인에 따라 다를 수 있습니다.';
const tags = (r) => {
  const t = [];
  if (r.repurchase) t.push('재구매');
  if (r.skin_type) t.push(`${r.skin_type} 피부`);
  if (r.age) t.push(r.age);
  if (r.concern && r.concern !== '해당없음') t.push(r.concern === '민감성' ? '민감성 피부' : `${r.concern} 고민`);
  return t.map((x) => `<span class="tag">${esc(x)}</span>`).join('');
};

// 사진: photo(한 장) 또는 photos(여러 장 — 2026-12-10 review-161 사진 2장) · 여러 장이면 오른쪽에 위아래로 쌓음
const photoCol = (r) => {
  const list = r.photos || (r.photo ? [r.photo] : []);
  if (!list.length) return '';
  const imgs = list.map((p) => `<img class="photo" src="file://${path.join(PHOTOS, p)}">`).join('');
  return list.length > 1 ? `<div class="photos">${imgs}</div>` : imgs;
};

const css = `
body{margin:0;background:#fff;}
.card{width:${W}px;box-sizing:border-box;padding:28px 20px 30px;background:#fff;border-top:2px solid #EBEFF5;
  font-family:system-ui,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;-webkit-font-smoothing:antialiased;}
.card.last{border-bottom:2px solid #EBEFF5;}
.top{display:flex;align-items:center;justify-content:space-between;gap:10px;}
.stars{display:flex;gap:1px;flex:none;}
.tags{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px;}
.tag{font-size:13px;line-height:1;font-weight:400;color:#474B52;background:#F0F1F1;border-radius:4px;padding:5px 6px 4px;white-space:nowrap;}
.who{margin-top:9px;font-size:15px;line-height:1.4;}
.who b{font-weight:700;color:#14161A;}
.who span{color:#A1A7B3;font-weight:400;}
.who i{font-style:normal;color:#D8DDE6;margin:0 6px;}
.main{display:flex;gap:16px;align-items:flex-start;margin-top:16px;}
.text{flex:1;min-width:0;font-size:16px;line-height:1.65;color:#000;word-break:keep-all;overflow-wrap:anywhere;letter-spacing:-0.01em;}
.text p{margin:0;}
.text p+p{margin-top:1.1em;}
mark{color:inherit;background:rgba(247,241,160,0.85);mix-blend-mode:multiply;padding:1px 1px;-webkit-box-decoration-break:clone;box-decoration-break:clone;}
.note{margin:0;padding:20px 20px 8px;font-size:12px;line-height:1.6;color:#7C7C7C;text-align:center;word-break:keep-all;letter-spacing:-0.01em;
  font-family:'Pretendard','Apple SD Gothic Neo',sans-serif;background:#fff;}
.photo{flex:none;width:96px;height:96px;border-radius:4px;object-fit:cover;display:block;}
.photos{flex:none;display:flex;flex-direction:column;gap:6px;}
`;

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--allow-file-access-from-files'],
});
const page = await browser.newPage();
await page.setViewport({ width: W, height: 800, deviceScaleFactor: DPR });
for (const [k, r] of DATA.entries()) {
  const last = k === DATA.length - 1 ? ' last' : '';
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div id="c"><div class="card${last}">
  <div class="top"><div class="stars">${STAR.repeat(5)}</div><div class="tags">${tags(r)}</div></div>
  <div class="who"><b>${esc(r.author)}</b><i>·</i><span>${esc(r.date)}</span></div>
  <div class="main"><div class="text">${body(r.body)}</div>${photoCol(r)}</div>
</div>${last ? `<p class="note">${esc(DISCLAIMER)}</p>` : ''}</div></body></html>`;
  const tmp = path.join(out, `card-${String(k + 1).padStart(2, '0')}.html`);
  fs.writeFileSync(tmp, html);
  await page.goto('file://' + tmp, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  await (await page.$('#c')).screenshot({ path: tmp.replace(/\.html$/, '.png') });
}
await browser.close();
