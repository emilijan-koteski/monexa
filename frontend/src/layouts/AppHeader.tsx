import { AppBar, IconButton, Toolbar, Typography, Box } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBars } from '@fortawesome/free-solid-svg-icons';
import UserAvatar from '../components/user-avatar/UserAvatar';
import { useTranslation } from 'react-i18next';
import './app-header.scss';

interface AppHeaderProps {
  onMenuClick?: () => void;
  onInstall?: () => void;
}

const AppHeader = ({ onMenuClick, onInstall }: AppHeaderProps) => {
  const { t } = useTranslation();

  return (
    <AppBar id="app-header" elevation={0}>
      <Toolbar className="header-toolbar">
        <Box className="header-lhs">
          {onMenuClick && (
            <IconButton
              className="menu-button"
              onClick={onMenuClick}
              aria-label={t('OPEN_MENU')}
            >
              <FontAwesomeIcon icon={faBars} />
            </IconButton>
          )}

          <Typography variant="h5" noWrap component="div" className="app-title">
            {t('APP_TITLE')}
          </Typography>
        </Box>

        <Box className="header-rhs">
          <UserAvatar onInstall={onInstall} />
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default AppHeader;
