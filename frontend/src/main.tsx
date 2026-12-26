import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import '@fontsource/tilt-neon/index.css';
import '@fontsource-variable/nunito/index.css';
import '@fontsource/roboto/index.css';
import './i18n.ts';
import App from './App.tsx';
import { configureValidation } from './config/validation';
import { seedHistory } from './navigation/appHistory';
import { startScrollMemory } from './navigation/scrollMemory';

configureValidation();
startScrollMemory();
seedHistory();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App/>
  </StrictMode>,
);
