import { Language } from '../enums/Language';

export const SITE_URL = 'https://monexa.world';
export const DEFAULT_LANGUAGE = Language.EN;

export type PublicPageId = 'LANDING' | 'CHATBOT_GUIDE';

export interface PublicPage {
  id: PublicPageId;
  paths: Record<Language, string>;
}

export const PUBLIC_PAGES: PublicPage[] = [
  { id: 'LANDING', paths: { [Language.EN]: '/', [Language.MK]: '/mk' } },
  { id: 'CHATBOT_GUIDE', paths: { [Language.EN]: '/connect-chatbot', [Language.MK]: '/mk/connect-chatbot' } },
];

const withoutTrailingSlash = (pathname: string): string => pathname.replace(/\/+$/, '') || '/';

export const findPublicPage = (pathname: string): PublicPage | undefined =>
  PUBLIC_PAGES.find(({ paths }) => Object.values(paths).includes(withoutTrailingSlash(pathname)));

export const publicPath = (id: PublicPageId, language: string): string =>
  PUBLIC_PAGES.find((page) => page.id === id)!.paths[language as Language];

/** The language a public address stands for, unless it is the default one, which suits every visitor. */
export const languageOfAddress = (pathname: string): Language | undefined => {
  const paths = findPublicPage(pathname)?.paths;
  return Object.values(Language).find(
    (language) => language !== DEFAULT_LANGUAGE && paths?.[language] === withoutTrailingSlash(pathname),
  );
};
