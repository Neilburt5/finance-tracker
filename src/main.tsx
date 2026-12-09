import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/public-sans';
import App from './App';
import { repo } from './data/repository';
import { requestPersistentStorage } from './services/storagePersistence';
import './index.css';

void requestPersistentStorage();
void repo.ensureDefaultAccount();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
