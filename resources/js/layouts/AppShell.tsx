import React, { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import {
    Bell,
    BookOpenCheck,
    Building2,
    CalendarDays,
    CheckSquare,
    FileBarChart2,
    FolderOpen,
    GraduationCap,
    LayoutDashboard,
    LogOut,
    Menu,
    Moon,
    Search,
    Settings,
    Sparkles,
    Sun,
    UserCircle2,
    Users,
    Video,
    X,
} from 'lucide-react';
import { LocaleCode, SharedProps } from '@/types';
import { useTelegram } from '@/telegram/useTelegram';
import { useTheme } from '@/theme/useTheme';

interface AppShellProps {
    title: string;
    children: React.ReactNode;
}

export function AppShell({ title, children }: AppShellProps) {
    const { props, url } = usePage<SharedProps>();
    const { auth, locale, unreadNotificationsCount, flash } = props;
    const user = auth.user;
    const { t, i18n } = useTranslation();
    const { webApp, isTelegram } = useTelegram();
    const { theme, toggleTheme } = useTheme();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [searchText, setSearchText] = useState('');

    const deptTitle = i18n.language === 'ru'
        ? (user?.department?.name_ru ?? user?.department?.name_uz)
        : user?.department?.name_uz;

    useEffect(() => {
        const backBtn = webApp?.BackButton;
        if (!backBtn) return;

        const isRoot = url === '/dashboard' || url === '/student/subject-selection';
        if (isRoot) {
            backBtn.hide();
            return;
        }

        const goBack = () => window.history.back();
        backBtn.show();
        backBtn.onClick(goBack);
        return () => {
            backBtn.offClick(goBack);
        };
    }, [webApp, url]);

    useEffect(() => {
        if (locale && i18n.language !== locale) {
            i18n.changeLanguage(locale);
        }
    }, [locale, i18n]);

    const switchLocale = (newLocale: LocaleCode) => {
        i18n.changeLanguage(newLocale);
        router.post('/locale', { locale: newLocale }, { preserveScroll: true });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchText.trim()) {
            setDrawerOpen(false);
            router.get('/search', { q: searchText.trim() });
        }
    };

    const navItems = user?.role === 'student'
        ? [
              { href: '/student/subject-selection', label: t('nav.subjectSelection'), icon: BookOpenCheck },
              { href: '/notifications', label: t('nav.notifications'), icon: Bell, badge: unreadNotificationsCount },
              { href: '/profile', label: t('nav.profile'), icon: UserCircle2 },
          ]
        : [
              { href: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
              { href: '/teachers', label: t('nav.teachers'), icon: Users },
              { href: '/annual-plans', label: t('nav.annualPlans'), icon: CalendarDays },
              { href: '/tasks', label: t('nav.tasks'), icon: CheckSquare },
              { href: '/ttj', label: t('nav.ttj'), icon: Building2 },
              { href: '/independent-study', label: t('nav.independentStudy'), icon: GraduationCap },
              ...(user && ['admin', 'department_head', 'secretary'].includes(user.role)
                  ? [{ href: '/subject-selection/manage', label: t('nav.subjectSelectionManage'), icon: BookOpenCheck }]
                  : []),
              { href: '/academic-activities', label: t('nav.academicActivities'), icon: Sparkles },
              { href: '/meetings', label: t('nav.meetings'), icon: Video },
              { href: '/reports', label: t('nav.reports'), icon: FileBarChart2 },
              { href: '/documents', label: t('nav.documents'), icon: FolderOpen },
              { href: '/notifications', label: t('nav.notifications'), icon: Bell, badge: unreadNotificationsCount },
              ...(user?.role === 'admin' ? [{ href: '/admin', label: t('nav.admin'), icon: Settings }] : []),
              { href: '/profile', label: t('nav.profile'), icon: UserCircle2 },
          ];

    return (
        <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-indigo-950 text-white shadow-xl">
                <div className="px-5 py-4 border-b border-indigo-900 flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-lg">
                        K
                    </div>
                    <div>
                        <div className="font-bold tracking-tight text-base">{t('appName')}</div>
                        <div className="text-[11px] text-indigo-300 truncate max-w-[160px]">
                            {deptTitle ?? t('appSubtitle')}
                        </div>
                    </div>
                </div>

                <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const active = url.startsWith(item.href);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                                    active
                                        ? 'bg-indigo-600 text-white shadow-sm'
                                        : 'text-indigo-200 hover:bg-indigo-900/70 hover:text-white'
                                }`}
                            >
                                <span className="flex items-center gap-3">
                                    <Icon className="w-4 h-4 shrink-0" />
                                    <span>{item.label}</span>
                                </span>
                                {item.badge ? (
                                    <span className="px-2 py-0.5 text-xs rounded-full bg-rose-500 text-white">
                                        {item.badge}
                                    </span>
                                ) : null}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-indigo-900 space-y-2.5">
                    <Link href="/profile" className="block rounded-xl p-2 -mx-2 hover:bg-indigo-900/70 transition">
                        <div className="text-xs font-medium text-white truncate">{user?.name}</div>
                        <div className="text-[11px] text-indigo-300">
                            {user ? t(`roles.${user.role}`) : ''} {isTelegram ? '• TMA' : ''}
                        </div>
                    </Link>
                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-xs font-medium text-indigo-100"
                    >
                        <LogOut className="w-3.5 h-3.5" />
                        {t('nav.logout')}
                    </Link>
                </div>
            </aside>

            {/* Mobile Drawer for Phone & Telegram Mini App */}
            {drawerOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
                    <div className="relative w-76 max-w-[85vw] bg-indigo-950 text-white flex flex-col h-full p-4 z-10 shadow-2xl">
                        <div className="flex items-center justify-between pb-3 border-b border-indigo-900">
                            <Link href="/profile" onClick={() => setDrawerOpen(false)} className="flex items-center gap-2.5 min-w-0">
                                <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0">
                                    <UserCircle2 className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="font-semibold text-sm truncate">{user?.name}</div>
                                    <div className="text-[11px] text-indigo-300">{user ? t(`roles.${user.role}`) : ''}</div>
                                </div>
                            </Link>
                            <button onClick={() => setDrawerOpen(false)} className="p-2 rounded-xl hover:bg-indigo-900">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {user?.role !== 'student' && (
                            <form onSubmit={handleSearch} className="mt-3 relative">
                                <Search className="w-4 h-4 text-indigo-300 absolute left-3 top-2.5" />
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder={t('common.searchPlaceholder')}
                                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-indigo-900/70 border border-indigo-800 text-sm text-white placeholder-indigo-300 focus:outline-none"
                                />
                            </form>
                        )}

                        <nav className="flex-1 overflow-y-auto py-3 space-y-1">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                const active = url.startsWith(item.href);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setDrawerOpen(false)}
                                        className={`flex items-center justify-between px-3 py-3 rounded-xl text-sm ${
                                            active ? 'bg-indigo-600 text-white font-medium' : 'text-indigo-100 hover:bg-indigo-900'
                                        }`}
                                    >
                                        <span className="flex items-center gap-3">
                                            <Icon className="w-4 h-4" />
                                            {item.label}
                                        </span>
                                        {item.badge ? (
                                            <span className="px-2 py-0.5 text-xs rounded-full bg-rose-500 text-white">
                                                {item.badge}
                                            </span>
                                        ) : null}
                                    </Link>
                                );
                            })}
                        </nav>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-900 text-sm font-medium"
                        >
                            <LogOut className="w-4 h-4" />
                            {t('nav.logout')}
                        </Link>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-0">
                <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                        <button
                            onClick={() => setDrawerOpen(true)}
                            className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 active:scale-95 transition"
                            aria-label="Menu"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <h1 className="text-sm sm:text-lg font-semibold truncate">{title}</h1>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        {user?.role !== 'student' && (
                            <form onSubmit={handleSearch} className="hidden md:flex items-center relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3" />
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder={t('common.searchPlaceholder')}
                                    className="pl-9 pr-3 py-1.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-44 lg:w-60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </form>
                        )}

                        {/* Light / Dark Mode Toggle */}
                        <button
                            type="button"
                            onClick={toggleTheme}
                            title={theme === 'dark' ? t('theme.light') : t('theme.dark')}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
                        </button>

                        {/* 2-Language Switcher (UZ Latin / RU) */}
                        <div className="flex rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden text-xs font-medium">
                            {(
                                [
                                    ['uz', "O'z"],
                                    ['ru', 'Ру'],
                                ] as [LocaleCode, string][]
                            ).map(([code, label]) => (
                                <button
                                    key={code}
                                    type="button"
                                    onClick={() => switchLocale(code)}
                                    className={`px-2 sm:px-2.5 py-1.5 transition ${
                                        i18n.language === code
                                            ? 'bg-indigo-600 text-white'
                                            : 'bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <Link
                            href="/notifications"
                            className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                            <Bell className="w-4 h-4" />
                            {unreadNotificationsCount > 0 && (
                                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-rose-600 text-white text-[10px] flex items-center justify-center">
                                    {unreadNotificationsCount}
                                </span>
                            )}
                        </Link>

                        <Link
                            href="/profile"
                            title={t('nav.profile')}
                            className={`p-2 rounded-xl border transition ${
                                url.startsWith('/profile')
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                        >
                            <UserCircle2 className="w-4 h-4" />
                        </Link>
                    </div>
                </header>

                <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-4">
                    {flash?.success && (
                        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
                            {flash.success}
                        </div>
                    )}
                    {flash?.error && (
                        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-800 dark:text-rose-200">
                            {flash.error}
                        </div>
                    )}
                    {children}
                </main>
            </div>

            {/* Bottom Navigation Bar for Mobile & Telegram Mini App */}
            <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 flex justify-around pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))]">
                {(user?.role === 'student'
                    ? [
                          { href: '/student/subject-selection', label: t('nav.subjectSelection'), icon: BookOpenCheck },
                          { href: '/notifications', label: t('nav.notifications'), icon: Bell },
                          { href: '/profile', label: t('nav.profile'), icon: UserCircle2 },
                      ]
                    : [
                          { href: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
                          { href: '/tasks', label: t('nav.tasks'), icon: CheckSquare },
                          { href: '/ttj', label: 'TTJ', icon: Building2 },
                          { href: '/meetings', label: t('nav.meetings'), icon: Video },
                          { href: '/profile', label: t('nav.profile'), icon: UserCircle2 },
                      ]
                ).map((tab) => {
                    const Icon = tab.icon;
                    const active = url.startsWith(tab.href);
                    return (
                        <Link
                            key={tab.href}
                            href={tab.href}
                            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] min-w-[56px] ${
                                active ? 'text-indigo-600 dark:text-indigo-400 font-semibold' : 'text-slate-500'
                            }`}
                        >
                            <Icon className="w-5 h-5" />
                            <span className="truncate max-w-[68px]">{tab.label}</span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
