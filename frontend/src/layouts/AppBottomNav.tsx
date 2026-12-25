import { BottomNavigation, BottomNavigationAction, Box } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { bottomNavigationItems, isWithinSection } from '../config/navigation';
import { HOME_PATH } from '../navigation/appHistory';
import { useAppNavigation } from '../navigation/useAppNavigation';
import './app-bottom-nav.scss';

const AppBottomNav = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { openSection } = useAppNavigation();
  const currentPath = bottomNavigationItems.find((item) => isWithinSection(pathname, item.path))?.path ?? null;

  return (
    <Box component="nav" id="app-bottom-nav" aria-label={t('MAIN_NAVIGATION')}>
      <BottomNavigation value={currentPath} onChange={(_, path: string) => openSection(path)} showLabels>
        {bottomNavigationItems.map((item) => (
          <BottomNavigationAction
            key={item.id}
            value={item.path}
            label={t(item.label)}
            icon={<Box component="span" className="nav-icon"><FontAwesomeIcon icon={item.icon} /></Box>}
            className={item.path === HOME_PATH ? 'home-action' : undefined}
            disableRipple={item.path === HOME_PATH}
            aria-current={item.path === currentPath ? 'page' : undefined}
          />
        ))}
      </BottomNavigation>
    </Box>
  );
};

export default AppBottomNav;
