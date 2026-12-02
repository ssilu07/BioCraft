import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { SubscriptionProvider } from './context/SubscriptionContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <SubscriptionProvider>
      <App />
    </SubscriptionProvider>
  </React.StrictMode>
);
