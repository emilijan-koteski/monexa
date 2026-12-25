import { Drawer, List, Box } from '@mui/material';
import { navigationItems } from '../config/navigation';
import NavItem from './NavItem';
import './app-drawer.scss';

interface AppDrawerProps {
  isExpanded: boolean;
  width: number;
}

const AppDrawer = ({ isExpanded, width }: AppDrawerProps) => (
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
    <Box className='drawer-content'>
      <List>
        {navigationItems.map((item) => (
          <NavItem key={item.id} item={item} isExpanded={isExpanded} />
        ))}
      </List>
    </Box>
  </Drawer>
);

export default AppDrawer;
