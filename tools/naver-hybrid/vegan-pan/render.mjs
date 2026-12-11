import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.resolve('tools/pdc-compare/package.json'));
const puppeteer = require('puppeteer-core');
const [outdir, dpr, ...txs] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--force-color-profile=srgb', '--hide-scrollbars'] });
const p = await b.newPage();
await p.setViewport({ width: 480, height: 700, deviceScaleFactor: Number(dpr) });
await p.setContent(`<body style="margin:0"><div id="f" style="width:480px;height:599px;overflow:hidden;position:relative"><img id="i" src="https://ecimg.cafe24img.com/pg2475b11771033004/ayrow/web/src/sun-veil/ayrow-reverse-ag-code-clean-ingredients.webp?ver=2026061201" style="display:block;height:622px;width:auto;max-width:none"></div></body>`, { waitUntil: 'networkidle0' });
const f = await p.$('#f');
for (let k = 0; k < txs.length; k++) {
  await p.evaluate((t) => { document.getElementById('i').style.transform = `translate3d(-${t}px,0,0)`; }, txs[k]);
  await f.screenshot({ path: `${outdir}/f${String(k).padStart(3, '0')}.png` });
}
await b.close();
