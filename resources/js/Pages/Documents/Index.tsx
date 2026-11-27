import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { Download, Search, Trash2, Upload } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';

export default function DocumentsIndex({
    documents,
    filters,
}: {
    documents: Array<{ id: number; title: string; category: string; file_name: string; created_at: string; uploader?: { name: string } }>;
    filters: { category?: string; search?: string };
}) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search ?? '');
    const form = useForm<{ title: string; category: string; file: File | null }>({
        title: '',
        category: 'general',
        file: null,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/documents', {
            forceFormData: true,
            onSuccess: () => form.reset(),
        });
    };

    const applyFilter = (patch: Record<string, string>) => {
        router.get('/documents', { ...filters, search, ...patch }, { preserveState: true });
    };

    return (
        <AppShell title={t('nav.documents')}>
            <Head title={t('nav.documents')} />

            <div className="flex flex-wrap items-center gap-2">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilter({});
                    }}
                    className="flex items-center gap-2"
                >
                    <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('common.searchPlaceholder')}
                            className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                        />
                    </div>
                    <button type="submit" className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-medium">
                        {t('common.filter')}
                    </button>
                </form>

                <select
                    value={filters.category ?? ''}
                    onChange={(e) => applyFilter({ category: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                    <option value="">{t('documents.allCategories')}</option>
                    <option value="general">{t('documents.categories.general')}</option>
                    <option value="order">{t('documents.categories.order')}</option>
                    <option value="syllabus">{t('documents.categories.syllabus')}</option>
                    <option value="protocol">{t('documents.categories.protocol')}</option>
                </select>
            </div>

            <form onSubmit={submit} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                <input required placeholder={t('documents.titlePlaceholder')} value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <select value={form.data.category} onChange={(e) => form.setData('category', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                    <option value="general">{t('documents.categories.general')}</option>
                    <option value="order">{t('documents.categories.order')}</option>
                    <option value="syllabus">{t('documents.categories.syllabus')}</option>
                    <option value="protocol">{t('documents.categories.protocol')}</option>
                </select>
                <input type="file" required onChange={(e) => form.setData('file', e.target.files?.[0] ?? null)} className="text-xs" />
                <button type="submit" disabled={form.processing} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center justify-center gap-1.5">
                    <Upload className="w-4 h-4" /> {t('documents.upload')}
                </button>
            </form>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                {documents.map((doc) => (
                    <div key={doc.id} className="p-4 flex items-center justify-between gap-3">
                        <div>
                            <div className="font-medium text-sm">{doc.title}</div>
                            <div className="text-xs text-slate-500">{doc.file_name} • {t(`documents.categories.${doc.category}`, doc.category)} • {doc.uploader?.name}</div>
                        </div>
                        <div className="flex items-center gap-2">
                            <a href={`/documents/${doc.id}/download`} className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-medium flex items-center gap-1">
                                <Download className="w-3.5 h-3.5" /> {t('documents.download')}
                            </a>
                            <Link href={`/documents/${doc.id}`} method="delete" as="button" className="p-1.5 text-rose-600">
                                <Trash2 className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>
                ))}
            </div>
        </AppShell>
    );
}
