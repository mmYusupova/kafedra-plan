import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { Check, Download, FileSpreadsheet, FileText, Plus, Users, X } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { SharedProps } from '@/types';

interface StudyReportItem {
    id: number;
    course: number | null;
    group_name: string | null;
    study_date: string;
    teacher_plan: string;
    student_assignments: string | null;
    assignment_file_path: string | null;
    activity_report: string | null;
    proof_file_path: string | null;
    status: string;
    head_comment: string | null;
    teacher?: { user?: { name: string } };
}

export default function IndependentStudyIndex({
    reports,
    stats,
    teachers,
    groups,
    filters,
}: {
    reports: StudyReportItem[];
    stats: { weeklyCount: number; monthlyCount: number; approvedCount: number };
    teachers: Array<{ id: number; user: { name: string } }>;
    groups: string[];
    filters: { status?: string; group_name?: string };
}) {
    const { t } = useTranslation();
    const { auth } = usePage().props as unknown as SharedProps;
    const isHeadOrAdmin = ['admin', 'department_head'].includes(auth.user?.role ?? '');
    const [showCreate, setShowCreate] = useState(false);
    const [submitId, setSubmitId] = useState<number | null>(null);

    const createForm = useForm<{
        teacher_id: string | number;
        course: string | number;
        group_name: string;
        study_date: string;
        teacher_plan: string;
        student_assignments: string;
        assignment_file: File | null;
    }>({
        teacher_id: teachers[0]?.id ?? '',
        course: '',
        group_name: groups[0] ?? '',
        study_date: new Date().toISOString().slice(0, 10),
        teacher_plan: '',
        student_assignments: '',
        assignment_file: null,
    });

    const submitForm = useForm<{ activity_report: string; proof_file: File | null }>({
        activity_report: '',
        proof_file: null,
    });

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/independent-study', {
            forceFormData: true,
            onSuccess: () => {
                createForm.reset('teacher_plan', 'student_assignments', 'assignment_file');
                setShowCreate(false);
            },
        });
    };

    const handleSubmitReport = (e: React.FormEvent, id: number) => {
        e.preventDefault();
        submitForm.post(`/independent-study/${id}/submit`, {
            forceFormData: true,
            onSuccess: () => {
                submitForm.reset();
                setSubmitId(null);
            },
        });
    };

    const applyFilter = (patch: Record<string, string>) => {
        router.get('/independent-study', { ...filters, ...patch }, { preserveState: true });
    };

    const exportQs = filters.group_name ? `?group_name=${encodeURIComponent(filters.group_name)}` : '';

    return (
        <AppShell title={t('nav.independentStudy')}>
            <Head title={t('nav.independentStudy')} />

            <div className="grid grid-cols-3 gap-3">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                    <div className="text-2xl font-bold">{stats.weeklyCount}</div>
                    <div className="text-xs text-slate-500">{t('independentStudy.weekly')}</div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                    <div className="text-2xl font-bold">{stats.monthlyCount}</div>
                    <div className="text-xs text-slate-500">{t('independentStudy.monthly')}</div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                    <div className="text-2xl font-bold text-emerald-600">{stats.approvedCount}</div>
                    <div className="text-xs text-slate-500">{t('independentStudy.approved')}</div>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={filters.group_name ?? ''}
                        onChange={(e) => applyFilter({ group_name: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                    >
                        <option value="">{t('independentStudy.allGroups')}</option>
                        {groups.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <select
                        value={filters.status ?? ''}
                        onChange={(e) => applyFilter({ status: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                    >
                        <option value="">{t('reports.allStatuses')}</option>
                        <option value="planned">{t('status.planned')}</option>
                        <option value="submitted">{t('status.submitted')}</option>
                        <option value="approved">{t('status.approved')}</option>
                        <option value="rejected">{t('status.rejected')}</option>
                    </select>
                    <a href={`/independent-study/export/pdf${exportQs}`} className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-medium flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> PDF
                    </a>
                    <a href={`/independent-study/export/excel${exportQs}`} className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium flex items-center gap-1">
                        <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                    </a>
                </div>
                <button onClick={() => setShowCreate(!showCreate)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1">
                    <Plus className="w-4 h-4" /> {t('independentStudy.addPlan')}
                </button>
            </div>

            {showCreate && (
                <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <input
                            required
                            list="study-groups-list"
                            placeholder={t('independentStudy.groupPlaceholder')}
                            value={createForm.data.group_name}
                            onChange={(e) => createForm.setData('group_name', e.target.value)}
                            className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                        />
                        <datalist id="study-groups-list">
                            {groups.map((g) => <option key={g} value={g} />)}
                        </datalist>
                        <input
                            type="number"
                            min={1}
                            max={6}
                            placeholder={t('independentStudy.coursePlaceholder')}
                            value={createForm.data.course}
                            onChange={(e) => createForm.setData('course', e.target.value)}
                            className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                        />
                        <input type="date" required value={createForm.data.study_date} onChange={(e) => createForm.setData('study_date', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        {auth.user?.role !== 'teacher' && (
                            <select value={createForm.data.teacher_id} onChange={(e) => createForm.setData('teacher_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                                {teachers.map((tc) => <option key={tc.id} value={tc.id}>{tc.user.name}</option>)}
                            </select>
                        )}
                    </div>
                    <textarea required placeholder={t('independentStudy.teacherPlan')} value={createForm.data.teacher_plan} onChange={(e) => createForm.setData('teacher_plan', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" rows={2} />
                    <textarea placeholder={t('independentStudy.studentAssignments')} value={createForm.data.student_assignments} onChange={(e) => createForm.setData('student_assignments', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" rows={2} />
                    <div className="flex items-center justify-between">
                        <input type="file" onChange={(e) => createForm.setData('assignment_file', e.target.files?.[0] ?? null)} className="text-xs" />
                        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">{t('common.save')}</button>
                    </div>
                </form>
            )}

            <div className="space-y-3">
                {reports.map((r) => (
                    <div key={r.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    {r.group_name && (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
                                            <Users className="w-3 h-3" />
                                            {r.course ? `${r.course}${t('independentStudy.courseSuffix')} • ` : ''}{r.group_name}
                                        </span>
                                    )}
                                    <span className="font-semibold">{r.teacher?.user?.name} — {r.study_date.slice(0, 10)}</span>
                                </div>
                                <div className="text-sm text-slate-600 dark:text-slate-300 mt-1">{r.teacher_plan}</div>
                            </div>
                            <StatusBadge status={r.status} />
                        </div>
                        {r.student_assignments && <div className="text-xs text-slate-500">{t('independentStudy.assignmentsLabel')} {r.student_assignments}</div>}
                        {r.activity_report && <div className="text-xs bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl">{t('independentStudy.reportLabel')} {r.activity_report}</div>}

                        <div className="flex flex-wrap items-center gap-2 pt-2">
                            {r.assignment_file_path && (
                                <a href={`/independent-study/${r.id}/file/assignment`} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs flex items-center gap-1">
                                    <Download className="w-3.5 h-3.5" /> {t('independentStudy.assignmentFile')}
                                </a>
                            )}
                            {r.proof_file_path && (
                                <a href={`/independent-study/${r.id}/file/proof`} className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs flex items-center gap-1">
                                    <Download className="w-3.5 h-3.5" /> {t('independentStudy.proofFile')}
                                </a>
                            )}
                            <button onClick={() => setSubmitId(submitId === r.id ? null : r.id)} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs">
                                {t('independentStudy.sendReport')}
                            </button>
                            {isHeadOrAdmin && r.status === 'submitted' && (
                                <>
                                    <button onClick={() => router.post(`/independent-study/${r.id}/review`, { status: 'approved' })} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs flex items-center gap-1">
                                        <Check className="w-3.5 h-3.5" /> {t('independentStudy.approve')}
                                    </button>
                                    <button onClick={() => router.post(`/independent-study/${r.id}/review`, { status: 'rejected' })} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs flex items-center gap-1">
                                        <X className="w-3.5 h-3.5" /> {t('independentStudy.reject')}
                                    </button>
                                </>
                            )}
                        </div>

                        {submitId === r.id && (
                            <form onSubmit={(e) => handleSubmitReport(e, r.id)} className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-xl space-y-2">
                                <textarea required placeholder={t('independentStudy.reportPlaceholder')} value={submitForm.data.activity_report} onChange={(e) => submitForm.setData('activity_report', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" rows={2} />
                                <div className="flex items-center justify-between">
                                    <input type="file" onChange={(e) => submitForm.setData('proof_file', e.target.files?.[0] ?? null)} className="text-xs" />
                                    <button type="submit" className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs">{t('tasks.send')}</button>
                                </div>
                            </form>
                        )}
                    </div>
                ))}
            </div>
        </AppShell>
    );
}
