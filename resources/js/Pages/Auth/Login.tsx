import React, { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Lock, LogIn, Moon, Phone, ShieldCheck, Smartphone, Sun } from 'lucide-react';
import { useTelegram } from '@/telegram/useTelegram';
import { useTheme } from '@/theme/useTheme';

const DEMO_ACCOUNTS = [
    { phone: '+998901110001', label: 'Admin' },
    { phone: '+998901110002', label: 'Mudir' },
    { phone: '+998901110003', label: 'Kotib' },
    { phone: '+998901110004', label: 'Ustoz' },
    { phone: '+998901110006', label: 'Talaba' },
];

export default function Login() {
    const { t, i18n } = useTranslation();
    const { isTelegram, initData, canRequestContact, requestContact } = useTelegram();
    const { theme, toggleTheme } = useTheme();
    const [tgStatus, setTgStatus] = useState<'idle' | 'checking' | 'unlinked' | 'verifying'>('idle');
    const [tgError, setTgError] = useState<string | null>(null);
    const { data, setData, post, processing, errors } = useForm({
        login: '',
        password: '',
    });

    const tryTelegramAutoLogin = async () => {
        if (!initData) return false;
        try {
            const res = await axios.post('/auth/telegram', { initData });
            if (res.data?.redirect) {
                window.location.href = res.data.redirect;
                return true;
            }
        } catch {
            return false;
        }
        return false;
    };

    useEffect(() => {
        if (isTelegram && initData) {
            setTgStatus('checking');
            tryTelegramAutoLogin().then((ok) => {
                if (!ok) {
                    setTgStatus('unlinked');
                }
            });
        }
    }, [isTelegram, initData]);

    const handleSharePhone = async () => {
        if (!initData) return;
        setTgError(null);
        setTgStatus('verifying');

        try {
            const { sent, event } = await requestContact();
            if (!sent) {
                setTgStatus('unlinked');
                setTgError(t('auth.sharePhoneCancelled'));
                return;
            }

            if (event?.response) {
                const res = await axios.post('/auth/telegram-phone', {
                    initData,
                    contactResponse: event.response,
                });
                if (res.data?.redirect) {
                    window.location.href = res.data.redirect;
                    return;
                }
            } else {
                // Fallback for clients that deliver message.contact via bot webhook
                for (let attempt = 0; attempt < 6; attempt++) {
                    await new Promise((r) => setTimeout(r, 1200));
                    const ok = await tryTelegramAutoLogin();
                    if (ok) return;
                }
                setTgError(t('auth.sharePhoneNotFound'));
            }
        } catch (err) {
            if (axios.isAxiosError(err) && err.response?.data?.message) {
                setTgError(String(err.response.data.message));
            } else {
                setTgError(t('auth.sharePhoneNotFound'));
            }
        }

        setTgStatus('unlinked');
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login', {
            onSuccess: async () => {
                if (isTelegram && initData) {
                    try {
                        await axios.post('/auth/link-telegram', { initData });
                    } catch {
                        // Ignore if already linked
                    }
                }
            },
        });
    };

    const switchLang = (locale: string) => {
        i18n.changeLanguage(locale);
        router.post('/locale', { locale }, { preserveScroll: true });
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-4">
            <Head title={t('auth.title')} />
            <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl">
                            K
                        </div>
                        <div>
                            <h1 className="font-bold text-xl">{t('appName')}</h1>
                            <p className="text-xs text-slate-500">{t('appSubtitle')}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={toggleTheme}
                            title={theme === 'dark' ? t('theme.light') : t('theme.dark')}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
                        </button>
                        <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-xs">
                            {[
                                ['uz', "O'z"],
                                ['ru', 'Ру'],
                            ].map(([code, lbl]) => (
                                <button
                                    key={code}
                                    type="button"
                                    onClick={() => switchLang(code)}
                                    className={`px-2.5 py-1 ${i18n.language === code ? 'bg-indigo-600 text-white' : ''}`}
                                >
                                    {lbl}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {tgStatus === 'checking' && (
                    <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/60 p-4 text-sm text-indigo-700 dark:text-indigo-300 flex items-center gap-2.5">
                        <Smartphone className="w-5 h-5 animate-pulse shrink-0" />
                        <span>{t('auth.checkingTg')}</span>
                    </div>
                )}

                {isTelegram && (tgStatus === 'unlinked' || tgStatus === 'verifying') && (
                    <div className="space-y-4">
                        <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 p-4 space-y-2 text-sm text-indigo-900 dark:text-indigo-200">
                            <div className="flex items-center gap-2 font-semibold">
                                <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                                <span>{t('auth.sharePhoneBtn')}</span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                {t('auth.unlinkedTg')}
                            </p>
                        </div>

                        {tgError && (
                            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-700 dark:text-rose-200">
                                {tgError}
                            </div>
                        )}

                        {canRequestContact ? (
                            <button
                                type="button"
                                onClick={handleSharePhone}
                                disabled={tgStatus === 'verifying'}
                                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition disabled:opacity-60"
                            >
                                <Phone className="w-4 h-4" />
                                {tgStatus === 'verifying' ? t('auth.sharePhoneChecking') : t('auth.sharePhoneBtn')}
                            </button>
                        ) : (
                            <div className="space-y-2">
                                <p className="text-xs text-amber-700 dark:text-amber-300">
                                    {t('auth.sharePhoneUnsupported')}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTgStatus('checking');
                                        tryTelegramAutoLogin().then((ok) => {
                                            if (!ok) setTgStatus('unlinked');
                                        });
                                    }}
                                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm"
                                >
                                    {t('auth.retryCheckTg')}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {!isTelegram && (
                    <>
                        <form onSubmit={submit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">{t('auth.loginLabel')}</label>
                                <div className="relative">
                                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                                    <input
                                        type="tel"
                                        inputMode="tel"
                                        value={data.login}
                                        onChange={(e) => setData('login', e.target.value)}
                                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                                        placeholder={t('auth.loginPlaceholder')}
                                        required
                                    />
                                </div>
                                {errors.login && <p className="text-xs text-rose-600 mt-1">{errors.login}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">{t('auth.passwordLabel')}</label>
                                <div className="relative">
                                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                                    <input
                                        type="password"
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                                        placeholder="••••••••"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
                            >
                                <LogIn className="w-4 h-4" />
                                {t('auth.submit')}
                            </button>
                        </form>

                        <div className="border-t border-slate-200 dark:border-slate-800 pt-4 text-xs text-slate-500 space-y-1.5">
                            <div className="font-medium text-slate-700 dark:text-slate-300">{t('auth.demoAccounts')}</div>
                            <div className="grid grid-cols-2 gap-1.5">
                                {DEMO_ACCOUNTS.map((acc) => (
                                    <button
                                        key={acc.phone}
                                        type="button"
                                        onClick={() => setData({ login: acc.phone, password: 'password' })}
                                        className="text-left px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 font-mono truncate"
                                    >
                                        <span className="font-sans font-medium text-slate-600 dark:text-slate-300 mr-1">{acc.label}:</span>
                                        {acc.phone}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
