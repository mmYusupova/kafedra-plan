import { Head, router } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { BookOpen, CheckCircle2, Clock, Lock } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';

interface SubjectData {
    id: number;
    name_uz: string;
    name_uz_cyrl: string;
    name_ru: string;
    description: string | null;
    credits: number;
    hours: number;
    teacher?: { user?: { name: string } };
}

interface ChoiceGroupData {
    id: number;
    title: string;
    starts_at: string;
    ends_at: string;
    allow_change: boolean;
    is_open: boolean;
    subject_a: SubjectData;
    subject_b: SubjectData;
    my_selection?: {
        id: number;
        selected_subject_id: number;
        selected_at: string;
        selected_subject: SubjectData;
    } | null;
}

export default function StudentPortal({
    student,
    mandatorySubjects,
    choiceGroups,
}: {
    student: { student_code: string; course: number; group_name: string; department?: { name_uz: string; name_ru?: string } };
    mandatorySubjects: SubjectData[];
    choiceGroups: ChoiceGroupData[];
}) {
    const { t, i18n } = useTranslation();

    const getName = (s: SubjectData) => {
        if (i18n.language === 'ru') return s.name_ru;
        return s.name_uz;
    };

    const deptName = i18n.language === 'ru'
        ? (student.department?.name_ru ?? student.department?.name_uz)
        : student.department?.name_uz;

    const choose = (groupId: number, subjectId: number) => {
        router.post(`/student/subject-selection/${groupId}/vote`, { selected_subject_id: subjectId });
    };

    return (
        <AppShell title={t('nav.subjectSelection')}>
            <Head title={t('nav.subjectSelection')} />

            <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 text-white rounded-2xl p-4 sm:p-5">
                <div className="text-xs opacity-80">{deptName}</div>
                <div className="text-lg font-bold mt-0.5">
                    {t('studentPortal.courseGroup', { course: student.course, group: student.group_name })}
                </div>
                <div className="text-xs opacity-90 mt-1">{t('studentPortal.studentCode')}: {student.student_code}</div>
            </div>

            {/* Mandatory Subjects */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <h2 className="font-semibold flex items-center gap-2 text-sm">
                    <BookOpen className="w-4 h-4 text-indigo-600" />
                    {t('studentPortal.mandatoryTitle')}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {mandatorySubjects.map((s) => (
                        <div key={s.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700">
                            <div className="font-medium text-sm">{getName(s)}</div>
                            <div className="text-xs text-slate-500 mt-0.5">
                                {s.credits} {t('studentPortal.credits')} • {s.hours} {t('studentPortal.hours')} • {s.teacher?.user?.name ?? '-'}
                            </div>
                        </div>
                    ))}
                    {mandatorySubjects.length === 0 && <p className="text-xs text-slate-500">{t('common.noData')}</p>}
                </div>
            </div>

            {/* Elective Pairs */}
            <div className="space-y-4">
                {choiceGroups.map((group) => {
                    const selectedId = group.my_selection?.selected_subject_id;
                    const canSelect = group.is_open && (!selectedId || group.allow_change);

                    return (
                        <div key={group.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="font-semibold">{group.title}</h3>
                                    <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                        <Clock className="w-3.5 h-3.5" />
                                        {t('studentPortal.deadline')}: {group.ends_at.slice(0, 16).replace('T', ' ')}
                                    </div>
                                </div>
                                {group.is_open ? (
                                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium">
                                        {t('studentPortal.open')}
                                    </span>
                                ) : (
                                    <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-600 text-xs font-medium flex items-center gap-1">
                                        <Lock className="w-3 h-3" /> {t('studentPortal.closed')}
                                    </span>
                                )}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {[group.subject_a, group.subject_b].map((subj) => {
                                    const isSelected = selectedId === subj.id;
                                    return (
                                        <div
                                            key={subj.id}
                                            className={`p-4 rounded-2xl border-2 transition flex flex-col justify-between gap-3 ${
                                                isSelected
                                                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40'
                                                    : 'border-slate-200 dark:border-slate-700'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="font-semibold text-sm">{getName(subj)}</div>
                                                    {isSelected && <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />}
                                                </div>
                                                <p className="text-xs text-slate-500 mt-1">{subj.description}</p>
                                                <div className="text-xs text-slate-500 mt-2">
                                                    {subj.credits} {t('studentPortal.credits')} • {subj.hours} {t('studentPortal.hours')} • {subj.teacher?.user?.name ?? '-'}
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                disabled={!canSelect || isSelected}
                                                onClick={() => choose(group.id, subj.id)}
                                                className={`w-full py-2 rounded-xl text-xs font-semibold transition ${
                                                    isSelected
                                                        ? 'bg-indigo-600 text-white'
                                                        : canSelect
                                                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-indigo-600 hover:text-white'
                                                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                                }`}
                                            >
                                                {isSelected ? t('studentPortal.selected') : selectedId ? t('studentPortal.change') : t('studentPortal.chooseThis')}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </AppShell>
    );
}
