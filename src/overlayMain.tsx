import React from 'react';
import ReactDOM from 'react-dom/client';
import { OverlayCanvas } from './components/OverlayCanvas';

ReactDOM.createRoot(document.getElementById('overlay-root')!).render(
  <React.StrictMode>
    <OverlayCanvas />
  </React.StrictMode>
);
