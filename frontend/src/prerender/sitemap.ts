import { DEFAULT_LANGUAGE, PUBLIC_PAGES, SITE_URL } from '../config/publicPages';
import { Language } from '../enums/Language';

const languages = Object.values(Language);

/** Lists every public address with its translations, for robots.txt to point search engines to. */
export function buildSitemap(): string {
  const urls = PUBLIC_PAGES.flatMap(({ paths }) => {
    const alternates = [
      ...languages.map((language) => ({ code: language.toLowerCase(), path: paths[language] })),
      { code: 'x-default', path: paths[DEFAULT_LANGUAGE] },
    ].map(({ code, path }) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${SITE_URL}${path}"/>`);
    return languages.map((language) =>
      ['  <url>', `    <loc>${SITE_URL}${paths[language]}</loc>`, ...alternates, '  </url>'].join('\n'),
    );
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
