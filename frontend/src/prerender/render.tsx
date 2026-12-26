import { StrictMode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { prerender } from 'react-dom/static';
import { StaticRouter } from 'react-router';
import App from '../App';
import { DEFAULT_LANGUAGE, PUBLIC_PAGES, type PublicPageId } from '../config/publicPages';
import type { Language } from '../enums/Language';
import i18n from '../i18n';
import PageHead from './PageHead';
import { buildSitemap } from './sitemap';
import { structuredDataOf } from './structuredData';

export { buildSitemap, PUBLIC_PAGES };

const MODULES: Record<PublicPageId, string> = {
  LANDING: 'src/pages/landing/LandingPage.tsx',
  CHATBOT_GUIDE: 'src/pages/chatbot-guide/ChatbotGuidePage.tsx',
};

const HEADINGS: Record<PublicPageId, string> = {
  LANDING: 'LANDING_TITLE',
  CHATBOT_GUIDE: 'CHATBOT_GUIDE_TITLE',
};

const imageOf = (name: string, language: Language): string => `/social/${name}-${language.toLowerCase()}.png`;

/** Renders a public page as a signed-out visitor sees it before the app has loaded. */
export async function renderPage(id: PublicPageId, language: Language) {
  await i18n.changeLanguage(language);
  const { paths } = PUBLIC_PAGES.find((page) => page.id === id)!;
  const { prelude } = await prerender(
    <StrictMode>
      <StaticRouter location={paths[language]}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );

  return {
    module: MODULES[id],
    body: await new Response(prelude).text(),
    head: renderToStaticMarkup(
      <PageHead
        title={i18n.t(`PAGE_${id}_TITLE`)}
        description={i18n.t(`PAGE_${id}_DESCRIPTION`)}
        image={imageOf(id.toLowerCase().replace('_', '-'), language)}
        imageText={i18n.t(HEADINGS[id])}
        language={language}
        paths={paths}
        structuredData={structuredDataOf[id](i18n.t, language)}
      />,
    ),
  };
}

/** The head of the empty page that opens every screen of the app. */
export const renderAppHead = (): string => {
  const t = i18n.getFixedT(DEFAULT_LANGUAGE);
  return renderToStaticMarkup(
    <PageHead
      title={t('APP_TITLE')}
      description={t('PAGE_LANDING_DESCRIPTION')}
      image={imageOf('landing', DEFAULT_LANGUAGE)}
      imageText={t(HEADINGS.LANDING)}
      language={DEFAULT_LANGUAGE}
    />,
  );
};

/** The head of the empty page behind a group's invite link, which people send to their friends. */
export const renderInviteHead = (language: Language): string => {
  const t = i18n.getFixedT(language);
  return renderToStaticMarkup(
    <PageHead
      title={t('PAGE_INVITE_TITLE')}
      description={t('PAGE_INVITE_DESCRIPTION')}
      image={imageOf('invite', language)}
      imageText={t('PAGE_INVITE_TITLE')}
      language={language}
    />,
  );
};
