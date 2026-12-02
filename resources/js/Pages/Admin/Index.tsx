import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { AppShell } from '@/layouts/AppShell';

interface AdminUserItem {
    id: number;
    name: string;
    username: string | null;
    email: string | null;
    phone: string | null;
    role: string;
    department_id: number | null;
    is_active: boolean;
    telegram_id: number | null;
    department?: { name_uz: string; name_ru?: string };
}

export default function AdminIndex({
    departments,
    users,
    academicYears,
}: {
    departments: Array<{ id: number; name_uz: string; name_ru?: string; code: string; faculty_name: string | null }>;
    users: AdminUserItem[];
    academicYears: Array<{ id: number; name: string; start_date: string; end_date: string; is_current: boolean; semesters: Array<{ id: number; number: number; name_uz: string; name_ru?: string }> }>;
}) {
    const { t, i18n } = useTranslation();
    const [tab, setTab] = useState<'departments' | 'users' | 'years'>('departments');

    const deptForm = useForm({ name_uz: '', name_ru: '', code: '', faculty_name: '' });
    const userForm = useForm({
        name: '',
        phone: '',
        username: '',
        email: '',
        telegram_id: '',
        role: 'teacher',
        department_id: String(departments[0]?.id ?? ''),
        preferred_lang: 'uz',
        password: 'password',
    });
    const yearForm = useForm({
        name: '',
        start_date: `${new Date().getFullYear()}-09-01`,
        end_date: `${new Date().getFullYear() + 1}-06-30`,
        is_current: true,
    });
    const semForm = useForm({
        academic_year_id: String(academicYears[0]?.id ?? ''),
        number: 1,
        name_uz: '',
        name_ru: '',
        start_date: `${new Date().getFullYear()}-09-01`,
        end_date: `${new Date().getFullYear() + 1}-01-25`,
        is_active: true,
    });

    const deptName = (d?: { name_uz: string; name_ru?: string } | null) =>
        d ? (i18n.language === 'ru' ? (d.name_ru ?? d.name_uz) : d.name_uz) : '-';

    const toggleUserActive = (u: AdminUserItem) => {
        router.put(`/admin/users/${u.id}`, {
            name: u.name,
            email: u.email,
            phone: u.phone,
            telegram_id: u.telegram_id,
            role: u.role,
            department_id: u.department_id ?? departments[0]?.id,
            is_active: !u.is_active,
        });
    };

    return (
        <AppShell title={t('nav.admin')}>
            <Head title={t('nav.admin')} />

            <div className="flex flex-wrap gap-1.5">
                {[
                    ['departments', `${t('admin.departmentsTab')} (${departments.length})`],
                    ['users', `${t('admin.usersTab')} (${users.length})`],
                    ['years', `${t('admin.yearsTab')} (${academicYears.length})`],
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

            {tab === 'departments' && (
                <div className="space-y-4">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            deptForm.post('/admin/departments', { onSuccess: () => deptForm.reset() });
                        }}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-3 gap-3"
                    >
                        <input required placeholder={t('admin.deptNameUz')} value={deptForm.data.name_uz} onChange={(e) => deptForm.setData('name_uz', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input required placeholder={t('admin.deptNameRu')} value={deptForm.data.name_ru} onChange={(e) => deptForm.setData('name_ru', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input required placeholder={t('admin.code')} value={deptForm.data.code} onChange={(e) => deptForm.setData('code', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input placeholder={t('admin.faculty')} value={deptForm.data.faculty_name} onChange={(e) => deptForm.setData('faculty_name', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm md:col-span-2" />
                        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">{t('common.add')}</button>
                    </form>
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                        {departments.map((d) => (
                            <div key={d.id} className="p-4 flex justify-between text-sm">
                                <div>
                                    <div className="font-semibold">{deptName(d)} ({d.code})</div>
                                    <div className="text-xs text-slate-500">{d.faculty_name ?? '-'}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === 'users' && (
                <div className="space-y-4">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            userForm.post('/admin/users', { onSuccess: () => userForm.reset('name', 'phone', 'username', 'email', 'telegram_id') });
                        }}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-4 gap-3"
                    >
                        <input required placeholder={t('admin.fullName')} value={userForm.data.name} onChange={(e) => userForm.setData('name', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <div>
                            <input required type="tel" placeholder={t('admin.phone')} value={userForm.data.phone} onChange={(e) => userForm.setData('phone', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                            {userForm.errors.phone && <p className="text-xs text-rose-600 mt-1">{userForm.errors.phone}</p>}
                        </div>
                        <input placeholder={t('admin.username')} value={userForm.data.username} onChange={(e) => userForm.setData('username', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input placeholder={t('admin.telegramId')} value={userForm.data.telegram_id} onChange={(e) => userForm.setData('telegram_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <select value={userForm.data.role} onChange={(e) => userForm.setData('role', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                            <option value="admin">{t('roles.admin')}</option>
                            <option value="department_head">{t('roles.department_head')}</option>
                            <option value="secretary">{t('roles.secretary')}</option>
                            <option value="teacher">{t('roles.teacher')}</option>
                            <option value="student">{t('roles.student')}</option>
                        </select>
                        <select value={userForm.data.department_id} onChange={(e) => userForm.setData('department_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm md:col-span-2">
                            {departments.map((d) => <option key={d.id} value={d.id}>{deptName(d)}</option>)}
                        </select>
                        <div className="flex gap-2">
                            <input required type="password" placeholder={t('admin.password')} value={userForm.data.password} onChange={(e) => userForm.setData('password', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                            <button type="submit" disabled={userForm.processing} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium shrink-0">{t('common.add')}</button>
                        </div>
                    </form>
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">{t('admin.fullName')}</th>
                                    <th className="px-4 py-3">{t('admin.login')}</th>
                                    <th className="px-4 py-3">{t('admin.role')}</th>
                                    <th className="px-4 py-3">{t('admin.department')}</th>
                                    <th className="px-4 py-3">Telegram ID</th>
                                    <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {users.map((u) => (
                                    <tr key={u.id}>
                                        <td className="px-4 py-3 font-medium">{u.name}</td>
                                        <td className="px-4 py-3 font-mono text-xs">{u.phone ?? u.username ?? '-'}</td>
                                        <td className="px-4 py-3 text-xs">{t(`roles.${u.role}`)}</td>
                                        <td className="px-4 py-3 text-xs">{deptName(u.department)}</td>
                                        <td className="px-4 py-3 font-mono text-xs">{u.telegram_id ?? '-'}</td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                type="button"
                                                onClick={() => toggleUserActive(u)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                                                    u.is_active
                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                                }`}
                                            >
                                                {u.is_active ? t('admin.active') : t('admin.inactive')}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'years' && (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                yearForm.post('/admin/academic-years', { onSuccess: () => yearForm.reset('name') });
                            }}
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
                        >
                            <h3 className="font-semibold text-sm">{t('admin.addYear')}</h3>
                            <input required placeholder={t('admin.yearName')} value={yearForm.data.name} onChange={(e) => yearForm.setData('name', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                            <div className="grid grid-cols-2 gap-2">
                                <input type="date" required value={yearForm.data.start_date} onChange={(e) => yearForm.setData('start_date', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                                <input type="date" required value={yearForm.data.end_date} onChange={(e) => yearForm.setData('end_date', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                            </div>
                            <div className="flex items-center justify-between">
                                <label className="text-xs flex items-center gap-1.5">
                                    <input type="checkbox" checked={yearForm.data.is_current} onChange={(e) => yearForm.setData('is_current', e.target.checked)} />
                                    {t('admin.makeCurrent')}
                                </label>
                                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">{t('common.add')}</button>
                            </div>
                        </form>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                semForm.post('/admin/semesters', { onSuccess: () => semForm.reset('name_uz', 'name_ru') });
                            }}
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
                        >
                            <h3 className="font-semibold text-sm">{t('admin.addSemester')}</h3>
                            <div className="grid grid-cols-2 gap-2">
                                <select value={semForm.data.academic_year_id} onChange={(e) => semForm.setData('academic_year_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                                    {academicYears.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
                                </select>
                                <input type="number" min={1} max={2} placeholder={t('admin.semesterNumber')} value={semForm.data.number} onChange={(e) => semForm.setData('number', Number(e.target.value))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                                <input required placeholder={t('admin.semesterNameUz')} value={semForm.data.name_uz} onChange={(e) => semForm.setData('name_uz', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                                <input required placeholder={t('admin.semesterNameRu')} value={semForm.data.name_ru} onChange={(e) => semForm.setData('name_ru', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                                <input type="date" required value={semForm.data.start_date} onChange={(e) => semForm.setData('start_date', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                                <input type="date" required value={semForm.data.end_date} onChange={(e) => semForm.setData('end_date', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                            </div>
                            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">{t('common.add')}</button>
                        </form>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                        {academicYears.map((y) => (
                            <div key={y.id} className="p-4">
                                <div className="font-semibold">{y.name} {y.is_current && <span className="text-xs text-emerald-600">{t('admin.current')}</span>}</div>
                                <div className="text-xs text-slate-500 mt-1">
                                    {t('admin.semesters')} {y.semesters.map((s) => (i18n.language === 'ru' ? (s.name_ru ?? s.name_uz) : s.name_uz)).join(', ')}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </AppShell>
    );
}
