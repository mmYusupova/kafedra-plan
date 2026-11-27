import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { CheckSquare, FileText, Plus } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { SharedProps } from '@/types';

interface DecisionItem {
    [key: string]: string | number | null | undefined;
    id?: number;
    decision: string;
    responsible_teacher_id: number | string | null;
    due_date: string | null;
    linked_task_id?: number | null;
}

interface MeetingItem {
    id: number;
    title: string;
    meeting_datetime: string;
    location: string | null;
    agenda: string[] | null;
    participants: string[] | null;
    status: string;
    minutes?: { minutes_text: string | null; decisions: DecisionItem[] | null };
}

export default function MeetingsIndex({
    meetings,
    teachers,
}: {
    meetings: MeetingItem[];
    teachers: Array<{ id: number; user: { name: string } }>;
}) {
    const { t } = useTranslation();
    const { auth } = usePage().props as unknown as SharedProps;
    const isStaff = ['admin', 'department_head', 'secretary'].includes(auth.user?.role ?? '');
    const [showCreate, setShowCreate] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [agendaInput, setAgendaInput] = useState('');
    const [participantsInput, setParticipantsInput] = useState('');
    const [minutesText, setMinutesText] = useState('');
    const [decisions, setDecisions] = useState<DecisionItem[]>([]);

    const createForm = useForm({
        title: '',
        meeting_datetime: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
        location: '',
        agenda: [] as string[],
        participants: [] as string[],
    });

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.transform((d) => ({
            ...d,
            agenda: agendaInput.split('\n').map((s) => s.trim()).filter(Boolean),
            participants: participantsInput.split(',').map((s) => s.trim()).filter(Boolean),
        }));
        createForm.post('/meetings', {
            onSuccess: () => {
                createForm.reset();
                setAgendaInput('');
                setParticipantsInput('');
                setShowCreate(false);
            },
        });
    };

    const openMinutes = (m: MeetingItem) => {
        setEditingId(m.id);
        setMinutesText(m.minutes?.minutes_text ?? '');
        setDecisions(m.minutes?.decisions ?? [{ decision: '', responsible_teacher_id: teachers[0]?.id ?? null, due_date: new Date().toISOString().slice(0, 10) }]);
    };

    const saveMinutes = (m: MeetingItem) => {
        router.post(`/meetings/${m.id}/minutes`, {
            status: 'completed',
            minutes_text: minutesText,
            decisions: decisions.filter((d) => d.decision.trim() !== ''),
        });
        setEditingId(null);
    };

    return (
        <AppShell title={t('nav.meetings')}>
            <Head title={t('nav.meetings')} />

            <div className="flex justify-end">
                {isStaff && (
                    <button onClick={() => setShowCreate(!showCreate)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1.5">
                        <Plus className="w-4 h-4" /> {t('meetings.schedule')}
                    </button>
                )}
            </div>

            {showCreate && isStaff && (
                <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input required placeholder={t('meetings.title')} value={createForm.data.title} onChange={(e) => createForm.setData('title', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input type="datetime-local" required value={createForm.data.meeting_datetime} onChange={(e) => createForm.setData('meeting_datetime', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input placeholder={t('meetings.location')} value={createForm.data.location} onChange={(e) => createForm.setData('location', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    </div>
                    <textarea placeholder={t('meetings.agendaPlaceholder')} value={agendaInput} onChange={(e) => setAgendaInput(e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" rows={2} />
                    <input placeholder={t('meetings.participantsPlaceholder')} value={participantsInput} onChange={(e) => setParticipantsInput(e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                    <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">{t('common.save')}</button>
                </form>
            )}

            <div className="space-y-3">
                {meetings.map((m) => (
                    <div key={m.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold">{m.title}</h3>
                                    <StatusBadge status={m.status} />
                                </div>
                                <div className="text-xs text-slate-500 mt-0.5">
                                    {m.meeting_datetime.slice(0, 16).replace('T', ' ')} • {m.location ?? '-'}
                                </div>
                            </div>
                            <div className="flex gap-2">
                                {isStaff && (
                                    <button onClick={() => openMinutes(m)} className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium">
                                        {t('meetings.minutesBtn')}
                                    </button>
                                )}
                                <a href={`/meetings/${m.id}/pdf`} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-medium flex items-center gap-1">
                                    <FileText className="w-3.5 h-3.5" /> {t('meetings.minutesPdf')}
                                </a>
                            </div>
                        </div>

                        {m.minutes?.decisions && m.minutes.decisions.length > 0 && (
                            <div className="space-y-1.5">
                                <div className="text-xs font-semibold text-slate-500">{t('meetings.decisionsTitle')}</div>
                                {m.minutes.decisions.map((d, idx) => (
                                    <div key={idx} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs">
                                        <span>{idx + 1}. {d.decision} ({t('meetings.deadline')}: {d.due_date ?? '-'})</span>
                                        {d.linked_task_id ? (
                                            <span className="text-emerald-600 font-medium">{t('meetings.taskCreated', { id: d.linked_task_id })}</span>
                                        ) : (
                                            isStaff && (
                                                <button
                                                    onClick={() => router.post(`/meetings/${m.id}/decision-task`, { decision_index: idx })}
                                                    className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white flex items-center gap-1"
                                                >
                                                    <CheckSquare className="w-3 h-3" /> {t('meetings.createTask')}
                                                </button>
                                            )
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {editingId === m.id && (
                            <div className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-xl space-y-2.5">
                                <textarea placeholder={t('meetings.minutesPlaceholder')} value={minutesText} onChange={(e) => setMinutesText(e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" rows={3} />
                                {decisions.map((d, idx) => (
                                    <div key={idx} className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                        <input placeholder={t('meetings.decisionPlaceholder')} value={d.decision} onChange={(e) => setDecisions(decisions.map((x, i) => (i === idx ? { ...x, decision: e.target.value } : x)))} className="px-2.5 py-1.5 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                                        <select value={d.responsible_teacher_id ?? ''} onChange={(e) => setDecisions(decisions.map((x, i) => (i === idx ? { ...x, responsible_teacher_id: Number(e.target.value) } : x)))} className="px-2.5 py-1.5 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                                            {teachers.map((tc) => <option key={tc.id} value={tc.id}>{tc.user.name}</option>)}
                                        </select>
                                        <input type="date" value={d.due_date ?? ''} onChange={(e) => setDecisions(decisions.map((x, i) => (i === idx ? { ...x, due_date: e.target.value } : x)))} className="px-2.5 py-1.5 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                                    </div>
                                ))}
                                <div className="flex justify-between">
                                    <button type="button" onClick={() => setDecisions([...decisions, { decision: '', responsible_teacher_id: teachers[0]?.id ?? null, due_date: new Date().toISOString().slice(0, 10) }])} className="text-xs text-indigo-600 font-medium">
                                        {t('meetings.addDecision')}
                                    </button>
                                    <button type="button" onClick={() => saveMinutes(m)} className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-medium">
                                        {t('common.save')}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </AppShell>
    );
}
