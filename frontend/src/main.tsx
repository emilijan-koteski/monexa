import {StrictMode} from 'react';
import {createRoot, hydrateRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router';
import {config} from '@fortawesome/fontawesome-svg-core';
import '@fortawesome/fontawesome-svg-core/styles.css';
import '@fontsource/tilt-neon/index.css';
import '@fontsource-variable/nunito/index.css';
import '@fontsource/roboto/index.css';
import './i18n.ts';
import App from './App.tsx';
import './styles/prerender.scss';
import { configureValidation } from './config/validation';
import { seedHistory } from './navigation/appHistory';
import { startScrollMemory } from './navigation/scrollMemory';
import { listenForInstall } from './utils/installPrompt';

const OTHER_VISITOR = 'other-visitor';

config.autoAddCss = false;
listenForInstall();
configureValidation();
startScrollMemory();
seedHistory();

const page = document.documentElement;
const container = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App/>
    </BrowserRouter>
  </StrictMode>
);

if (container.hasChildNodes() && !page.classList.contains(OTHER_VISITOR)) {
  hydrateRoot(container, app);
} else {
  container.replaceChildren();
  page.classList.remove(OTHER_VISITOR);
  createRoot(container).render(app);
}
