import React, { useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { Camera, FileText, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { SharedProps } from '@/types';

interface InspectionItem {
    id: number;
    month_number: number;
    teacher_1_id: number;
    teacher_2_id: number;
    inspection_date: string;
    dormitory_name: string;
    room_info: string | null;
    dormitory_details: string | null;
    results: string | null;
    problems: string | null;
    proposals: string | null;
    photo_paths: string[] | null;
    status: string;
    teacher1?: { user?: { name: string } };
    teacher2?: { user?: { name: string } };
}

export default function DormitoryInspectionsIndex({
    inspections,
    teachers,
    academicYears,
    filters,
}: {
    inspections: InspectionItem[];
    teachers: Array<{ id: number; user: { name: string } }>;
    academicYears: Array<{ id: number; name: string }>;
    filters: { month_number?: string; status?: string };
}) {
    const { t } = useTranslation();
    const { auth } = usePage().props as unknown as SharedProps;
    const isStaff = ['admin', 'department_head', 'secretary'].includes(auth.user?.role ?? '');
    const myTeacherId = auth.user?.teacher?.id ?? null;

    const [showCreate, setShowCreate] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [uploadingId, setUploadingId] = useState<number | null>(null);
    const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

    const canEdit = (item: InspectionItem) =>
        isStaff || (myTeacherId !== null && (item.teacher_1_id === myTeacherId || item.teacher_2_id === myTeacherId));

    const createForm = useForm({
        academic_year_id: String(academicYears[0]?.id ?? ''),
        month_number: new Date().getMonth() + 1,
        teacher_1_id: String(teachers[0]?.id ?? ''),
        teacher_2_id: String(teachers[1]?.id ?? teachers[0]?.id ?? ''),
        inspection_date: new Date().toISOString().slice(0, 10),
        dormitory_name: '',
        room_info: '',
        dormitory_details: '',
    });

    const editForm = useForm<{
        _method: string;
        room_info: string;
        dormitory_details: string;
        results: string;
        problems: string;
        proposals: string;
        status: string;
        photos: File[];
    }>({
        _method: 'PUT',
        room_info: '',
        dormitory_details: '',
        results: '',
        problems: '',
        proposals: '',
        status: 'completed',
        photos: [],
    });

    const previewUrls = useMemo(
        () => editForm.data.photos.map((file) => URL.createObjectURL(file)),
        [editForm.data.photos]
    );

    const openEdit = (item: InspectionItem) => {
        setEditingId(editingId === item.id ? null : item.id);
        editForm.clearErrors();
        editForm.setData({
            _method: 'PUT',
            room_info: item.room_info ?? '',
            dormitory_details: item.dormitory_details ?? '',
            results: item.results ?? '',
            problems: item.problems ?? '',
            proposals: item.proposals ?? '',
            status: item.status === 'planned' ? 'completed' : item.status,
            photos: [],
        });
    };

    const submitCreate = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/ttj', {
            onSuccess: () => {
                createForm.reset();
                setShowCreate(false);
            },
        });
    };

    const submitUpdate = (e: React.FormEvent, id: number) => {
        e.preventDefault();
        editForm.post(`/ttj/${id}`, {
            forceFormData: true,
            onSuccess: () => setEditingId(null),
        });
    };

    const handleQuickPhotoUpload = (id: number, files: FileList | null) => {
        if (!files || files.length === 0) return;
        setUploadingId(id);
        router.post(
            `/ttj/${id}/photos`,
            { photos: Array.from(files) },
            {
                forceFormData: true,
                preserveScroll: true,
                onFinish: () => setUploadingId(null),
            }
        );
    };

    const handleDeletePhoto = (id: number, index: number) => {
        router.delete(`/ttj/${id}/photo/${index}`, { preserveScroll: true });
    };

    return (
        <AppShell title={t('nav.ttj')}>
            <Head title={t('nav.ttj')} />

            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm text-slate-500 mr-2">{t('ttj.subtitle')}</p>
                    <select
                        value={filters?.month_number ?? ''}
                        onChange={(e) => router.get('/ttj', { ...filters, month_number: e.target.value }, { preserveState: true })}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                        <option value="">{t('ttj.allMonths')}</option>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                            <option key={m} value={m}>{m}{t('ttj.monthSuffix')}</option>
                        ))}
                    </select>
                    <select
                        value={filters?.status ?? ''}
                        onChange={(e) => router.get('/ttj', { ...filters, status: e.target.value }, { preserveState: true })}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                        <option value="">{t('reports.allStatuses')}</option>
                        <option value="planned">{t('ttj.statuses.planned')}</option>
                        <option value="in_progress">{t('ttj.statuses.in_progress')}</option>
                        <option value="completed">{t('ttj.statuses.completed')}</option>
                        <option value="overdue">{t('ttj.statuses.overdue')}</option>
                    </select>
                </div>
                {isStaff && (
                    <button onClick={() => setShowCreate(!showCreate)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1.5">
                        <Plus className="w-4 h-4" /> {t('ttj.addInspection')}
                    </button>
                )}
            </div>

            {showCreate && isStaff && (
                <form onSubmit={submitCreate} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <select value={createForm.data.academic_year_id} onChange={(e) => createForm.setData('academic_year_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                        {academicYears.map((y) => (
                            <option key={y.id} value={y.id}>{y.name}</option>
                        ))}
                    </select>
                    <input type="number" min={1} max={12} value={createForm.data.month_number} onChange={(e) => createForm.setData('month_number', Number(e.target.value))} placeholder={t('ttj.monthNumber')} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <input type="date" required value={createForm.data.inspection_date} onChange={(e) => createForm.setData('inspection_date', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <select value={createForm.data.teacher_1_id} onChange={(e) => createForm.setData('teacher_1_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                        {teachers.map((tc) => <option key={tc.id} value={tc.id}>{t('ttj.teacher1')}: {tc.user.name}</option>)}
                    </select>
                    <select value={createForm.data.teacher_2_id} onChange={(e) => createForm.setData('teacher_2_id', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                        {teachers.map((tc) => <option key={tc.id} value={tc.id}>{t('ttj.teacher2')}: {tc.user.name}</option>)}
                    </select>
                    <input required placeholder={t('ttj.dormName')} value={createForm.data.dormitory_name} onChange={(e) => createForm.setData('dormitory_name', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <input placeholder={t('ttj.roomInfo')} value={createForm.data.room_info} onChange={(e) => createForm.setData('room_info', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm md:col-span-2" />
                    <button type="submit" disabled={createForm.processing} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
                        {t('common.save')}
                    </button>
                </form>
            )}

            <div className="space-y-3">
                {inspections.map((item) => {
                    const editable = canEdit(item);
                    return (
                        <div key={item.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
                                            {item.month_number}{t('ttj.monthSuffix')}
                                        </span>
                                        <h3 className="font-semibold">{item.dormitory_name}</h3>
                                        <StatusBadge status={item.status} />
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">
                                        {t('ttj.date')}: {item.inspection_date.slice(0, 10)} • {t('ttj.teachers')}: {item.teacher1?.user?.name}, {item.teacher2?.user?.name}
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    {editable && (
                                        <>
                                            <label className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-medium flex items-center gap-1 cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-900">
                                                <ImagePlus className="w-3.5 h-3.5" />
                                                {uploadingId === item.id ? '...' : t('ttj.addPhotosBtn')}
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    multiple
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        handleQuickPhotoUpload(item.id, e.target.files);
                                                        e.target.value = '';
                                                    }}
                                                />
                                            </label>
                                            <button onClick={() => openEdit(item)} className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1">
                                                <Camera className="w-3.5 h-3.5" /> {t('ttj.enterResult')}
                                            </button>
                                        </>
                                    )}
                                    <a href={`/ttj/${item.id}/pdf`} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-medium flex items-center gap-1">
                                        <FileText className="w-3.5 h-3.5" /> PDF
                                    </a>
                                </div>
                            </div>

                            {item.dormitory_details && <div className="text-xs text-slate-500">{item.dormitory_details}</div>}
                            {item.results && <div className="text-sm"><strong>{t('ttj.results')}:</strong> {item.results}</div>}
                            {item.problems && <div className="text-sm text-rose-600"><strong>{t('ttj.problems')}:</strong> {item.problems}</div>}
                            {item.proposals && <div className="text-sm text-emerald-700 dark:text-emerald-400"><strong>{t('ttj.proposals')}:</strong> {item.proposals}</div>}

                            {item.photo_paths && item.photo_paths.length > 0 && (
                                <div className="flex flex-wrap gap-2.5">
                                    {item.photo_paths.map((_, idx) => {
                                        const url = `/ttj/${item.id}/photo/${idx}?v=${item.photo_paths?.length ?? 0}`;
                                        return (
                                            <div key={idx} className="relative group">
                                                <img
                                                    src={url}
                                                    alt="TTJ"
                                                    onClick={() => setLightboxUrl(url)}
                                                    className="h-24 w-32 object-cover rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:opacity-90"
                                                />
                                                {editable && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeletePhoto(item.id, idx)}
                                                        title={t('common.delete')}
                                                        className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white opacity-90 hover:bg-rose-600"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {editingId === item.id && editable && (
                                <form onSubmit={(e) => submitUpdate(e, item.id)} className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl space-y-2.5">
                                    {Object.values(editForm.errors).length > 0 && (
                                        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-xs text-rose-700 dark:text-rose-300 space-y-0.5">
                                            {Object.values(editForm.errors).map((err, i) => <div key={i}>• {err}</div>)}
                                        </div>
                                    )}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                        <input placeholder={t('ttj.roomInfo')} value={editForm.data.room_info} onChange={(e) => editForm.setData('room_info', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
                                        <select value={editForm.data.status} onChange={(e) => editForm.setData('status', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
                                            <option value="planned">{t('ttj.statuses.planned')}</option>
                                            <option value="in_progress">{t('ttj.statuses.in_progress')}</option>
                                            <option value="completed">{t('ttj.statuses.completed')}</option>
                                            <option value="overdue">{t('ttj.statuses.overdue')}</option>
                                        </select>
                                    </div>
                                    <textarea placeholder={t('ttj.detailsPlaceholder')} value={editForm.data.dormitory_details} onChange={(e) => editForm.setData('dormitory_details', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" rows={2} />
                                    <textarea placeholder={t('ttj.resultsPlaceholder')} value={editForm.data.results} onChange={(e) => editForm.setData('results', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" rows={2} />
                                    <textarea placeholder={t('ttj.problemsPlaceholder')} value={editForm.data.problems} onChange={(e) => editForm.setData('problems', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" rows={2} />
                                    <textarea placeholder={t('ttj.proposalsPlaceholder')} value={editForm.data.proposals} onChange={(e) => editForm.setData('proposals', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" rows={2} />

                                    <div className="space-y-2">
                                        <div className="text-xs text-slate-500">{t('ttj.uploadPhotosHint')}</div>
                                        {previewUrls.length > 0 && (
                                            <div className="flex flex-wrap gap-2">
                                                {previewUrls.map((src, i) => (
                                                    <img key={i} src={src} alt="Preview" className="h-16 w-20 object-cover rounded-lg border border-indigo-400" />
                                                ))}
                                            </div>
                                        )}
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    multiple
                                                    onChange={(e) => editForm.setData('photos', Array.from(e.target.files ?? []))}
                                                    className="text-xs"
                                                />
                                                {editForm.data.photos.length > 0 && (
                                                    <span className="text-xs text-indigo-600 font-medium">
                                                        {t('ttj.selectedPhotos', { count: editForm.data.photos.length })}
                                                    </span>
                                                )}
                                            </div>
                                            <button type="submit" disabled={editForm.processing} className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-medium">
                                                {t('common.save')}
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            )}
                        </div>
                    );
                })}
            </div>

            {lightboxUrl && (
                <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setLightboxUrl(null)}>
                    <button type="button" onClick={() => setLightboxUrl(null)} className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20">
                        <X className="w-5 h-5" />
                    </button>
                    <img src={lightboxUrl} alt="TTJ full" className="max-h-[85vh] max-w-full rounded-2xl shadow-2xl" onClick={(e) => e.stopPropagation()} />
                </div>
            )}
        </AppShell>
    );
}
