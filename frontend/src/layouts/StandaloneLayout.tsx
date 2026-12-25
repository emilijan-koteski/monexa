import { Outlet } from 'react-router';

/** Main landmark for pages that are shown without the app's header and navigation. */
const StandaloneLayout = () => (
  <main>
    <Outlet />
  </main>
);

export default StandaloneLayout;
