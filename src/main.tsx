import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/design-system';
import { ConverixProvider } from '@/sdk/converix';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConverixProvider>
      <App />
    </ConverixProvider>
  </StrictMode>,
);
