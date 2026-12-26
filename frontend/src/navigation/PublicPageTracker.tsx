import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { findPublicPage, SITE_URL } from '../config/publicPages';
import type { Language } from '../enums/Language';
import { tokenUtils } from '../utils/tokenUtils';

const CANONICAL_SELECTOR = 'link[rel="canonical"]';

/** Tells browsers and share menus which address stands for the page, or that the page itself does. */
function setCanonicalAddress(path?: string) {
  const current = document.head.querySelector<HTMLLinkElement>(CANONICAL_SELECTOR);
  if (!path) {
    current?.remove();
    return;
  }
  const link = current ?? document.createElement('link');
  link.rel = 'canonical';
  link.href = SITE_URL + path;
  document.head.append(link);
}

/** Keeps the address, the title and the canonical link of a public page in the language it is shown in. */
function PublicPageTracker() {
  const { pathname, search, hash } = useLocation();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const page = findPublicPage(pathname);
  const path = page?.paths[i18n.language as Language];
  const title = page ? t(`PAGE_${page.id}_TITLE`) : t('APP_TITLE');

  useEffect(() => {
    if (path && path !== pathname && !tokenUtils.isAuthenticated()) {
      navigate({ pathname: path, search, hash }, { replace: true });
    }
  }, [path, pathname, search, hash, navigate]);

  useEffect(() => {
    document.title = title;
    setCanonicalAddress(path);
  }, [title, path]);

  return null;
}

export default PublicPageTracker;
