import { Drawer, List, Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { navigationItems } from '../config/navigation';
import NavItem from './NavItem';
import './app-drawer.scss';

interface AppDrawerProps {
  isExpanded: boolean;
  width: number;
}

const AppDrawer = ({ isExpanded, width }: AppDrawerProps) => {
  const { t } = useTranslation();

  return (
    <Drawer
      id='app-drawer'
      variant='permanent'
      slotProps={{
        paper: {
          className: 'drawer-paper',
          style: { width },
        },
      }}
    >
      <Box component='nav' className='drawer-content' aria-label={t('MAIN_NAVIGATION')}>
        <List component='div'>
          {navigationItems.map((item) => (
            <NavItem key={item.id} item={item} isExpanded={isExpanded} />
          ))}
        </List>
      </Box>
    </Drawer>
  );
};

export default AppDrawer;
