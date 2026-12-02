import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { FileSpreadsheet, Plus, Upload } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';

interface SubjectItem {
    id: number;
    name_uz: string;
    name_ru?: string;
    course: number;
    group_name: string;
    credits: number;
    hours: number;
    is_elective: boolean;
    teacher?: { user?: { name: string } };
}

interface ChoiceGroupItem {
    id: number;
    title: string;
    course: number;
    group_name: string;
    starts_at: string;
    ends_at: string;
    allow_change: boolean;
    subject_a: SubjectItem;
    subject_b: SubjectItem;
    selections: Array<{
        id: number;
        selected_subject_id: number;
        student?: { student_code: string; user?: { name: string } };
        selected_subject?: { name_uz: string; name_ru?: string };
    }>;
}

export default function SubjectSelectionManage({
    subjects,
    choiceGroups,
    students,
    semesters,
    teachers,
}: {
    subjects: SubjectItem[];
    choiceGroups: ChoiceGroupItem[];
    students: Array<{ id: number; student_code: string; course: number; group_name: string; user: { name: string } }>;
    semesters: Array<{ id: number; name_uz: string; name_ru?: string; academic_year?: { name: string } }>;
    teachers: Array<{ id: number; user: { name: string } }>;
}) {
    const { t, i18n } = useTranslation();
    const [tab, setTab] = useState<'pairs' | 'subjects' | 'students'>('pairs');
    const [expandedGroupId, setExpandedGroupId] = useState<number | null>(null);

    const subjectName = (s: { name_uz: string; name_ru?: string }) => (i18n.language === 'ru' ? (s.name_ru ?? s.name_uz) : s.name_uz);

    const subjectForm = useForm({
        semester_id: String(semesters[0]?.id ?? ''),
        course: 3,
        group_name: 'DI-301',
        name_uz: '',
        name_ru: '',
        description: '',
        credits: 4,
        hours: 120,
        teacher_id: String(teachers[0]?.id ?? ''),
        is_elective: true,
    });

    const electiveSubjects = subjects.filter((s) => s.is_elective);

    const pairForm = useForm({
        semester_id: String(semesters[0]?.id ?? ''),
        course: 3,
        group_name: 'DI-301',
        title: '',
        subject_a_id: String(electiveSubjects[0]?.id ?? ''),
        subject_b_id: String(electiveSubjects[1]?.id ?? electiveSubjects[0]?.id ?? ''),
        starts_at: new Date().toISOString().slice(0, 16),
        ends_at: new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 16),
        allow_change: true,
    });

    const studentForm = useForm({
        name: '',
        phone: '',
        username: '',
        student_code: '',
        course: 3,
        group_name: 'DI-301',
        password: 'password',
    });

    const importForm = useForm<{ file: File | null }>({ file: null });

    return (
        <AppShell title={t('nav.subjectSelectionManage')}>
            <Head title={t('nav.subjectSelectionManage')} />

            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                    {[
                        ['pairs', `${t('subjectSelection.pairsTab')} (${choiceGroups.length})`],
                        ['subjects', `${t('subjectSelection.subjectsTab')} (${subjects.length})`],
                        ['students', `${t('subjectSelection.studentsTab')} (${students.length})`],
                    ].map(([k, lbl]) => (
                        <button
                            key={k}
                            onClick={() => setTab(k as typeof tab)}
                            className={`px-3 py-2 rounded-xl text-xs font-medium border ${
                                tab === k ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                            }`}
                        >
                            {lbl}
                        </button>
                    ))}
                </div>
                <a href="/subject-selection/export/excel" className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium flex items-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4" /> {t('subjectSelection.resultsExcel')}
                </a>
            </div>

            {tab === 'pairs' && (
                <div className="space-y-4">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            pairForm.post('/subject-selection/choice-groups', { onSuccess: () => pairForm.reset('title') });
                        }}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-3 gap-3"
                    >
                        <input required placeholder={t('subjectSelection.pairTitle')} value={pairForm.data.title} onChange={(e) => pairForm.setData('title', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input type="number" min={1} max={6} value={pairForm.data.course} onChange={(e) => pairForm.setData('course', Number(e.target.value))} placeholder={t('subjectSelection.course')} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input required placeholder={t('subjectSelection.group')} value={pairForm.data.group_name} onChange={(e) => pairForm.setData('group_name', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <select value={pairForm.data.subject_a_id} onChange={(e) => pairForm.setData('subject_a_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                            {electiveSubjects.map((s) => <option key={s.id} value={s.id}>{t('subjectSelection.subject1')}: {subjectName(s)}</option>)}
                        </select>
                        <select value={pairForm.data.subject_b_id} onChange={(e) => pairForm.setData('subject_b_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                            {electiveSubjects.map((s) => <option key={s.id} value={s.id}>{t('subjectSelection.subject2')}: {subjectName(s)}</option>)}
                        </select>
                        <select value={pairForm.data.semester_id} onChange={(e) => pairForm.setData('semester_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                            {semesters.map((sm) => <option key={sm.id} value={sm.id}>{sm.academic_year?.name} • {subjectName(sm)}</option>)}
                        </select>
                        <input type="datetime-local" value={pairForm.data.starts_at} onChange={(e) => pairForm.setData('starts_at', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input type="datetime-local" value={pairForm.data.ends_at} onChange={(e) => pairForm.setData('ends_at', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <div className="flex items-center justify-between gap-2">
                            <label className="text-xs flex items-center gap-1.5">
                                <input type="checkbox" checked={pairForm.data.allow_change} onChange={(e) => pairForm.setData('allow_change', e.target.checked)} />
                                {t('subjectSelection.allowChange')}
                            </label>
                            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1">
                                <Plus className="w-4 h-4" /> {t('subjectSelection.create')}
                            </button>
                        </div>
                    </form>

                    {choiceGroups.map((g) => {
                        const countA = g.selections.filter((s) => s.selected_subject_id === g.subject_a.id).length;
                        const countB = g.selections.filter((s) => s.selected_subject_id === g.subject_b.id).length;
                        return (
                            <div key={g.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                                <div className="flex flex-wrap justify-between gap-2">
                                    <div>
                                        <h3 className="font-semibold">{g.title}</h3>
                                        <div className="text-xs text-slate-500">{g.course}{t('subjectSelection.courseSuffix')} • {g.group_name} • {g.starts_at.slice(0, 16)} — {g.ends_at.slice(0, 16)}</div>
                                    </div>
                                    <div className="text-xs font-semibold text-indigo-600">{t('subjectSelection.totalVotes')}: {g.selections.length}</div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between">
                                        <span>{subjectName(g.subject_a)}</span>
                                        <strong className="text-indigo-600">{countA} {t('subjectSelection.votesUnit')}</strong>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between">
                                        <span>{subjectName(g.subject_b)}</span>
                                        <strong className="text-indigo-600">{countB} {t('subjectSelection.votesUnit')}</strong>
                                    </div>
                                </div>
                                <div>
                                    <button
                                        type="button"
                                        onClick={() => setExpandedGroupId(expandedGroupId === g.id ? null : g.id)}
                                        className="text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                                    >
                                        {expandedGroupId === g.id ? t('subjectSelection.hideDetails') : t('subjectSelection.viewDetails')}
                                    </button>
                                    {expandedGroupId === g.id && (
                                        <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                                            {g.selections.length > 0 ? g.selections.map((sel) => (
                                                <div key={sel.id} className="px-3 py-2 flex justify-between gap-2">
                                                    <span>{sel.student?.user?.name ?? '-'} ({sel.student?.student_code})</span>
                                                    <span className="font-medium text-indigo-600 dark:text-indigo-400">
                                                        {sel.selected_subject ? subjectName(sel.selected_subject) : '-'}
                                                    </span>
                                                </div>
                                            )) : (
                                                <div className="px-3 py-2 text-slate-400">{t('common.noData')}</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {tab === 'subjects' && (
                <div className="space-y-4">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            subjectForm.post('/subject-selection/subjects', { onSuccess: () => subjectForm.reset('name_uz', 'name_ru', 'description') });
                        }}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-3 gap-3"
                    >
                        <input required placeholder={t('subjectSelection.nameUz')} value={subjectForm.data.name_uz} onChange={(e) => subjectForm.setData('name_uz', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input required placeholder={t('subjectSelection.nameRu')} value={subjectForm.data.name_ru} onChange={(e) => subjectForm.setData('name_ru', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <select value={subjectForm.data.semester_id} onChange={(e) => subjectForm.setData('semester_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                            {semesters.map((sm) => <option key={sm.id} value={sm.id}>{sm.academic_year?.name} • {subjectName(sm)}</option>)}
                        </select>
                        <input type="number" min={1} max={6} value={subjectForm.data.course} onChange={(e) => subjectForm.setData('course', Number(e.target.value))} placeholder={t('subjectSelection.course')} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input required placeholder={t('subjectSelection.groupShort')} value={subjectForm.data.group_name} onChange={(e) => subjectForm.setData('group_name', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <select value={subjectForm.data.is_elective ? '1' : '0'} onChange={(e) => subjectForm.setData('is_elective', e.target.value === '1')} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                            <option value="1">{t('subjectSelection.elective')}</option>
                            <option value="0">{t('subjectSelection.mandatory')}</option>
                        </select>
                        <input placeholder={t('subjectSelection.shortInfo')} value={subjectForm.data.description} onChange={(e) => subjectForm.setData('description', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm md:col-span-2" />
                        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">{t('common.save')}</button>
                    </form>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">{t('subjectSelection.subjectCol')}</th>
                                    <th className="px-4 py-3">{t('subjectSelection.courseGroupCol')}</th>
                                    <th className="px-4 py-3">{t('subjectSelection.creditsHoursCol')}</th>
                                    <th className="px-4 py-3">{t('subjectSelection.typeCol')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {subjects.map((s) => (
                                    <tr key={s.id}>
                                        <td className="px-4 py-3 font-medium">{subjectName(s)}</td>
                                        <td className="px-4 py-3">{s.course}{t('subjectSelection.courseSuffix')} / {s.group_name}</td>
                                        <td className="px-4 py-3">{s.credits} cr / {s.hours} h</td>
                                        <td className="px-4 py-3">{s.is_elective ? t('subjectSelection.elective') : t('subjectSelection.mandatory')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'students' && (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                studentForm.post('/subject-selection/students', { onSuccess: () => studentForm.reset('name', 'phone', 'username', 'student_code') });
                            }}
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
                        >
                            <h3 className="font-semibold text-sm">{t('subjectSelection.addStudent')}</h3>
                            <input required placeholder={t('subjectSelection.fullName')} value={studentForm.data.name} onChange={(e) => studentForm.setData('name', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                            <div className="grid grid-cols-2 gap-2">
                                <div className="col-span-2 sm:col-span-1">
                                    <input required type="tel" placeholder={t('admin.phone')} value={studentForm.data.phone} onChange={(e) => studentForm.setData('phone', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                                    {studentForm.errors.phone && <p className="text-xs text-rose-600 mt-1">{studentForm.errors.phone}</p>}
                                </div>
                                <input required type="password" placeholder={t('admin.password')} value={studentForm.data.password} onChange={(e) => studentForm.setData('password', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                                <input placeholder={t('admin.username')} value={studentForm.data.username} onChange={(e) => studentForm.setData('username', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                                <input required placeholder={t('subjectSelection.studentCode')} value={studentForm.data.student_code} onChange={(e) => studentForm.setData('student_code', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                                <input type="number" min={1} max={6} value={studentForm.data.course} onChange={(e) => studentForm.setData('course', Number(e.target.value))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                                <input required placeholder={t('subjectSelection.groupShort')} value={studentForm.data.group_name} onChange={(e) => studentForm.setData('group_name', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                            </div>
                            <button type="submit" disabled={studentForm.processing} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">{t('common.add')}</button>
                        </form>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                importForm.post('/subject-selection/students/import', { forceFormData: true });
                            }}
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
                        >
                            <h3 className="font-semibold text-sm">{t('subjectSelection.importTitle')}</h3>
                            <p className="text-xs text-slate-500">{t('subjectSelection.importColumns')} <code>name</code>, <code>student_code</code>, <code>course</code>, <code>group_name</code></p>
                            <input type="file" accept=".xlsx,.xls,.csv" required onChange={(e) => importForm.setData('file', e.target.files?.[0] ?? null)} className="text-xs block" />
                            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium inline-flex items-center gap-1.5">
                                <Upload className="w-4 h-4" /> {t('subjectSelection.importBtn')}
                            </button>
                        </form>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">{t('subjectSelection.fullName')}</th>
                                    <th className="px-4 py-3">{t('subjectSelection.studentCode')}</th>
                                    <th className="px-4 py-3">{t('subjectSelection.courseGroupCol')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {students.map((st) => (
                                    <tr key={st.id}>
                                        <td className="px-4 py-3 font-medium">{st.user.name}</td>
                                        <td className="px-4 py-3 font-mono text-xs">{st.student_code}</td>
                                        <td className="px-4 py-3">{st.course}{t('subjectSelection.courseSuffix')} / {st.group_name}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </AppShell>
    );
}
