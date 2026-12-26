import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { HOME_PATH } from '../../navigation/appHistory';
import { useAppNavigation } from '../../navigation/useAppNavigation';
import { tokenUtils } from '../../utils/tokenUtils';
import { sessionStorageUtils } from '../../utils/storage';

const AuthenticatedRedirect = () => {
  const { openAfterSignIn } = useAppNavigation();
  const [destination] = useState(() => sessionStorageUtils.getReturnTo() ?? HOME_PATH);

  useEffect(() => openAfterSignIn(destination), [openAfterSignIn, destination]);

  return null;
};

const AuthRoute = () => {
  if (tokenUtils.isAuthenticated()) {
    return <AuthenticatedRedirect />;
  }

  return <Outlet />;
};

export default AuthRoute;
