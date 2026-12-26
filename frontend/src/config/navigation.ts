import { faHome, faChartPie, faChartBar, faPeopleGroup, faWallet } from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';

export type NavigationItem = {
  id: string;
  label: string;
  icon: IconDefinition;
  path?: string;
  children?: NavigationItem[];
};

/** Tells whether a path is the given section or a screen inside it. */
export const isWithinSection = (pathname: string, section?: string): boolean =>
  section !== undefined && (pathname === section || pathname.startsWith(`${section}/`));

/** Puts Home in the middle, where the bottom bar raises it. */
const withHomeInMiddle = ([home, ...others]: NavigationItem[]): NavigationItem[] => {
  const middle = Math.floor(others.length / 2);
  return [...others.slice(0, middle), home, ...others.slice(middle)];
};

export const navigationItems: NavigationItem[] = [
  {
    id: 'home',
    label: 'HOME',
    icon: faHome,
    path: '/home'
  },
  {
    id: 'groups',
    label: 'GROUPS',
    icon: faPeopleGroup,
    path: '/groups'
  },
  {
    id: 'categories',
    label: 'CATEGORIES',
    icon: faChartPie,
    path: '/categories'
  },
  {
    id: 'budgets',
    label: 'BUDGETS',
    icon: faWallet,
    path: '/budgets'
  },
  {
    id: 'insights',
    label: 'INSIGHTS',
    icon: faChartBar,
    path: '/insights'
  },
];

export const bottomNavigationItems = withHomeInMiddle(navigationItems);
