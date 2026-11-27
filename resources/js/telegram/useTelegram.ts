import { useEffect, useState } from 'react';

interface TelegramWebApp {
    initData: string;
    initDataUnsafe?: {
        user?: { id: number; first_name?: string; last_name?: string; username?: string };
    };
    colorScheme?: 'light' | 'dark';
    ready: () => void;
    expand: () => void;
    BackButton?: {
        show: () => void;
        hide: () => void;
        onClick: (cb: () => void) => void;
        offClick: (cb: () => void) => void;
    };
}

declare global {
    interface Window {
        Telegram?: {
            WebApp?: TelegramWebApp;
        };
    }
}

export function useTelegram() {
    const [webApp, setWebApp] = useState<TelegramWebApp | null>(null);

    useEffect(() => {
        const tg = window.Telegram?.WebApp;
        if (tg) {
            tg.ready();
            tg.expand();
            setWebApp(tg);
            if (!window.localStorage.getItem('kafedraprofi_theme') && tg.colorScheme) {
                document.documentElement.classList.toggle('dark', tg.colorScheme === 'dark');
            }
        }
    }, []);

    return {
        webApp,
        isTelegram: Boolean(webApp?.initData),
        initData: webApp?.initData ?? '',
        tgUser: webApp?.initDataUnsafe?.user ?? null,
    };
}
