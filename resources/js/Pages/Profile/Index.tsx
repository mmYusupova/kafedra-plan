import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { KeyRound, Save, ShieldCheck, Smartphone, UserCircle2 } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { AuthUser, LocaleCode } from '@/types';

export default function ProfileIndex({ profile }: { profile: AuthUser }) {
    const { t, i18n } = useTranslation();

    const infoForm = useForm({
        name: profile.name,
        email: profile.email ?? '',
        phone: profile.phone ?? '',
        preferred_lang: profile.preferred_lang ?? 'uz',
        position: profile.teacher?.position ?? '',
        academic_degree: profile.teacher?.academic_degree ?? '',
        academic_title: profile.teacher?.academic_title ?? '',
        specialization: profile.teacher?.specialization ?? '',
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submitInfo = (e: React.FormEvent) => {
        e.preventDefault();
        infoForm.put('/profile', {
            onSuccess: () => {
                i18n.changeLanguage(infoForm.data.preferred_lang);
            },
        });
    };

    const submitPassword = (e: React.FormEvent) => {
        e.preventDefault();
        passwordForm.put('/profile/password', {
            onSuccess: () => passwordForm.reset(),
        });
    };

    const deptName = i18n.language === 'ru'
        ? (profile.department?.name_ru ?? profile.department?.name_uz)
        : profile.department?.name_uz;

    return (
        <AppShell title={t('nav.profile')}>
            <Head title={t('nav.profile')} />

            {/* Profile Header Card */}
            <div className="bg-gradient-to-r from-indigo-600 to-indigo-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="h-14 w-14 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                        <UserCircle2 className="w-8 h-8" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-lg font-bold truncate">{profile.name}</div>
                        <div className="text-xs text-indigo-100 flex flex-wrap items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15">
                                <ShieldCheck className="w-3 h-3" /> {t(`roles.${profile.role}`)}
                            </span>
                            {deptName && <span className="truncate">• {deptName}</span>}
                        </div>
                    </div>
                </div>

                <div className="text-xs bg-white/10 rounded-xl px-3.5 py-2.5 flex items-center gap-2 self-start sm:self-auto">
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <div>
                        <div className="opacity-80">{t('profile.telegramStatus')}</div>
                        <div className="font-semibold">
                            {profile.telegram_id
                                ? `${t('profile.telegramLinked')} (ID: ${profile.telegram_id})`
                                : t('profile.telegramNotLinked')}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Main Personal & Role Details Form */}
                <form onSubmit={submitInfo} className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <h2 className="font-semibold text-base">{t('profile.personalInfo')}</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">{t('teachers.fullName')}</label>
                            <input
                                required
                                value={infoForm.data.name}
                                onChange={(e) => infoForm.setData('name', e.target.value)}
                                className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">{t('admin.login')}</label>
                            <input
                                disabled
                                value={profile.username ?? '-'}
                                className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 text-slate-500 text-base sm:text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">{t('teachers.email')}</label>
                            <input
                                type="email"
                                value={infoForm.data.email}
                                onChange={(e) => infoForm.setData('email', e.target.value)}
                                className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                            />
                            {infoForm.errors.email && <p className="text-xs text-rose-600 mt-1">{infoForm.errors.email}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">{t('teachers.phone')}</label>
                            <input
                                value={infoForm.data.phone}
                                onChange={(e) => infoForm.setData('phone', e.target.value)}
                                className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-medium text-slate-500 mb-1">{t('profile.language')}</label>
                            <select
                                value={infoForm.data.preferred_lang}
                                onChange={(e) => infoForm.setData('preferred_lang', e.target.value as LocaleCode)}
                                className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                            >
                                <option value="uz">O'zbekcha (Lotin)</option>
                                <option value="ru">Русский</option>
                            </select>
                        </div>
                    </div>

                    {profile.teacher && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                            <h3 className="font-semibold text-sm">{t('profile.teacherInfo')}</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input
                                    placeholder={t('teachers.position')}
                                    value={infoForm.data.position}
                                    onChange={(e) => infoForm.setData('position', e.target.value)}
                                    className="px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                                />
                                <input
                                    placeholder={t('teachers.degree')}
                                    value={infoForm.data.academic_degree}
                                    onChange={(e) => infoForm.setData('academic_degree', e.target.value)}
                                    className="px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                                />
                                <input
                                    placeholder={t('teachers.title')}
                                    value={infoForm.data.academic_title}
                                    onChange={(e) => infoForm.setData('academic_title', e.target.value)}
                                    className="px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                                />
                                <input
                                    placeholder={t('teachers.specialization')}
                                    value={infoForm.data.specialization}
                                    onChange={(e) => infoForm.setData('specialization', e.target.value)}
                                    className="px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                                />
                            </div>
                        </div>
                    )}

                    {profile.student && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                            <h3 className="font-semibold text-sm">{t('profile.studentInfo')}</h3>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                                    <div className="text-xs text-slate-500">{t('profile.studentCode')}</div>
                                    <div className="font-semibold font-mono">{profile.student.student_code}</div>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                                    <div className="text-xs text-slate-500">{t('profile.courseGroup')}</div>
                                    <div className="font-semibold">{profile.student.course}-kurs • {profile.student.group_name}</div>
                                </div>
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={infoForm.processing}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium flex items-center justify-center gap-2"
                    >
                        <Save className="w-4 h-4" /> {t('common.save')}
                    </button>
                </form>

                {/* Change Password Form */}
                <form onSubmit={submitPassword} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 h-fit">
                    <h2 className="font-semibold text-base flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-indigo-600" />
                        {t('profile.changePassword')}
                    </h2>

                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">{t('profile.currentPassword')}</label>
                        <input
                            type="password"
                            required
                            value={passwordForm.data.current_password}
                            onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                        />
                        {passwordForm.errors.current_password && <p className="text-xs text-rose-600 mt-1">{passwordForm.errors.current_password}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">{t('profile.newPassword')}</label>
                        <input
                            type="password"
                            required
                            value={passwordForm.data.password}
                            onChange={(e) => passwordForm.setData('password', e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                        />
                        {passwordForm.errors.password && <p className="text-xs text-rose-600 mt-1">{passwordForm.errors.password}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">{t('profile.confirmPassword')}</label>
                        <input
                            type="password"
                            required
                            value={passwordForm.data.password_confirmation}
                            onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={passwordForm.processing}
                        className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-sm font-medium"
                    >
                        {t('profile.updatePassword')}
                    </button>
                </form>
            </div>
        </AppShell>
    );
}
