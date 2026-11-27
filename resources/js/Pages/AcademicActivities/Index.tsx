import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { Download, Plus } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { SharedProps } from '@/types';

export default function AcademicActivitiesIndex({
    activities,
    teachers,
    activityTypes,
    filters,
}: {
    activities: Array<{
        id: number;
        activity_date: string;
        activity_type: string;
        title: string;
        summary: string | null;
        proof_file_path: string | null;
        teacher?: { user?: { name: string } };
    }>;
    teachers: Array<{ id: number; user: { name: string } }>;
    activityTypes: string[];
    filters: { activity_type?: string };
}) {
    const { t } = useTranslation();
    const { auth } = usePage().props as unknown as SharedProps;
    const [showForm, setShowForm] = useState(false);

    const form = useForm<{
        teacher_id: string | number;
        activity_date: string;
        activity_type: string;
        title: string;
        summary: string;
        proof_file: File | null;
    }>({
        teacher_id: teachers[0]?.id ?? '',
        activity_date: new Date().toISOString().slice(0, 10),
        activity_type: activityTypes[0] ?? 'open_lesson',
        title: '',
        summary: '',
        proof_file: null,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/academic-activities', {
            forceFormData: true,
            onSuccess: () => {
                form.reset('title', 'summary', 'proof_file');
                setShowForm(false);
            },
        });
    };

    return (
        <AppShell title={t('nav.academicActivities')}>
            <Head title={t('nav.academicActivities')} />

            <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                    value={filters.activity_type ?? ''}
                    onChange={(e) => router.get('/academic-activities', { activity_type: e.target.value }, { preserveState: true })}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                    <option value="">{t('academicActivities.allTypes')}</option>
                    {activityTypes.map((tp) => (
                        <option key={tp} value={tp}>{t(`academicActivities.types.${tp}`, tp)}</option>
                    ))}
                </select>
                <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1.5">
                    <Plus className="w-4 h-4" /> {t('academicActivities.addActivity')}
                </button>
            </div>

            {showForm && (
                <form onSubmit={submit} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input type="date" required value={form.data.activity_date} onChange={(e) => form.setData('activity_date', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <select value={form.data.activity_type} onChange={(e) => form.setData('activity_type', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                        {activityTypes.map((tp) => <option key={tp} value={tp}>{t(`academicActivities.types.${tp}`, tp)}</option>)}
                    </select>
                    {auth.user?.role !== 'teacher' && (
                        <select value={form.data.teacher_id} onChange={(e) => form.setData('teacher_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                            {teachers.map((tc) => <option key={tc.id} value={tc.id}>{tc.user.name}</option>)}
                        </select>
                    )}
                    <input required placeholder={t('academicActivities.title')} value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm md:col-span-3" />
                    <textarea placeholder={t('academicActivities.summary')} value={form.data.summary} onChange={(e) => form.setData('summary', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm md:col-span-3" rows={2} />
                    <div className="md:col-span-3 flex items-center justify-between">
                        <input type="file" onChange={(e) => form.setData('proof_file', e.target.files?.[0] ?? null)} className="text-xs" />
                        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">{t('common.save')}</button>
                    </div>
                </form>
            )}

            <div className="space-y-2.5">
                {activities.map((a) => (
                    <div key={a.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <div className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{t(`academicActivities.types.${a.activity_type}`, a.activity_type)} • {a.activity_date.slice(0, 10)}</div>
                            <div className="font-semibold mt-0.5">{a.title}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{a.teacher?.user?.name} — {a.summary ?? '-'}</div>
                        </div>
                        {a.proof_file_path && (
                            <a href={`/academic-activities/${a.id}/proof`} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium flex items-center gap-1">
                                <Download className="w-3.5 h-3.5" /> {t('academicActivities.proofFile')}
                            </a>
                        )}
                    </div>
                ))}
            </div>
        </AppShell>
    );
}
