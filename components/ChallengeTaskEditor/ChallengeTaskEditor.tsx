'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { recordChallengeTask } from '@/app/dashboard/challenges/actions';
import type { Tables } from '@/types/challenge-database';
import { trackApplicationEvent } from '@/lib/marketingAnalytics';

const statuses = ['pending', 'completed', 'partial', 'skipped', 'rescheduled', 'planned_rest'] as const;
const statusSchema = z.enum(statuses);

export function ChallengeTaskEditor({ task, startDate, endDate, actionable }: {
	task: Tables<'challenge_tasks'>;
	startDate: string;
	endDate: string;
	actionable: boolean;
}) {
	const router = useRouter();
	const [status, setStatus] = useState(() => statusSchema.parse(task.status));
	const [assignedDate, setAssignedDate] = useState(task.assigned_date);
	const [actualMinutes, setActualMinutes] = useState(task.actual_minutes === null ? '' : String(task.actual_minutes));
	const [error, setError] = useState('');
	const [pending, startTransition] = useTransition();
	const running = useRef(false);
	const request = useRef<{ payload: string; key: string } | null>(null);
	const reported = useRef<string | null>(null);
	const hasChanges = status !== task.status ||
		(status === 'rescheduled' && assignedDate !== task.assigned_date) ||
		actualMinutes !== (task.actual_minutes === null ? '' : String(task.actual_minutes));

	function save(quickComplete = false) {
		if (running.current) return;
		const selectedStatus = quickComplete ? 'completed' : status;
		const update = {
			taskId: task.id, status: selectedStatus,
			assignedDate: selectedStatus === 'rescheduled' ? assignedDate : task.assigned_date,
			actualMinutes: quickComplete ? task.actual_minutes : actualMinutes === '' ? null : Number(actualMinutes),
		};
		const signature = JSON.stringify(update);
		if (!request.current || request.current.payload !== signature) request.current = { payload: signature, key: crypto.randomUUID() };
		const key = request.current.key;
		running.current = true;
		setError('');
		startTransition(async () => {
			try {
				const result = await recordChallengeTask({ ...update, idempotencyKey: key });
				if (result.error) {
					setError(result.error);
					return;
				}
				if (selectedStatus === 'completed' && task.status !== 'completed' && reported.current !== key) {
					reported.current = key;
					trackApplicationEvent({ event: 'challenge_task_completed' });
				}
				router.refresh();
			} catch {
				setError('The update could not be confirmed. Retry without changing it.');
			} finally {
				running.current = false;
			}
		});
	}

	return (
		<article className='academy-form-group'>
			<h3>{task.name}</h3>
			<p>{task.assigned_date} · {task.category} · {task.required ? 'Required' : 'Optional'} · Planned {task.estimated_minutes} min</p>
			<p>Status: <strong>{task.status.replace('_', ' ')}</strong> · Actual: {task.actual_minutes === null ? 'Not recorded' : `${task.actual_minutes} min`}</p>
			{task.notes && <p>{task.notes}</p>}
			{actionable ? <>
				{task.status !== 'completed' && task.status !== 'planned_rest' && <>
					<button type='button' className='academy-button' disabled={pending || hasChanges} onClick={() => save(true)} aria-label={`Mark ${task.name} complete`}>{pending ? 'Saving…' : 'Mark complete'}</button>
					{hasChanges && <p>Save or undo your task changes before marking it complete.</p>}
				</>}
				<details className='mt-3'>
					<summary className='cursor-pointer font-semibold text-academy-accent'>More task options</summary>
					<label className='academy-field'>Update status<select value={status} onChange={(e) => setStatus(statusSchema.parse(e.target.value))}>{statuses.map((item) => <option value={item} key={item}>{item.replace('_', ' ')}</option>)}</select></label>
					{status === 'rescheduled' && <label className='academy-field'>Reschedule to<input type='date' min={startDate} max={endDate} value={assignedDate} onChange={(e) => setAssignedDate(e.target.value)} /></label>}
					<label className='academy-field'>Actual minutes <span>(optional)</span><input type='number' min='0' max='2147483647' value={actualMinutes} onChange={(e) => setActualMinutes(e.target.value)} /></label>
					<button type='button' className='academy-button-secondary' disabled={pending || !hasChanges} onClick={() => save()}>{pending ? 'Saving…' : 'Save task changes'}</button>
				</details>
				{error && <p role='alert' className='academy-form-error'>{error}</p>}
			</> : <p>Activate or schedule this challenge to update tasks.</p>}
		</article>
	);
}
