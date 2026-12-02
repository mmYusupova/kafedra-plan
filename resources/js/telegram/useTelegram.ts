import { useCallback, useEffect, useState } from 'react';

export interface TelegramContactEvent {
    status: string;
    response?: string;
    responseUnsafe?: {
        contact?: {
            phone_number?: string;
            user_id?: number;
        };
    };
}

interface TelegramWebApp {
    initData: string;
    initDataUnsafe?: {
        user?: { id: number; first_name?: string; last_name?: string; username?: string };
    };
    colorScheme?: 'light' | 'dark';
    ready: () => void;
    expand: () => void;
    requestContact?: (callback?: (sent: boolean, event?: TelegramContactEvent) => void) => void;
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

    const requestContact = useCallback(
        () =>
            new Promise<{ sent: boolean; event?: TelegramContactEvent }>((resolve, reject) => {
                if (!webApp?.requestContact) {
                    reject(new Error('requestContact is unavailable'));
                    return;
                }
                webApp.requestContact((sent, event) => {
                    resolve({ sent: Boolean(sent), event });
                });
            }),
        [webApp],
    );

    return {
        webApp,
        isTelegram: Boolean(webApp?.initData),
        initData: webApp?.initData ?? '',
        tgUser: webApp?.initDataUnsafe?.user ?? null,
        canRequestContact: Boolean(webApp?.requestContact),
        requestContact,
    };
}
