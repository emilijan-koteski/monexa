import { useSyncExternalStore } from 'react';

type InstallOutcome = 'accepted' | 'dismissed' | 'failed';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallState {
  prompt: BeforeInstallPromptEvent | null;
  timesInstalled: number;
}

let state: InstallState = { prompt: null, timesInstalled: 0 };
const listeners = new Set<() => void>();

const setState = (next: InstallState): void => {
  state = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Keeps the browser's offer to install the app. Call it before the app mounts, because the offer comes only once. */
export function listenForInstall(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    setState({ ...state, prompt: event as BeforeInstallPromptEvent });
  });
  window.addEventListener('appinstalled', () => setState({ prompt: null, timesInstalled: state.timesInstalled + 1 }));
}

export const useInstallState = (): InstallState => useSyncExternalStore(subscribe, () => state);

/** Opens the browser's own install window. The offer behind it works once, whatever the user chooses. */
export async function openInstallPrompt(): Promise<InstallOutcome> {
  const { prompt } = state;
  if (!prompt) {
    return 'failed';
  }
  try {
    await prompt.prompt();
    return (await prompt.userChoice).outcome;
  } catch {
    return 'failed';
  } finally {
    if (state.prompt === prompt) {
      setState({ ...state, prompt: null });
    }
  }
}

/** Asks Android whether the app is already on the device. Other systems do not say, which counts as no. */
export async function isAlreadyInstalled(): Promise<boolean> {
  const { getInstalledRelatedApps } = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
  try {
    return ((await getInstalledRelatedApps?.call(navigator)) ?? []).length > 0;
  } catch {
    return false;
  }
}
