import React, { useMemo, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, List, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { SharedProps } from '@/types';

interface PlanItem {
    id: number;
    title: string;
    start_date: string;
    end_date: string;
    work_type: string;
    expected_result: string | null;
    status: string;
    notes: string | null;
    responsible_teacher?: { id: number; user?: { name: string } };
}

export default function AnnualPlansIndex({
    plans,
    teachers,
    filters,
}: {
    plans: PlanItem[];
    teachers: Array<{ id: number; user: { name: string } }>;
    filters: { teacher_id?: string; status?: string; date_from?: string; date_to?: string };
}) {
    const { t } = useTranslation();
    const { auth } = usePage().props as unknown as SharedProps;
    const isStaff = ['admin', 'department_head', 'secretary'].includes(auth.user?.role ?? '');
    const [viewMode, setViewMode] = useState<'list' | 'month' | 'week' | 'day'>('list');
    const [anchorDate, setAnchorDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [showForm, setShowForm] = useState(false);

    const form = useForm({
        title: '',
        responsible_teacher_id: String(teachers[0]?.id ?? ''),
        start_date: new Date().toISOString().slice(0, 10),
        end_date: new Date().toISOString().slice(0, 10),
        work_type: 'educational',
        expected_result: '',
        status: 'planned',
        notes: '',
    });

    const calendarDays = useMemo(() => {
        const base = new Date(anchorDate);
        if (viewMode === 'day') {
            return [anchorDate];
        }
        if (viewMode === 'week') {
            const day = base.getDay() || 7;
            const start = new Date(base);
            start.setDate(base.getDate() - day + 1);
            return Array.from({ length: 7 }, (_, i) => {
                const d = new Date(start);
                d.setDate(start.getDate() + i);
                return d.toISOString().slice(0, 10);
            });
        }
        const year = base.getFullYear();
        const month = base.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        return Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1).toISOString().slice(0, 10));
    }, [anchorDate, viewMode]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/annual-plans', {
            onSuccess: () => {
                form.reset();
                setShowForm(false);
            },
        });
    };

    const applyFilter = (patch: Record<string, string>) => {
        router.get('/annual-plans', { ...filters, ...patch }, { preserveState: true });
    };

    return (
        <AppShell title={t('nav.annualPlans')}>
            <Head title={t('nav.annualPlans')} />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    {(
                        [
                            ['list', t('annualPlans.list'), List],
                            ['month', t('annualPlans.month'), CalendarDays],
                            ['week', t('annualPlans.week'), CalendarDays],
                            ['day', t('annualPlans.day'), CalendarDays],
                        ] as const
                    ).map(([mode, label, Icon]) => (
                        <button
                            key={mode}
                            onClick={() => setViewMode(mode)}
                            className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 border ${
                                viewMode === mode
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                            }`}
                        >
                            <Icon className="w-3.5 h-3.5" /> {label}
                        </button>
                    ))}
                    <input
                        type="date"
                        value={anchorDate}
                        onChange={(e) => setAnchorDate(e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={filters.teacher_id ?? ''}
                        onChange={(e) => applyFilter({ teacher_id: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    >
                        <option value="">{t('reports.allTeachers')}</option>
                        {teachers.map((tc) => <option key={tc.id} value={tc.id}>{tc.user.name}</option>)}
                    </select>
                    <select
                        value={filters.status ?? ''}
                        onChange={(e) => applyFilter({ status: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    >
                        <option value="">{t('annualPlans.allStatuses')}</option>
                        <option value="planned">{t('status.planned')}</option>
                        <option value="in_progress">{t('status.in_progress')}</option>
                        <option value="completed">{t('status.completed')}</option>
                    </select>
                    <input
                        type="date"
                        value={filters.date_from ?? ''}
                        onChange={(e) => applyFilter({ date_from: e.target.value })}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <input
                        type="date"
                        value={filters.date_to ?? ''}
                        onChange={(e) => applyFilter({ date_to: e.target.value })}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />

                    {isStaff && (
                        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1.5">
                            <Plus className="w-4 h-4" /> {t('annualPlans.addPlan')}
                        </button>
                    )}
                </div>
            </div>

            {showForm && isStaff && (
                <form onSubmit={submit} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input required placeholder={t('annualPlans.workName')} value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm md:col-span-2" />
                    <select value={form.data.responsible_teacher_id} onChange={(e) => form.setData('responsible_teacher_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                        {teachers.map((tc) => (
                            <option key={tc.id} value={tc.id}>{tc.user.name}</option>
                        ))}
                    </select>
                    <input type="date" required value={form.data.start_date} onChange={(e) => form.setData('start_date', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <input type="date" required value={form.data.end_date} onChange={(e) => form.setData('end_date', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <select value={form.data.work_type} onChange={(e) => form.setData('work_type', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                        <option value="educational">{t('annualPlans.types.educational')}</option>
                        <option value="methodical">{t('annualPlans.types.methodical')}</option>
                        <option value="scientific">{t('annualPlans.types.scientific')}</option>
                        <option value="spiritual">{t('annualPlans.types.spiritual')}</option>
                    </select>
                    <input placeholder={t('annualPlans.expectedResult')} value={form.data.expected_result} onChange={(e) => form.setData('expected_result', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm md:col-span-2" />
                    <button type="submit" disabled={form.processing} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
                        {t('common.save')}
                    </button>
                </form>
            )}

            {viewMode === 'list' ? (
                <>
                {/* Mobile Card List */}
                <div className="md:hidden space-y-2.5">
                    {plans.map((p) => (
                        <div key={p.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                                <div className="font-semibold text-sm">{p.title}</div>
                                <StatusBadge status={p.status} />
                            </div>
                            <div className="text-xs text-slate-500">
                                {p.responsible_teacher?.user?.name ?? '-'} • {p.start_date.slice(0, 10)} — {p.end_date.slice(0, 10)}
                            </div>
                            {p.expected_result && <div className="text-xs text-slate-600 dark:text-slate-300">{p.expected_result}</div>}
                            {isStaff && (
                                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                    {p.status !== 'completed' && (
                                        <button
                                            onClick={() => router.put(`/annual-plans/${p.id}`, { ...p, responsible_teacher_id: p.responsible_teacher?.id, start_date: p.start_date.slice(0, 10), end_date: p.end_date.slice(0, 10), status: 'completed' })}
                                            className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs"
                                        >
                                            {t('annualPlans.complete')}
                                        </button>
                                    )}
                                    <Link href={`/annual-plans/${p.id}`} method="delete" as="button" className="p-1.5 text-rose-600">
                                        <Trash2 className="w-4 h-4" />
                                    </Link>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-4 py-3">{t('annualPlans.workName')}</th>
                                <th className="px-4 py-3">{t('annualPlans.responsible')}</th>
                                <th className="px-4 py-3">{t('annualPlans.deadline')}</th>
                                <th className="px-4 py-3">{t('annualPlans.result')}</th>
                                <th className="px-4 py-3">{t('annualPlans.statusCol')}</th>
                                <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {plans.map((p) => (
                                <tr key={p.id}>
                                    <td className="px-4 py-3 font-medium">
                                        {p.title}
                                        <div className="text-xs text-slate-500">{t(`annualPlans.types.${p.work_type}`, p.work_type)}</div>
                                    </td>
                                    <td className="px-4 py-3">{p.responsible_teacher?.user?.name ?? '-'}</td>
                                    <td className="px-4 py-3 text-xs">{p.start_date.slice(0, 10)} — {p.end_date.slice(0, 10)}</td>
                                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{p.expected_result ?? '-'}</td>
                                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                                    <td className="px-4 py-3 text-right space-x-2">
                                        {isStaff && p.status !== 'completed' && (
                                            <button
                                                onClick={() => router.put(`/annual-plans/${p.id}`, { ...p, responsible_teacher_id: p.responsible_teacher?.id, start_date: p.start_date.slice(0, 10), end_date: p.end_date.slice(0, 10), status: 'completed' })}
                                                className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs"
                                            >
                                                {t('annualPlans.complete')}
                                            </button>
                                        )}
                                        {isStaff && (
                                            <Link href={`/annual-plans/${p.id}`} method="delete" as="button" className="p-1 text-rose-600">
                                                <Trash2 className="w-4 h-4 inline" />
                                            </Link>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                </>
            ) : (
                <div className={`grid gap-2 ${viewMode === 'day' ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-4 md:grid-cols-7'}`}>
                    {calendarDays.map((day) => {
                        const dayPlans = plans.filter((p) => p.start_date.slice(0, 10) <= day && p.end_date.slice(0, 10) >= day);
                        return (
                            <div key={day} className="min-h-28 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 space-y-1.5">
                                <div className="text-xs font-semibold text-slate-500">{day}</div>
                                {dayPlans.map((dp) => (
                                    <div key={dp.id} className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-[11px] font-medium text-indigo-800 dark:text-indigo-200">
                                        {dp.title}
                                    </div>
                                ))}
                            </div>
                        );
                    })}
                </div>
            )}
        </AppShell>
    );
}
