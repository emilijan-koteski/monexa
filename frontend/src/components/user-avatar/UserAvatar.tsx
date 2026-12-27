import { useState } from 'react';
import { Avatar, Box, ButtonBase, Divider, Menu, MenuItem, Typography, useMediaQuery, useTheme } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faCog, faMobileScreenButton, faSignOutAlt } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from 'react-router';
import { useLogout } from '../../services/authService';
import './user-avatar.scss';
import { useUser } from '../../services/userService.ts';

interface UserAvatarProps {
  onInstall?: () => void;
}

const UserAvatar = ({ onInstall }: UserAvatarProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const user = useUser();
  const logoutMutation = useLogout();

  const isProfileActive = location.pathname === '/profile' || location.pathname.startsWith('/profile/');
  const isSettingsActive = location.pathname === '/settings' || location.pathname.startsWith('/settings/');

  const profileClasses = ['menu-item', isProfileActive && 'active'].filter(Boolean).join(' ');
  const settingsClasses = ['menu-item', isSettingsActive && 'active'].filter(Boolean).join(' ');

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleProfile = () => {
    navigate('/profile');
    handleClose();
  };

  const handleSettings = () => {
    navigate('/settings');
    handleClose();
  };

  const handleInstall = () => {
    onInstall?.();
    handleClose();
  };

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        navigate('/login');
      },
    });
    handleClose();
  };

  if (!user) return null;

  const userInitial = user.name.charAt(0).toUpperCase();

  return (
    <div id="user-avatar">
      <ButtonBase
        onClick={handleClick}
        className="avatar-container"
        aria-label={t('ACCOUNT_MENU', { name: user.name })}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? 'account-menu' : undefined}
        disableRipple
      >
        <Avatar className="avatar">
          {userInitial}
        </Avatar>
        {!isMobile && (
          <Typography variant="body2" component="span" className="user-name">
            {user.name}
          </Typography>
        )}
      </ButtonBase>

      <Menu
        id="account-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        className="avatar-menu"
      >
        <MenuItem onClick={handleProfile} className={profileClasses}>
          <Box className="menu-item-content">
            <FontAwesomeIcon icon={faUser} size="sm" className="menu-icon" />
            <Typography variant="body2" className="menu-text">
              {t('PROFILE')}
            </Typography>
          </Box>
        </MenuItem>

        <MenuItem onClick={handleSettings} className={settingsClasses}>
          <Box className="menu-item-content">
            <FontAwesomeIcon icon={faCog} size="sm" className="menu-icon" />
            <Typography variant="body2" className="menu-text">
              {t('SETTINGS')}
            </Typography>
          </Box>
        </MenuItem>

        {onInstall && (
          <MenuItem onClick={handleInstall} className="menu-item">
            <Box className="menu-item-content">
              <FontAwesomeIcon icon={faMobileScreenButton} size="sm" className="menu-icon" />
              <Typography variant="body2" className="menu-text">
                {t('INSTALL_APP')}
              </Typography>
            </Box>
          </MenuItem>
        )}

        <Divider className="menu-divider" />

        <MenuItem onClick={handleLogout} className="menu-item">
          <Box className="menu-item-content">
            <FontAwesomeIcon icon={faSignOutAlt} size="sm" className="menu-icon" />
            <Typography variant="body2" className="menu-text">
              {t('LOGOUT')}
            </Typography>
          </Box>
        </MenuItem>
      </Menu>
    </div>
  );
};

export default UserAvatar;
