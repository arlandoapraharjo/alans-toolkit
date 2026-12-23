import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import { router } from './router';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { MorphTransitionHost } from './components/ui/MorphTransition';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
      <MorphTransitionHost />
    </ErrorBoundary>
  </React.StrictMode>
);
