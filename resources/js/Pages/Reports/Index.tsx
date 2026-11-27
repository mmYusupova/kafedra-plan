import { useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { SharedProps } from '@/types';

const REPORT_TITLES: Record<string, string> = {
    teachers_activity: "O'qituvchilar faoliyati",
    tasks_completion: 'Vazifalar bajarilishi',
    annual_plan: 'Yillik reja ijrosi',
    dormitory_inspections: 'TTJ tekshiruvlari',
    independent_study: "Mustaqil ta'lim kuni",
    subject_selections: 'Talabalarning fan tanlovi',
    academic_activities: 'Ilmiy va metodik faoliyat',
    meeting_decisions: "Yig'ilish qarorlarining ijrosi",
};

export default function ReportsIndex({
    reportTypes,
    departments,
    teachers,
}: {
    reportTypes: string[];
    departments: Array<{ id: number; name_uz: string; name_ru?: string } | null>;
    teachers: Array<{ id: number; user: { name: string } }>;
}) {
    const { t, i18n } = useTranslation();
    const { auth } = usePage<SharedProps>().props;
    const [departmentId, setDepartmentId] = useState('');
    const [teacherId, setTeacherId] = useState('');
    const [status, setStatus] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const qs = new URLSearchParams({
        ...(departmentId ? { department_id: departmentId } : {}),
        ...(teacherId ? { teacher_id: teacherId } : {}),
        ...(status ? { status } : {}),
        ...(dateFrom ? { date_from: dateFrom } : {}),
        ...(dateTo ? { date_to: dateTo } : {}),
    }).toString();

    return (
        <AppShell title={t('nav.reports')}>
            <Head title={t('nav.reports')} />

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3">
                {auth.user?.role === 'admin' && (
                    <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                        <option value="">{t('reports.allDepartments')}</option>
                        {departments.filter(Boolean).map((d) => (
                            <option key={d!.id} value={d!.id}>{i18n.language === 'ru' ? (d!.name_ru ?? d!.name_uz) : d!.name_uz}</option>
                        ))}
                    </select>
                )}
                <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                    <option value="">{t('reports.allTeachers')}</option>
                    {teachers.map((tc) => <option key={tc.id} value={tc.id}>{tc.user.name}</option>)}
                </select>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                    <option value="">{t('reports.allStatuses')}</option>
                    <option value="completed">{t('status.completed')}</option>
                    <option value="in_progress">{t('status.in_progress')}</option>
                    <option value="overdue">{t('status.overdue')}</option>
                </select>
                <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {reportTypes.map((type) => (
                    <div key={type} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-4">
                        <div className="font-semibold text-sm">{t(`reports.${type}`, REPORT_TITLES[type] ?? type)}</div>
                        <div className="flex gap-2">
                            <a
                                href={`/reports/${type}/pdf${qs ? `?${qs}` : ''}`}
                                className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-medium flex items-center justify-center gap-1"
                            >
                                <FileText className="w-3.5 h-3.5" /> PDF
                            </a>
                            <a
                                href={`/reports/${type}/excel${qs ? `?${qs}` : ''}`}
                                className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium flex items-center justify-center gap-1"
                            >
                                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                            </a>
                        </div>
                    </div>
                ))}
            </div>
        </AppShell>
    );
}
