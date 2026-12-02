import React, { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { Eye, Plus, Power, Search } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { SharedProps } from '@/types';

interface TeacherItem {
    id: number;
    position: string;
    academic_degree: string | null;
    academic_title: string | null;
    specialization: string | null;
    is_active: boolean;
    user: { id: number; name: string; email: string | null; phone: string | null; username: string | null };
    department: { id: number; name_uz: string; name_ru?: string };
}

export default function TeachersIndex({
    teachers,
    filters,
}: {
    teachers: TeacherItem[];
    filters: { search?: string; status?: string };
}) {
    const { t, i18n } = useTranslation();
    const { auth } = usePage().props as unknown as SharedProps;
    const isStaff = ['admin', 'department_head', 'secretary'].includes(auth.user?.role ?? '');
    const [showModal, setShowModal] = useState(false);
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    const form = useForm({
        name: '',
        username: '',
        email: '',
        phone: '',
        position: '',
        academic_degree: '',
        academic_title: '',
        specialization: '',
        password: 'password',
    });

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/teachers', { search, status }, { preserveState: true });
    };

    const submitCreate = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/teachers', {
            onSuccess: () => {
                form.reset();
                setShowModal(false);
            },
        });
    };

    return (
        <AppShell title={t('nav.teachers')}>
            <Head title={t('nav.teachers')} />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <form onSubmit={applyFilter} className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('teachers.searchPlaceholder')}
                            className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                        />
                    </div>
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    >
                        <option value="">{t('teachers.allStates')}</option>
                        <option value="active">{t('teachers.active')}</option>
                        <option value="inactive">{t('teachers.inactive')}</option>
                    </select>
                    <button type="submit" className="px-4 py-2 rounded-xl bg-slate-800 text-white text-sm">
                        {t('common.filter')}
                    </button>
                </form>

                {isStaff && (
                    <button
                        onClick={() => setShowModal(!showModal)}
                        className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        {t('teachers.addTeacher')}
                    </button>
                )}
            </div>

            {showModal && isStaff && (
                <form onSubmit={submitCreate} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input required placeholder={t('teachers.fullName')} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <div>
                        <input required type="tel" placeholder={t('admin.phone')} value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        {form.errors.phone && <p className="text-xs text-rose-600 mt-1">{form.errors.phone}</p>}
                    </div>
                    <input required type="password" placeholder={t('admin.password')} value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <input placeholder={t('admin.username')} value={form.data.username} onChange={(e) => form.setData('username', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <input type="email" placeholder={t('teachers.email')} value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <input required placeholder={t('teachers.position')} value={form.data.position} onChange={(e) => form.setData('position', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <input placeholder={t('teachers.degree')} value={form.data.academic_degree} onChange={(e) => form.setData('academic_degree', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <input placeholder={t('teachers.specialization')} value={form.data.specialization} onChange={(e) => form.setData('specialization', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <button type="submit" disabled={form.processing} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
                        {t('common.save')}
                    </button>
                </form>
            )}

            {/* Mobile Card List */}
            <div className="md:hidden space-y-2.5">
                {teachers.map((teacher) => (
                    <div key={teacher.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                            <Link href={`/teachers/${teacher.id}`} className="font-semibold text-indigo-600 dark:text-indigo-400">
                                {teacher.user.name}
                            </Link>
                            <span className={`px-2 py-0.5 rounded-full text-xs shrink-0 ${teacher.is_active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                                {teacher.is_active ? t('teachers.active') : t('teachers.inactive')}
                            </span>
                        </div>
                        <div className="text-xs text-slate-500">{teacher.position} {teacher.academic_degree ? `• ${teacher.academic_degree}` : ''}</div>
                        {teacher.specialization && <div className="text-xs text-slate-600 dark:text-slate-300">{teacher.specialization}</div>}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                            <span className="text-slate-500">{teacher.user.phone ?? teacher.user.email ?? '-'}</span>
                            <div className="flex gap-2">
                                <Link href={`/teachers/${teacher.id}`} className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-medium">
                                    {t('teachers.profile')}
                                </Link>
                                {isStaff && (
                                    <Link href={`/teachers/${teacher.id}/toggle-active`} method="post" as="button" className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                                        <Power className="w-3.5 h-3.5" />
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                        <tr>
                            <th className="px-4 py-3">{t('teachers.fullName')}</th>
                            <th className="px-4 py-3">{t('teachers.positionTitle')}</th>
                            <th className="px-4 py-3">{t('teachers.specialization')}</th>
                            <th className="px-4 py-3">{t('teachers.contact')}</th>
                            <th className="px-4 py-3">{t('teachers.state')}</th>
                            <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {teachers.map((teacher) => (
                            <tr key={teacher.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                <td className="px-4 py-3 font-medium">
                                    <Link href={`/teachers/${teacher.id}`} className="text-indigo-600 dark:text-indigo-400 hover:underline">
                                        {teacher.user.name}
                                    </Link>
                                    <div className="text-xs text-slate-500">
                                        {i18n.language === 'ru' ? (teacher.department?.name_ru ?? teacher.department?.name_uz) : teacher.department?.name_uz}
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <div>{teacher.position}</div>
                                    <div className="text-xs text-slate-500">{teacher.academic_degree} {teacher.academic_title}</div>
                                </td>
                                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{teacher.specialization ?? '-'}</td>
                                <td className="px-4 py-3 text-xs">
                                    <div>{teacher.user.email ?? '-'}</div>
                                    <div className="text-slate-500">{teacher.user.phone ?? '-'}</div>
                                </td>
                                <td className="px-4 py-3">
                                    <span className={`px-2 py-0.5 rounded-full text-xs ${teacher.is_active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                                        {teacher.is_active ? t('teachers.active') : t('teachers.inactive')}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                                    <Link href={`/teachers/${teacher.id}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
                                        <Eye className="w-3.5 h-3.5" /> {t('teachers.profile')}
                                    </Link>
                                    {isStaff && (
                                        <Link
                                            href={`/teachers/${teacher.id}/toggle-active`}
                                            method="post"
                                            as="button"
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-xs"
                                        >
                                            <Power className="w-3.5 h-3.5" />
                                        </Link>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AppShell>
    );
}
