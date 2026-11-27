import { Head, Link, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { CheckCheck } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { SharedProps } from '@/types';

interface NotifItem {
    id: number;
    title_uz: string;
    title_ru: string;
    body_uz: string;
    body_ru: string;
    entity_type: string | null;
    is_read: boolean;
    created_at: string;
}

export default function NotificationsIndex({ notifications }: { notifications: NotifItem[] }) {
    const { t, i18n } = useTranslation();
    const { auth } = usePage<SharedProps>().props;
    const role = auth.user?.role;

    const pick = (n: NotifItem) => {
        if (i18n.language === 'ru') return { title: n.title_ru, body: n.body_ru };
        return { title: n.title_uz, body: n.body_uz };
    };

    const targetUrl = (entityType: string | null): string | null => {
        if (role === 'student') {
            return entityType === 'subject_choice_group' ? '/student/subject-selection' : null;
        }
        switch (entityType) {
            case 'task':
                return '/tasks';
            case 'meeting':
                return '/meetings';
            case 'dormitory_inspection':
                return '/ttj';
            case 'independent_study_report':
                return '/independent-study';
            default:
                return null;
        }
    };

    return (
        <AppShell title={t('nav.notifications')}>
            <Head title={t('nav.notifications')} />

            <div className="flex justify-end">
                <Link href="/notifications/read-all" method="post" as="button" className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-medium flex items-center gap-1">
                    <CheckCheck className="w-4 h-4" /> {t('common.markAllRead')}
                </Link>
            </div>

            <div className="space-y-2">
                {notifications.map((n) => {
                    const txt = pick(n);
                    const href = targetUrl(n.entity_type);
                    return (
                        <div key={n.id} className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${n.is_read ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800' : 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800'}`}>
                            <div className="min-w-0">
                                {href ? (
                                    <Link href={href} className="font-semibold text-sm hover:text-indigo-600 hover:underline block">
                                        {txt.title}
                                    </Link>
                                ) : (
                                    <div className="font-semibold text-sm">{txt.title}</div>
                                )}
                                <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{txt.body}</div>
                                <div className="text-[11px] text-slate-400 mt-1">{n.created_at.slice(0, 16).replace('T', ' ')}</div>
                            </div>
                            {!n.is_read && (
                                <Link href={`/notifications/${n.id}/read`} method="post" as="button" className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs shrink-0">
                                    {t('common.markRead')}
                                </Link>
                            )}
                        </div>
                    );
                })}
            </div>
        </AppShell>
    );
}
