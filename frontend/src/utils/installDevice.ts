import { InstallGuide } from '../enums/InstallGuide';

export interface InstallDevice {
  guide: InstallGuide;
  isApple: boolean;
  browser: string;
  hostApp: string | null;
}

const IN_APP_BROWSERS: [RegExp, string][] = [
  [/MicroMessenger/, 'WeChat'],
  [/Barcelona/, 'Threads'],
  [/Instagram/, 'Instagram'],
  [/Messenger|Orca-Android/i, 'Messenger'],
  [/FBAN|FBAV|FB_IAB/, 'Facebook'],
  [/TikTok|musical_ly|BytedanceWebview|trill_/i, 'TikTok'],
  [/Snapchat/, 'Snapchat'],
  [/LinkedInApp/, 'LinkedIn'],
  [/Twitter/, 'X'],
  [/Pinterest/, 'Pinterest'],
  [/Viber/, 'Viber'],
  [/\bLine\//, 'LINE'],
  [/\bGSA\//, 'Google'],
];
const OTHER_APPLE_BROWSERS = /FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|Ddg\/|YaBrowser|Brave|Vivaldi/;
const OTHER_ANDROID_BROWSERS =
  /Firefox|SamsungBrowser|EdgA?\/|OPR\/|Opera|DuckDuckGo|Ddg\/|YaBrowser|UCBrowser|Brave|Vivaldi|HuaweiBrowser|MiuiBrowser|HeyTapBrowser|VivoBrowser|Whale|Silk/;
const INSTALLED_DISPLAY_MODES = ['standalone', 'minimal-ui', 'window-controls-overlay'];
const SMALLEST_TABLET_PX = 600;
const SAFARI_WITH_PAGE_MENU = 27;
const SAFARI_WITH_MORE_BUTTON = 26;
const CHROME_WITH_RENAMED_MENU = 150;

const versionIn = (userAgent: string, pattern: RegExp): number => Number(pattern.exec(userAgent)?.[1] ?? 0);

const isTouchFirst = (): boolean => window.matchMedia('(pointer: coarse)').matches;

/** Recognizes iPhones and iPads, also when they call themselves a Mac, which has no touch screen. */
const isAppleMobile = (userAgent: string): boolean =>
  /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1);

/** Recognizes Android, also on tablets that call themselves a Linux computer. Chromebooks stay computers. */
const isAndroid = (userAgent: string): boolean =>
  !/CrOS/.test(userAgent) && (/Android/.test(userAgent) || (/Linux/.test(userAgent) && isTouchFirst()));

const isIPhone = (userAgent: string): boolean =>
  /iPhone|iPod/.test(userAgent) ||
  (!/iPad/.test(userAgent) && Math.min(window.screen.width, window.screen.height) < SMALLEST_TABLET_PX);

function appleGuide(userAgent: string): InstallGuide {
  if (/CriOS/.test(userAgent)) {
    return InstallGuide.APPLE_CHROME;
  }
  if (OTHER_APPLE_BROWSERS.test(userAgent)) {
    return InstallGuide.APPLE_OTHER;
  }
  const version = versionIn(userAgent, /Version\/(\d+)/);
  if (!isIPhone(userAgent)) {
    return version >= SAFARI_WITH_MORE_BUTTON ? InstallGuide.IPAD_SAFARI : InstallGuide.IPAD_SAFARI_OLD;
  }
  if (version >= SAFARI_WITH_PAGE_MENU) {
    return InstallGuide.IPHONE_SAFARI;
  }
  return version === SAFARI_WITH_MORE_BUTTON ? InstallGuide.IPHONE_SAFARI_26 : InstallGuide.IPHONE_SAFARI_OLD;
}

function androidGuide(userAgent: string): InstallGuide {
  const version = versionIn(userAgent, /Chrome\/(\d+)/);
  if (version === 0 || OTHER_ANDROID_BROWSERS.test(userAgent)) {
    return InstallGuide.ANDROID_OTHER;
  }
  return version >= CHROME_WITH_RENAMED_MENU ? InstallGuide.ANDROID_CHROME : InstallGuide.ANDROID_CHROME_OLD;
}

/** Finds out which way of installing the app suits this device and browser. */
export function detectInstallDevice(): InstallDevice {
  const { userAgent } = navigator;
  const isApple = isAppleMobile(userAgent);
  const browser = isApple ? 'Safari' : 'Chrome';
  if (!isApple && !isAndroid(userAgent)) {
    return { guide: InstallGuide.COMPUTER, isApple, browser, hostApp: null };
  }
  const hostApp = IN_APP_BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1] ?? null;
  const isUnknownWebView = isApple ? !/Safari\//.test(userAgent) : /; wv\)/.test(userAgent);
  if (hostApp || isUnknownWebView) {
    return { guide: InstallGuide.IN_APP_BROWSER, isApple, browser, hostApp };
  }
  return { guide: isApple ? appleGuide(userAgent) : androidGuide(userAgent), isApple, browser, hostApp: null };
}

/** Tells whether the page runs as the installed app and not in a browser tab. */
export const isInstalledApp = (): boolean =>
  INSTALLED_DISPLAY_MODES.some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches) ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
