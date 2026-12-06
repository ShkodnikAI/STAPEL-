import 'reactflow/dist/style.css';
import { createRoot } from 'react-dom/client';
import { createElement } from 'react';
import { App } from './app.tsx';

createRoot(document.getElementById('root')!).render(createElement(App));
