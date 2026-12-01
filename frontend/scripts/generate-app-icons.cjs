const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const LOGO_SVG = path.join(PUBLIC_DIR, 'monexa-logo.svg');
const MASKABLE_BACKGROUND = '#1b143d';
const MASKABLE_SAFE_ZONE_DIAMETER = 0.8;

const ICONS = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'icon-maskable-512.png', size: 512, maskable: true },
];

/** Largest square that fits inside the maskable safe-zone circle, in pixels. */
function maskableLogoSize(size) {
  return Math.floor((size * MASKABLE_SAFE_ZONE_DIAMETER) / Math.SQRT2);
}

/** Builds a page that draws the logo centred on a square canvas of the icon's size. */
function iconHtml(svg, { size, maskable }) {
  const logoSize = maskable ? maskableLogoSize(size) : size;
  const background = maskable ? MASKABLE_BACKGROUND : 'transparent';
  const logo = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  return `<!doctype html><html><body style="margin:0;background:${background};width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center"><img src="${logo}" width="${logoSize}" height="${logoSize}"></body></html>`;
}

async function main() {
  const svg = fs.readFileSync(LOGO_SVG, 'utf8');
  const browser = await chromium.launch();
  try {
    for (const icon of ICONS) {
      const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size }, deviceScaleFactor: 1 });
      await page.setContent(iconHtml(svg, icon));
      await page.locator('img').evaluate((img) => img.decode());
      await page.screenshot({ path: path.join(PUBLIC_DIR, icon.file), omitBackground: !icon.maskable });
      await page.close();
      console.log(`wrote public/${icon.file}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
