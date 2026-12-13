import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource-variable/inter';
import './styles.css';
import { App } from './App';
import { lockPageZoom } from './lib/noZoom';
import { watchNoteTyping } from './lib/noteTyping';

lockPageZoom();
watchNoteTyping();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
