import './bootstrap';
import '../css/app.css';
import './i18n';

import React from 'react';
import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';

const pages = import.meta.glob('./Pages/**/*.tsx') as Record<string, () => Promise<{ default: React.ComponentType }>>;

createInertiaApp({
    title: (title) => (title ? `${title} — KafedraProfi` : 'KafedraProfi'),
    resolve: async (name) => {
        const loader = pages[`./Pages/${name}.tsx`];
        if (!loader) {
            throw new Error(`Inertia page not found: ${name}`);
        }
        const mod = await loader();
        return mod.default;
    },
    setup({ el, App, props }) {
        if (el) {
            createRoot(el).render(<App {...props} />);
        }
    },
});
