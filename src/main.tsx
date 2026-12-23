import React from 'react';
import ReactDOM from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { App } from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SubscriptionProvider } from './context/SubscriptionContext';
import { LanguageProvider } from './context/LanguageContext';
import './index.css';

// Register lightweight offline Service Worker on non-Capacitor web origins in production
if (
  import.meta.env.PROD &&
  !Capacitor.isNativePlatform() &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('[BioCraft SW] Registration skipped:', err);
    });
  });
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary scopeLabel="BioCraft App">
      <LanguageProvider>
        <SubscriptionProvider>
          <App />
        </SubscriptionProvider>
      </LanguageProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
