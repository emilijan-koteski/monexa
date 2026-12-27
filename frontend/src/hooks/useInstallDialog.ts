import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { InstallGuide } from '../enums/InstallGuide';
import { HOME_PATH } from '../navigation/appHistory';
import { detectInstallDevice, isInstalledApp } from '../utils/installDevice';
import { isAlreadyInstalled, useInstallState } from '../utils/installPrompt';
import { INSTALL_PARAM, mayAskToInstall, rememberInstallQuestion, whenPageIsQuiet } from '../utils/installQuestion';

const DONE_TOAST_ID = 'install-done';

/** Decides when the install dialog opens: by itself once in a visit, from an install link, or from the user menu. */
export function useInstallDialog() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pathname, search, hash, state } = useLocation();
  const { timesInstalled } = useInstallState();
  const [device] = useState(detectInstallDevice);
  const [opened, setOpened] = useState({ isOpen: false, isQuestion: false, timesInstalled });
  const isInstalled = isInstalledApp();
  const isLinkOpening = new URLSearchParams(search).has(INSTALL_PARAM);
  const isOpen = opened.isOpen && opened.timesInstalled === timesInstalled && !isLinkOpening;
  const isOnPhone = device.guide !== InstallGuide.COMPUTER;
  const canAsk = pathname === HOME_PATH && isOnPhone && !isInstalled && !isLinkOpening && !isOpen && timesInstalled === 0;

  const show = useCallback((isQuestion: boolean) => {
    rememberInstallQuestion();
    setOpened({ isOpen: true, isQuestion, timesInstalled });
  }, [timesInstalled]);

  const open = useCallback(() => show(false), [show]);
  const close = useCallback(() => setOpened((current) => ({ ...current, isOpen: false })), []);

  useEffect(() => {
    if (!isLinkOpening) {
      return;
    }
    const params = new URLSearchParams(search);
    params.delete(INSTALL_PARAM);
    navigate({ pathname, search: params.toString(), hash }, { replace: true, state });
    if (!isInstalled) {
      open();
    }
  }, [isLinkOpening, isInstalled, pathname, search, hash, state, navigate, open]);

  useEffect(() => {
    if (!canAsk || !mayAskToInstall()) {
      return;
    }
    let stopWaiting: (() => void) | null = null;
    let hasLeft = false;
    const isLoading = () => queryClient.isFetching() > 0;
    const ask = () => {
      if (mayAskToInstall()) {
        show(true);
      }
    };
    isAlreadyInstalled().then((already) => {
      if (!already && !hasLeft) {
        stopWaiting = whenPageIsQuiet(isLoading, ask);
      }
    });
    return () => {
      hasLeft = true;
      stopWaiting?.();
    };
  }, [canAsk, queryClient, show]);

  useEffect(() => {
    if (!isOnPhone) {
      return;
    }
    const announce = () => toast.success(t('INSTALL_DONE'), { toastId: DONE_TOAST_ID });
    window.addEventListener('appinstalled', announce);
    return () => window.removeEventListener('appinstalled', announce);
  }, [isOnPhone, t]);

  return { device, isInstalled, isOpen, isQuestion: opened.isQuestion, open, close };
}
