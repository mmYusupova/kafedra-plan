import { useTranslation } from 'react-i18next';

const COLOR_MAP: Record<string, string> = {
    planned: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    in_progress: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    in_review: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    submitted: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    approved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    overdue: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
    returned: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
    rejected: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
    scheduled: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
    cancelled: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export function StatusBadge({ status }: { status: string }) {
    const { t } = useTranslation();
    const cls = COLOR_MAP[status] ?? 'bg-slate-100 text-slate-700';

    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>
            {t(`status.${status}`, status)}
        </span>
    );
}
