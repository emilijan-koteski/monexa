import './route-error-boundary.scss';
import { Component, type ReactNode } from 'react';
import { Button, Container } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useLocation } from 'react-router';
import { HOME_PATH } from '../../navigation/appHistory';
import EmptyState from '../empty-state/EmptyState';

interface BoundaryProps {
  resetKey: string;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

function RouteErrorFallback() {
  const { t } = useTranslation();

  return (
    <main>
      <Container maxWidth="sm" id="route-error" role="alert">
        <EmptyState
          title={t('PAGE_ERROR_TITLE')}
          titleComponent="h1"
          message={t('PAGE_ERROR_MESSAGE')}
          actions={
            <>
              <Button variant="contained" onClick={() => window.location.reload()}>{t('PAGE_ERROR_RELOAD')}</Button>
              <Button variant="outlined" component={RouterLink} to={HOME_PATH}>{t('HOME')}</Button>
            </>
          }
        />
      </Container>
    </main>
  );
}

class ErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(previousProps: BoundaryProps, previousState: BoundaryState) {
    if (previousState.hasError && previousProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    return this.state.hasError ? <RouteErrorFallback/> : this.props.children;
  }
}

/** Shows a reload prompt instead of a blank screen when a page fails, and tries again after the next navigation. */
function RouteErrorBoundary({ children }: { children: ReactNode }) {
  const { key } = useLocation();

  return <ErrorBoundary resetKey={key}>{children}</ErrorBoundary>;
}

export default RouteErrorBoundary;
