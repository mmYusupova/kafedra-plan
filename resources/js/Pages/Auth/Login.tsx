import React, { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Lock, LogIn, Moon, Smartphone, Sun, User } from 'lucide-react';
import { useTelegram } from '@/telegram/useTelegram';
import { useTheme } from '@/theme/useTheme';

export default function Login() {
    const { t, i18n } = useTranslation();
    const { isTelegram, initData } = useTelegram();
    const { theme, toggleTheme } = useTheme();
    const [tgStatus, setTgStatus] = useState<'idle' | 'checking' | 'unlinked'>('idle');
    const { data, setData, post, processing, errors } = useForm({
        login: '',
        password: '',
    });

    useEffect(() => {
        if (isTelegram && initData) {
            setTgStatus('checking');
            axios
                .post('/auth/telegram', { initData })
                .then((res) => {
                    if (res.data?.redirect) {
                        window.location.href = res.data.redirect;
                    }
                })
                .catch(() => {
                    setTgStatus('unlinked');
                });
        }
    }, [isTelegram, initData]);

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
                    <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/60 p-3 text-sm text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                        <Smartphone className="w-4 h-4 animate-pulse" />
                        {t('auth.checkingTg')}
                    </div>
                )}

                {tgStatus === 'unlinked' && (
                    <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-800 dark:text-amber-200">
                        {t('auth.unlinkedTg')}
                    </div>
                )}

                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('auth.loginLabel')}</label>
                        <div className="relative">
                            <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                            <input
                                type="text"
                                value={data.login}
                                onChange={(e) => setData('login', e.target.value)}
                                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                                placeholder="admin / mudir / teacher1 / student1"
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

                <div className="border-t border-slate-200 dark:border-slate-800 pt-4 text-xs text-slate-500 space-y-1">
                    <div className="font-medium text-slate-700 dark:text-slate-300">{t('auth.demoAccounts')}</div>
                    <div className="grid grid-cols-2 gap-1.5">
                        {['admin', 'mudir', 'kotib', 'teacher1', 'student1'].map((u) => (
                            <button
                                key={u}
                                type="button"
                                onClick={() => setData({ login: u, password: 'password' })}
                                className="text-left px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 font-mono"
                            >
                                {u}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
