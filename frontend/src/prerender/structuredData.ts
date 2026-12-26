import type { TFunction } from 'i18next';
import { type PublicPageId, publicPath, SITE_URL } from '../config/publicPages';
import { Language } from '../enums/Language';

const SOURCE_CODE_URL = 'https://github.com/emilijan-koteski/monexa';
const ORGANIZATION_ID = `${SITE_URL}/#organization`;

const describeLanding = (t: TFunction, language: Language): object => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'Monexa',
      alternateName: ['Монекса', 'monexa.world'],
      url: `${SITE_URL}/`,
      publisher: { '@id': ORGANIZATION_ID },
    },
    {
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: 'Monexa',
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/icon-512.png`,
      sameAs: [SOURCE_CODE_URL],
    },
    {
      '@type': 'WebApplication',
      name: 'Monexa',
      url: SITE_URL + publicPath('LANDING', language),
      description: t('PAGE_LANDING_DESCRIPTION'),
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any',
      inLanguage: Object.values(Language).map((code) => code.toLowerCase()),
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      publisher: { '@id': ORGANIZATION_ID },
    },
  ],
});

const describeChatbotGuide = (t: TFunction, language: Language): object => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: t('APP_TITLE'), item: SITE_URL + publicPath('LANDING', language) },
    { '@type': 'ListItem', position: 2, name: t('CHATBOT_GUIDE_TITLE') },
  ],
});

export const structuredDataOf: Record<PublicPageId, (t: TFunction, language: Language) => object> = {
  LANDING: describeLanding,
  CHATBOT_GUIDE: describeChatbotGuide,
};
