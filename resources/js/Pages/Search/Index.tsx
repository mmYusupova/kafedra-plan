import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';

export default function SearchIndex({
    query,
    results,
}: {
    query: string;
    results: {
        teachers: Array<{ id: number; user?: { name: string } }>;
        students: Array<{ id: number; student_code: string; group_name: string; user?: { name: string } }>;
        tasks: Array<{ id: number; title: string; status: string }>;
        subjects: Array<{ id: number; name_uz: string; name_ru?: string; group_name: string }>;
        documents: Array<{ id: number; title: string }>;
        meetings: Array<{ id: number; title: string }>;
        inspections: Array<{ id: number; dormitory_name: string; inspection_date: string }>;
    };
}) {
    const { t, i18n } = useTranslation();
    const [q, setQ] = useState(query ?? '');

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/search', { q }, { preserveState: true });
    };

    const sections: Array<{ title: string; items: Array<{ label: string; href: string; external?: boolean }> }> = [
        { title: t('search.teachers'), items: results.teachers.map((x) => ({ label: x.user?.name ?? '-', href: `/teachers/${x.id}` })) },
        { title: t('search.students'), items: results.students.map((x) => ({ label: `${x.user?.name} (${x.group_name})`, href: '/subject-selection/manage' })) },
        { title: t('search.tasks'), items: results.tasks.map((x) => ({ label: `${x.title} [${t(`status.${x.status}`, x.status)}]`, href: '/tasks' })) },
        { title: t('search.subjects'), items: results.subjects.map((x) => ({ label: `${i18n.language === 'ru' ? (x.name_ru ?? x.name_uz) : x.name_uz} (${x.group_name})`, href: '/subject-selection/manage' })) },
        { title: t('search.documents'), items: results.documents.map((x) => ({ label: x.title, href: `/documents/${x.id}/download`, external: true })) },
        { title: t('search.meetings'), items: results.meetings.map((x) => ({ label: x.title, href: '/meetings' })) },
        { title: t('search.inspections'), items: results.inspections.map((x) => ({ label: `${x.dormitory_name} (${x.inspection_date.slice(0, 10)})`, href: '/ttj' })) },
    ];

    return (
        <AppShell title={t('nav.search')}>
            <Head title={t('nav.search')} />
            <form onSubmit={submit} className="flex gap-2">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder={t('search.placeholder')}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                </div>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium">
                    {t('search.button')}
                </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sections.map((sec) => (
                    <div key={sec.title} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-semibold text-sm">{sec.title} ({sec.items.length})</h3>
                        {sec.items.length > 0 ? (
                            <ul className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
                                {sec.items.map((item, i) => (
                                    <li key={i}>
                                        {item.external ? (
                                            <a href={item.href} className="hover:text-indigo-600 hover:underline">• {item.label}</a>
                                        ) : (
                                            <Link href={item.href} className="hover:text-indigo-600 hover:underline">• {item.label}</Link>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-xs text-slate-400">{t('common.noData')}</p>
                        )}
                    </div>
                ))}
            </div>
        </AppShell>
    );
}
