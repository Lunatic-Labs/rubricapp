import React from 'react';
import ReactDOM from 'react-dom/client';
import './SBStyles.css';
import App from './App'
// Side-effect import: attaches the beforeinstallprompt/appinstalled
// listeners as early as possible, before React renders -- see
// src/utils/installPrompt.ts for why that timing matters.
import './utils/installPrompt';


const rootElement = document.getElementById('root');
if (rootElement) {
    const root = ReactDOM.createRoot(rootElement);
    root.render(
        <App />
    );
}
