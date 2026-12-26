import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SERVER_BUILD = path.join(ROOT, 'dist-ssr');
const VISITOR_CHECK = path.join(ROOT, 'src/prerender/visitorCheck.js');

const FONTS = {
  EN: ['node_modules/@fontsource/tilt-neon/files/tilt-neon-latin-400-normal.woff2'],
  MK: [
    'node_modules/@fontsource-variable/nunito/files/nunito-cyrillic-wght-normal.woff2',
    'node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2',
  ],
};

const EMOTION_STYLE = /<style data-emotion="([^"]+)">([\s\S]*?)<\/style>/g;

/** Loads the server build with the empty browser storage of a first-time visitor. */
function loadServerBuild() {
  const emptyStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  globalThis.localStorage = emptyStorage;
  globalThis.sessionStorage = emptyStorage;
  return import(path.join(SERVER_BUILD, 'render.js'));
}

/** Renders one page in a thread of its own, because MUI writes each style only once per process. */
function renderInThread(id, language) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { id, language } });
    worker.once('message', resolve);
    worker.once('error', reject);
  });
}

/** Moves MUI's styles from the body to the head, before the stylesheets that build on them. */
function separateStyles(body) {
  const styles = [...body.matchAll(EMOTION_STYLE)].map(([, name, css]) => ({ name, css }));
  const tagsOf = (isGlobal) =>
    styles
      .filter(({ name }) => name.startsWith('css-global') === isGlobal)
      .map(({ name, css }) => `<style data-emotion="${name}" data-s="">${css}</style>`)
      .join('');
  return {
    markup: body.replace(EMOTION_STYLE, ''),
    styles: `${tagsOf(true)}<meta name="emotion-insertion-point" content="">${tagsOf(false)}`,
  };
}

/** Collects the files a lazily loaded page needs beyond those that every page has. */
function filesOf(manifest, module, seen = new Set()) {
  const entry = manifest[module];
  if (seen.has(module) || entry.isEntry) {
    return { scripts: [], stylesheets: [] };
  }
  seen.add(module);
  const imported = (entry.imports ?? []).map((name) => filesOf(manifest, name, seen));
  return {
    scripts: [entry.file, ...imported.flatMap(({ scripts }) => scripts)],
    stylesheets: [...imported.flatMap(({ stylesheets }) => stylesheets), ...(entry.css ?? [])],
  };
}

async function publishVisitorCheck() {
  const source = await readFile(VISITOR_CHECK);
  const file = `assets/visitor-check-${createHash('sha256').update(source).digest('hex').slice(0, 8)}.js`;
  await writeFile(path.join(DIST, file), source);
  return file;
}

async function writePage(file, html) {
  const target = path.join(DIST, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, html);
}

const fileFor = (address) => (address === '/' ? 'index.html' : `${address.slice(1)}.html`);

const fillHead = (shell, head) => shell.replace(/<title>.*?<\/title>/, () => head);

async function prerender() {
  const { PUBLIC_PAGES, buildSitemap, renderAppHead, renderInviteHead } = await loadServerBuild();
  const shell = await readFile(path.join(DIST, 'index.html'), 'utf8');
  const manifest = JSON.parse(await readFile(path.join(DIST, '.vite/manifest.json'), 'utf8'));
  const visitorCheck = await publishVisitorCheck();

  const pages = PUBLIC_PAGES.flatMap(({ id, paths }) =>
    Object.entries(paths).map(([language, address]) => ({ id, language, address })),
  );
  await Promise.all(
    pages.map(async ({ id, language, address }) => {
      const { head, body, module } = await renderInThread(id, language);
      const { markup, styles } = separateStyles(body);
      const { scripts, stylesheets } = filesOf(manifest, module);
      const links = [
        ...FONTS[language].map((font) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${manifest[font].file}">`),
        ...scripts.map((file) => `<link rel="modulepreload" crossorigin href="/${file}">`),
        ...stylesheets.map((file) => `<link rel="stylesheet" crossorigin href="/${file}">`),
      ];
      const html = fillHead(shell, head)
        .replace('<html lang="en">', `<html lang="${language.toLowerCase()}">`)
        .replace('<meta charset="UTF-8" />', (charset) => `${charset}<script src="/${visitorCheck}"></script>${styles}`)
        .replace('</head>', () => `${links.join('')}</head>`)
        .replace('<div id="root"></div>', () => `<div id="root">${markup}</div>`);
      await writePage(fileFor(address), html);
    }),
  );

  await writePage('app.html', fillHead(shell, renderAppHead()));
  await writePage('join.html', fillHead(shell, renderInviteHead('EN')));
  await writePage('join-mk.html', fillHead(shell, renderInviteHead('MK')));
  await writePage('sitemap.xml', buildSitemap());
  await rm(path.join(DIST, '.vite'), { recursive: true });
  await rm(SERVER_BUILD, { recursive: true });
  console.log(`prerendered ${pages.map(({ address }) => address).join(', ')}`);
}

if (isMainThread) {
  await prerender();
} else {
  const { renderPage } = await loadServerBuild();
  parentPort.postMessage(await renderPage(workerData.id, workerData.language));
}
