// Makes the very dark logo pictures iPhones show while the home screen app opens.
// Each one is the first frame of the real splash in index.html, so the two line up.
// Run from the repo folder (needs Playwright): node tools/startup-images.cjs
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = source.match(/\/\* === SPLASH CSS START[\s\S]*?SPLASH CSS END === \*\//)[0];
const start = source.indexOf('<div id="mobile-opening-splash"');
const splash = source.slice(start, source.indexOf('<script>', start));
const links = [...source.matchAll(/device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\).*?href="\.\/(assets\/startup\/[^"]+)"/g)];

(async () => {
  const browser = await chromium.launch();
  for (const [, width, height, scale, file] of links) {
    const page = await browser.newPage({ viewport: { width: +width, height: +height }, deviceScaleFactor: +scale });
    await page.setContent(`<!DOCTYPE html><style>body{margin:0}${css}</style>${splash}`);
    await page.evaluate(() => document.getAnimations().forEach(a => { a.pause(); a.currentTime = 0; }));
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    await page.screenshot({ path: path.join(root, file) });
    await page.close();
  }
  await browser.close();
  console.log(`Made ${links.length} pictures.`);
})();
