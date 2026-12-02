import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const SKIN = '/Users/soominkang/Documents/GitHub/ayrow-cafe24-skin-2026';
const [no, file, out] = process.argv.slice(2);
const css = ['pdc.css', 'pdc-set.css', 'pdc-elixir.css'].map((f) => fs.readFileSync(SKIN + '/css/module/product/' + f, 'utf8')).join('\n');
const local = fs.readFileSync(file, 'utf8');
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
for (const w of [1440, 375]) {
  const p = await b.newPage();
  await p.setViewport({ width: w, height: 900 });
  await p.setRequestInterception(true);
  p.on('request', async (r) => {
    const u = r.url();
    if (r.resourceType() === 'document' && u.includes('detail.html')) {
      let html = await (await fetch(u)).text();
      const a = html.indexOf('<div class="pdc pdc--'); let s = html.lastIndexOf('<link rel="stylesheet" href="/css/module/product/pdc-', a);
      const end = html.indexOf('</script>\n</div>', a);
      const e = end > 0 ? end + '</script>\n</div>'.length : -1;
      if (s > 0 && e > 0) html = html.slice(0, s) + local.replace(/^<!--[^\n]*\n/gm, '') + html.slice(e);
      html = html.replace('</head>', `<style>${css}</style></head>`);
      return r.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
    }
    const m = u.match(/\/js\/module\/product\/(pdc-[a-z-]+\.js)/);
    if (m && fs.existsSync(SKIN + '/js/module/product/' + m[1])) return r.respond({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(SKIN + '/js/module/product/' + m[1], 'utf8') });
    r.continue();
  });
  await p.goto(`https://ayrow.co/product/detail.html?product_no=${no}`, { waitUntil: 'networkidle2', timeout: 90000 });
  await new Promise((r) => setTimeout(r, 7000));
  const info = await p.evaluate(() => {
    const banner = document.querySelector('.pdc-reward');
    if (!banner) return 'no banner';
    const prev = banner.previousElementSibling, next = banner.nextElementSibling;
    const br = banner.getBoundingClientRect();
    const pr = prev.getBoundingClientRect();
    const nr = next.getBoundingClientRect();
    const after = next.nextElementSibling, ar = after.getBoundingClientRect();
    banner.scrollIntoView({ block: 'center' });
    return JSON.stringify({ prev: prev.className.slice(0, 40), prevPadBottom: getComputedStyle(prev).paddingBottom, bannerTopGap: Math.round(br.top - pr.bottom), next: next.className.slice(0, 40), reviewTopGap: Math.round(nr.top - br.bottom), after: after.className.slice(0, 40), afterGap: Math.round(ar.top - nr.bottom), afterPadTop: getComputedStyle(after).paddingTop });
  });
  console.log(w, info);
  await new Promise((r) => setTimeout(r, 1500));
  await p.screenshot({ path: `${out}-${w}.png` });
}
await b.close();
