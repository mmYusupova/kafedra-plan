import { Head, Link, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import {
    AlertTriangle,
    ArrowUpRight,
    Bell,
    BookOpenCheck,
    Building2,
    Calendar,
    CheckCircle2,
    ClipboardList,
    GraduationCap,
    TrendingUp,
    Users,
} from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { SharedProps } from '@/types';

interface DashboardProps {
    stats: {
        teachersCount: number;
        totalTasks: number;
        completedTasks: number;
        overdueTasks: number;
        annualPlanProgress: number;
        totalPlans: number;
        completedPlans: number;
        ttjCompleted: number;
        ttjTotal: number;
        studyApproved: number;
        studyTotal: number;
        studentsCount: number;
        votedStudentsCount: number;
        choiceGroupsCount: number;
    };
    upcomingMeetings: Array<{ id: number; title: string; meeting_datetime: string; location: string | null }>;
    upcomingTtj: Array<{
        id: number;
        dormitory_name: string;
        inspection_date: string;
        month_number: number;
        teacher1?: { user?: { name: string } };
        teacher2?: { user?: { name: string } };
    }>;
    recentActivities: Array<{ id: number; action: string; entity_type: string; entity_id: number | null; created_at: string; user?: { name: string } }>;
    recentNotifications: Array<{ id: number; title_uz: string; title_ru?: string; body_uz: string; body_ru?: string; entity_type?: string | null; is_read: boolean; created_at: string }>;
}

function entityRoute(entityType?: string | null, isStaff?: boolean): string {
    switch (entityType) {
        case 'task':
            return '/tasks';
        case 'meeting':
            return '/meetings';
        case 'dormitory_inspection':
            return '/ttj';
        case 'independent_study_report':
            return '/independent-study';
        case 'annual_plan':
            return '/annual-plans';
        case 'academic_activity':
            return '/academic-activities';
        case 'document':
            return '/documents';
        case 'teacher':
            return '/teachers';
        case 'subject_choice_group':
        case 'subject':
            return isStaff ? '/subject-selection/manage' : '/notifications';
        default:
            return '/notifications';
    }
}

export default function DashboardIndex({
    stats,
    upcomingMeetings,
    upcomingTtj,
    recentActivities,
    recentNotifications,
}: DashboardProps) {
    const { t, i18n } = useTranslation();
    const { auth } = usePage<SharedProps>().props;
    const isAdmin = auth.user?.role === 'admin';
    const isStaff = ['admin', 'department_head', 'secretary'].includes(auth.user?.role ?? '');

    const kpis = [
        { href: '/teachers', label: t('dashboard.teachersCount'), value: stats.teachersCount, icon: Users, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950' },
        { href: '/tasks', label: t('dashboard.totalTasks'), value: stats.totalTasks, icon: ClipboardList, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950' },
        { href: '/tasks?status=completed', label: t('dashboard.completedTasks'), value: stats.completedTasks, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950' },
        { href: '/tasks?status=overdue', label: t('dashboard.overdueTasks'), value: stats.overdueTasks, icon: AlertTriangle, color: 'text-rose-600 bg-rose-50 dark:bg-rose-950' },
        { href: '/annual-plans', label: t('dashboard.annualPlanProgress'), value: `${stats.annualPlanProgress}%`, sub: `${stats.completedPlans}/${stats.totalPlans}`, icon: TrendingUp, color: 'text-violet-600 bg-violet-50 dark:bg-violet-950' },
        { href: '/ttj', label: t('dashboard.ttjInspections'), value: `${stats.ttjCompleted}/${stats.ttjTotal}`, icon: Building2, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950' },
        { href: '/independent-study', label: t('dashboard.independentStudy'), value: `${stats.studyApproved}/${stats.studyTotal}`, icon: GraduationCap, color: 'text-teal-600 bg-teal-50 dark:bg-teal-950' },
        { href: isStaff ? '/subject-selection/manage' : '/reports', label: t('dashboard.subjectSelection'), value: `${stats.votedStudentsCount}/${stats.studentsCount}`, sub: `${stats.choiceGroupsCount} ${t('dashboard.pairs')}`, icon: BookOpenCheck, color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950' },
    ];

    return (
        <AppShell title={t('nav.dashboard')}>
            <Head title={t('nav.dashboard')} />

            {/* Clickable KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {kpis.map((item) => {
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.label}
                            href={item.href}
                            className="group block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm hover:border-indigo-400 dark:hover:border-indigo-600 hover:shadow-md transition"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <span className={`p-2 rounded-xl ${item.color}`}>
                                    <Icon className="w-4 h-4" />
                                </span>
                                <div className="flex items-center gap-1">
                                    {item.sub && <span className="text-xs text-slate-500">{item.sub}</span>}
                                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-500 transition" />
                                </div>
                            </div>
                            <div className="text-2xl font-bold">{item.value}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{item.label}</div>
                        </Link>
                    );
                })}
            </div>

            {/* Clickable Annual Plan Progress Bar */}
            <Link
                href="/annual-plans"
                className="block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-indigo-400 dark:hover:border-indigo-600 transition"
            >
                <div className="flex items-center justify-between text-sm font-medium mb-2">
                    <span>{t('dashboard.annualProgressTitle')}</span>
                    <span className="text-indigo-600 font-bold">{stats.annualPlanProgress}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                        className="h-full bg-indigo-600 rounded-full transition-all"
                        style={{ width: `${stats.annualPlanProgress}%` }}
                    />
                </div>
            </Link>

            {/* Upcoming Events & Notifications */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="font-semibold flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-indigo-600" />
                            {t('dashboard.upcomingEvents')}
                        </h2>
                        <Link href="/meetings" className="text-xs text-indigo-600 hover:underline">
                            {t('dashboard.viewAll')}
                        </Link>
                    </div>

                    <div className="space-y-2">
                        {upcomingMeetings.map((m) => (
                            <Link
                                key={`m-${m.id}`}
                                href="/meetings"
                                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition flex justify-between text-sm"
                            >
                                <div>
                                    <div className="font-medium">{m.title}</div>
                                    <div className="text-xs text-slate-500">{m.location ?? '-'}</div>
                                </div>
                                <div className="text-xs text-indigo-600 font-medium whitespace-nowrap">
                                    {m.meeting_datetime.slice(0, 16).replace('T', ' ')}
                                </div>
                            </Link>
                        ))}
                        {upcomingTtj.map((tItem) => (
                            <Link
                                key={`ttj-${tItem.id}`}
                                href="/ttj"
                                className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100/80 dark:hover:bg-amber-950/60 transition flex justify-between text-sm"
                            >
                                <div>
                                    <div className="font-medium">TTJ: {tItem.dormitory_name}</div>
                                    <div className="text-xs text-slate-500">
                                        {tItem.teacher1?.user?.name}, {tItem.teacher2?.user?.name}
                                    </div>
                                </div>
                                <div className="text-xs text-amber-700 dark:text-amber-300 font-medium whitespace-nowrap">
                                    {tItem.inspection_date.slice(0, 10)}
                                </div>
                            </Link>
                        ))}
                        {upcomingMeetings.length === 0 && upcomingTtj.length === 0 && (
                            <p className="text-sm text-slate-500">{t('common.noData')}</p>
                        )}
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="font-semibold flex items-center gap-2">
                            <Bell className="w-4 h-4 text-rose-500" />
                            {isAdmin ? t('dashboard.recentActivity') : t('nav.notifications')}
                        </h2>
                        <Link href="/notifications" className="text-xs text-indigo-600 hover:underline">
                            {t('dashboard.viewAll')}
                        </Link>
                    </div>
                    <div className="space-y-2">
                        {recentNotifications.map((n) => (
                            <Link
                                key={n.id}
                                href={entityRoute(n.entity_type, isStaff)}
                                className="block p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition text-xs"
                            >
                                <div className="font-semibold">{i18n.language === 'ru' ? (n.title_ru ?? n.title_uz) : n.title_uz}</div>
                                <div className="text-slate-500">{i18n.language === 'ru' ? (n.body_ru ?? n.body_uz) : n.body_uz}</div>
                            </Link>
                        ))}
                        {isAdmin && recentActivities.slice(0, 4).map((a) => (
                            <Link
                                key={a.id}
                                href={entityRoute(a.entity_type, isStaff)}
                                className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-2 hover:text-indigo-600 transition"
                            >
                                <span>
                                    <strong className="text-slate-700 dark:text-slate-300">{a.user?.name ?? 'System'}</strong> — {a.action} ({a.entity_type})
                                </span>
                                <span>{a.created_at.slice(0, 10)}</span>
                            </Link>
                        ))}
                        {recentNotifications.length === 0 && (!isAdmin || recentActivities.length === 0) && (
                            <p className="text-sm text-slate-500">{t('common.noData')}</p>
                        )}
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
