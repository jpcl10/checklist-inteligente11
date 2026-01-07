import React from 'react';
import ReactDOM from 'react-dom/client';
import AppRouter from '@/AppRouter';
import './index.css';
import { initSentry } from '@/telemetry/sentry';
import '@/i18n';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

initSentry();

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <AppRouter />
  </React.StrictMode>,
);
