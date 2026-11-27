import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { AppShell } from '@/layouts/AppShell';
import { StatusBadge } from '@/components/StatusBadge';

interface TeacherDetail {
    id: number;
    position: string;
    academic_degree: string | null;
    academic_title: string | null;
    specialization: string | null;
    is_active: boolean;
    user: { name: string; email: string | null; phone: string | null };
    department: { name_uz: string; name_ru?: string };
    subjects: Array<{ id: number; name_uz: string; name_ru?: string; group_name: string; is_elective: boolean }>;
    tasks: Array<{ id: number; title: string; due_date: string; status: string }>;
    independent_study_reports: Array<{ id: number; study_date: string; teacher_plan: string; status: string }>;
    academic_activities: Array<{ id: number; activity_date: string; activity_type: string; title: string }>;
}

export default function TeacherShow({ teacher }: { teacher: TeacherDetail }) {
    const { t, i18n } = useTranslation();
    const form = useForm({
        name: teacher.user.name,
        email: teacher.user.email ?? '',
        phone: teacher.user.phone ?? '',
        position: teacher.position,
        academic_degree: teacher.academic_degree ?? '',
        academic_title: teacher.academic_title ?? '',
        specialization: teacher.specialization ?? '',
    });

    const save = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(`/teachers/${teacher.id}`);
    };

    const deptName = i18n.language === 'ru'
        ? (teacher.department?.name_ru ?? teacher.department?.name_uz)
        : teacher.department?.name_uz;

    return (
        <AppShell title={teacher.user.name}>
            <Head title={teacher.user.name} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <form onSubmit={save} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <h2 className="font-semibold">{t('teachers.info')}</h2>
                    <div className="text-xs text-slate-500">{t('teachers.department')}: {deptName}</div>
                    <input className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} placeholder={t('teachers.fullName')} />
                    <input className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" value={form.data.position} onChange={(e) => form.setData('position', e.target.value)} placeholder={t('teachers.position')} />
                    <input className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" value={form.data.academic_degree} onChange={(e) => form.setData('academic_degree', e.target.value)} placeholder={t('teachers.degree')} />
                    <input className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" value={form.data.academic_title} onChange={(e) => form.setData('academic_title', e.target.value)} placeholder={t('teachers.title')} />
                    <input className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" value={form.data.specialization} onChange={(e) => form.setData('specialization', e.target.value)} placeholder={t('teachers.specialization')} />
                    <input className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} placeholder={t('teachers.email')} />
                    <input className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} placeholder={t('teachers.phone')} />
                    <button type="submit" disabled={form.processing} className="w-full py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
                        {t('teachers.saveInfo')}
                    </button>
                </form>

                <div className="lg:col-span-2 space-y-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                        <h3 className="font-semibold mb-2">{t('teachers.assignedSubjects')} ({teacher.subjects.length})</h3>
                        <div className="flex flex-wrap gap-2">
                            {teacher.subjects.map((s) => (
                                <span key={s.id} className="px-3 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                                    {i18n.language === 'ru' ? (s.name_ru ?? s.name_uz) : s.name_uz} ({s.group_name})
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-semibold">{t('teachers.assignedTasks')} ({teacher.tasks.length})</h3>
                        {teacher.tasks.map((task) => (
                            <Link key={task.id} href="/tasks" className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition text-sm">
                                <span>{task.title}</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-slate-500">{task.due_date.slice(0, 10)}</span>
                                    <StatusBadge status={task.status} />
                                </div>
                            </Link>
                        ))}
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-semibold">{t('teachers.academicWork')} ({teacher.academic_activities.length})</h3>
                        {teacher.academic_activities.map((a) => (
                            <Link key={a.id} href="/academic-activities" className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition text-sm">
                                <span>{a.title}</span>
                                <span className="text-xs text-slate-500">{a.activity_date.slice(0, 10)} • {t(`academicActivities.types.${a.activity_type}`, a.activity_type)}</span>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
