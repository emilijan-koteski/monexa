import { lazy, type ComponentType } from 'react';
import { sessionStorageUtils } from './storage';

type PageModule = { default: ComponentType };

const pendingUntilReload = () => new Promise<PageModule>(() => undefined);

/** Like React.lazy, but reloads the app once when a page's chunk is gone because a newer version was deployed. */
export const lazyPage = (load: () => Promise<PageModule>) =>
  lazy(async () => {
    try {
      const page = await load();
      sessionStorageUtils.clearReloadedForMissingPage();
      return page;
    } catch (error) {
      if (!navigator.onLine || sessionStorageUtils.hasReloadedForMissingPage()) {
        throw error;
      }
      sessionStorageUtils.setReloadedForMissingPage();
      window.location.reload();
      return pendingUntilReload();
    }
  });
