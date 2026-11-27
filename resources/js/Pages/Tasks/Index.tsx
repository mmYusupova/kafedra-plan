import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { Check, Download, Plus, RotateCcw, Send } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { SharedProps } from '@/types';

interface TaskItem {
    id: number;
    title: string;
    description: string | null;
    due_date: string;
    priority: string;
    status: string;
    submission_note: string | null;
    review_comment: string | null;
    assignees: Array<{ id: number; user: { name: string } }>;
    attachments: Array<{ id: number; file_name: string; kind: string }>;
}

export default function TasksIndex({
    tasks,
    teachers,
    filters,
}: {
    tasks: TaskItem[];
    teachers: Array<{ id: number; user: { name: string } }>;
    filters: { status?: string; search?: string };
}) {
    const { t } = useTranslation();
    const { auth } = usePage().props as unknown as SharedProps;
    const canAssign = ['admin', 'department_head'].includes(auth.user?.role ?? '');
    const [showCreate, setShowCreate] = useState(false);
    const [submitTaskId, setSubmitTaskId] = useState<number | null>(null);
    const [reviewComment, setReviewComment] = useState<Record<number, string>>({});

    const createForm = useForm<{
        title: string;
        description: string;
        due_date: string;
        priority: string;
        assignee_ids: number[];
        attachments: File[];
    }>({
        title: '',
        description: '',
        due_date: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 16),
        priority: 'medium',
        assignee_ids: [],
        attachments: [],
    });

    const submitForm = useForm<{ submission_note: string; evidence: File[] }>({
        submission_note: '',
        evidence: [],
    });

    const toggleAssignee = (id: number) => {
        const cur = createForm.data.assignee_ids;
        createForm.setData('assignee_ids', cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/tasks', {
            forceFormData: true,
            onSuccess: () => {
                createForm.reset();
                setShowCreate(false);
            },
        });
    };

    const handleSubmitEvidence = (e: React.FormEvent, taskId: number) => {
        e.preventDefault();
        submitForm.post(`/tasks/${taskId}/submit`, {
            forceFormData: true,
            onSuccess: () => {
                submitForm.reset();
                setSubmitTaskId(null);
            },
        });
    };

    const handleReview = (taskId: number, action: 'approve' | 'return') => {
        router.post(`/tasks/${taskId}/review`, {
            action,
            review_comment: reviewComment[taskId] ?? '',
        });
    };

    return (
        <AppShell title={t('nav.tasks')}>
            <Head title={t('nav.tasks')} />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                    {[
                        ['', t('common.all')],
                        ['in_progress', t('status.in_progress')],
                        ['in_review', t('status.in_review')],
                        ['completed', t('status.completed')],
                        ['returned', t('status.returned')],
                        ['overdue', t('status.overdue')],
                    ].map(([st, lbl]) => (
                        <button
                            key={st}
                            onClick={() => router.get('/tasks', { status: st }, { preserveState: true })}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                                (filters.status ?? '') === st
                                    ? st === 'overdue'
                                        ? 'bg-rose-600 text-white border-rose-600'
                                        : 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                            }`}
                        >
                            {lbl}
                        </button>
                    ))}
                </div>

                {canAssign && (
                    <button onClick={() => setShowCreate(!showCreate)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1.5">
                        <Plus className="w-4 h-4" /> {t('tasks.assignTask')}
                    </button>
                )}
            </div>

            {showCreate && canAssign && (
                <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input required placeholder={t('tasks.title')} value={createForm.data.title} onChange={(e) => createForm.setData('title', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <input type="datetime-local" required value={createForm.data.due_date} onChange={(e) => createForm.setData('due_date', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        <select value={createForm.data.priority} onChange={(e) => createForm.setData('priority', e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                            <option value="low">{t('tasks.priorities.low')}</option>
                            <option value="medium">{t('tasks.priorities.medium')}</option>
                            <option value="high">{t('tasks.priorities.high')}</option>
                            <option value="urgent">{t('tasks.priorities.urgent')}</option>
                        </select>
                    </div>
                    <textarea placeholder={t('tasks.description')} value={createForm.data.description} onChange={(e) => createForm.setData('description', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" rows={2} />
                    <div>
                        <div className="text-xs font-medium mb-1.5">{t('tasks.assigneesLabel')}</div>
                        <div className="flex flex-wrap gap-2">
                            {teachers.map((tc) => (
                                <label key={tc.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border dark:border-slate-700 text-xs cursor-pointer">
                                    <input type="checkbox" checked={createForm.data.assignee_ids.includes(tc.id)} onChange={() => toggleAssignee(tc.id)} />
                                    {tc.user.name}
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <input type="file" multiple onChange={(e) => createForm.setData('attachments', Array.from(e.target.files ?? []))} className="text-xs" />
                        <button type="submit" disabled={createForm.processing} className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
                            {t('tasks.send')}
                        </button>
                    </div>
                </form>
            )}

            <div className="space-y-3">
                {tasks.map((task) => (
                    <div key={task.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold">{task.title}</h3>
                                    <StatusBadge status={task.status} />
                                </div>
                                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{task.description}</p>
                            </div>
                            <div className="text-xs text-slate-500 text-right">
                                <div>{t('tasks.deadline')}: {task.due_date.slice(0, 16).replace('T', ' ')}</div>
                                <div>{t('tasks.priority')}: <strong className="uppercase">{t(`tasks.priorities.${task.priority}`, task.priority)}</strong></div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-slate-500">{t('tasks.assignees')}:</span>
                            {task.assignees.map((a) => (
                                <span key={a.id} className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                                    {a.user.name}
                                </span>
                            ))}
                        </div>

                        {task.attachments.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {task.attachments.map((att) => (
                                    <a key={att.id} href={`/task-attachments/${att.id}/download`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs">
                                        <Download className="w-3.5 h-3.5" /> {att.file_name} ({att.kind})
                                    </a>
                                ))}
                            </div>
                        )}

                        {task.submission_note && (
                            <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 text-xs">
                                <strong>{t('tasks.assigneeNote')}</strong> {task.submission_note}
                            </div>
                        )}
                        {task.review_comment && (
                            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
                                <strong>{t('tasks.headNote')}</strong> {task.review_comment}
                            </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {task.status !== 'completed' && (
                                <button
                                    onClick={() => setSubmitTaskId(submitTaskId === task.id ? null : task.id)}
                                    className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-medium flex items-center gap-1"
                                >
                                    <Send className="w-3.5 h-3.5" /> {t('tasks.submitResult')}
                                </button>
                            )}

                            {canAssign && task.status === 'in_review' && (
                                <div className="flex flex-wrap items-center gap-2 ml-auto">
                                    <input
                                        placeholder={t('tasks.headCommentPlaceholder')}
                                        value={reviewComment[task.id] ?? ''}
                                        onChange={(e) => setReviewComment({ ...reviewComment, [task.id]: e.target.value })}
                                        className="px-2.5 py-1 rounded-lg border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                                    />
                                    <button onClick={() => handleReview(task.id, 'approve')} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs flex items-center gap-1">
                                        <Check className="w-3.5 h-3.5" /> {t('tasks.approve')}
                                    </button>
                                    <button onClick={() => handleReview(task.id, 'return')} className="px-3 py-1.5 rounded-xl bg-orange-600 text-white text-xs flex items-center gap-1">
                                        <RotateCcw className="w-3.5 h-3.5" /> {t('tasks.returnTask')}
                                    </button>
                                </div>
                            )}
                        </div>

                        {submitTaskId === task.id && (
                            <form onSubmit={(e) => handleSubmitEvidence(e, task.id)} className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                                <textarea required placeholder={t('tasks.submissionPlaceholder')} value={submitForm.data.submission_note} onChange={(e) => submitForm.setData('submission_note', e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" rows={2} />
                                <div className="flex items-center justify-between gap-2">
                                    <input type="file" multiple onChange={(e) => submitForm.setData('evidence', Array.from(e.target.files ?? []))} className="text-xs" />
                                    <button type="submit" disabled={submitForm.processing} className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-medium">
                                        {t('tasks.sendForReview')}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                ))}
            </div>
        </AppShell>
    );
}
