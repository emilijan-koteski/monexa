import { Box, useMediaQuery, useTheme } from '@mui/material';
import { Outlet } from 'react-router';
import InstallDialog from '../components/install-dialog/InstallDialog';
import { useBudgetAlerts } from '../hooks/useBudgetAlerts';
import { useChallengeReminders } from '../hooks/useChallengeReminders';
import { useDrawerState } from '../hooks/useDrawerState';
import { useInstallDialog } from '../hooks/useInstallDialog';
import { useMissingCategoryRefresh } from '../hooks/useMissingCategoryRefresh';
import AppBottomNav from './AppBottomNav';
import AppHeader from './AppHeader';
import AppDrawer from './AppDrawer';
import './app-layout.scss';

const DRAWER_WIDTH_EXPANDED = 240;
const DRAWER_WIDTH_COLLAPSED = 64;

const AppLayout = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { isExpanded, toggleDrawer } = useDrawerState();
  const install = useInstallDialog();
  useBudgetAlerts();
  useChallengeReminders();
  useMissingCategoryRefresh();

  const drawerWidth = isExpanded ? DRAWER_WIDTH_EXPANDED : DRAWER_WIDTH_COLLAPSED;

  return (
    <Box id="app-layout">
      <AppHeader
        onMenuClick={isMobile ? undefined : toggleDrawer}
        onInstall={install.isInstalled ? undefined : install.open}
      />

      <Box className="layout-body">
        {!isMobile && <AppDrawer isExpanded={isExpanded} width={drawerWidth} />}

        <Box
          component="main"
          className="layout-main"
          sx={{
            marginLeft: isMobile ? 0 : `${drawerWidth}px`,
            transition: 'margin-left 0.3s ease',
          }}
        >
          <Outlet />
        </Box>
      </Box>

      {isMobile && <AppBottomNav />}

      <InstallDialog
        device={install.device}
        open={install.isOpen}
        isQuestion={install.isQuestion}
        onClose={install.close}
      />
    </Box>
  );
};

export default AppLayout;
