'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { generateChallengeSchedule, setChallengeStatus } from '../actions';

const statusSchema = z.enum(['draft', 'scheduled', 'active', 'paused', 'completed', 'archived']);
const transitions: Record<z.infer<typeof statusSchema>, z.infer<typeof statusSchema>[]> = {
	draft: ['scheduled', 'active', 'archived'],
	scheduled: ['draft', 'active', 'paused', 'archived'],
	active: ['paused', 'completed', 'archived'],
	paused: ['scheduled', 'active', 'completed', 'archived'],
	completed: ['active', 'archived'],
	archived: ['draft', 'scheduled', 'active', 'paused', 'completed'],
};

export function ChallengeControls({ id, status, startDate, firstWindowEnd, endDate }: {
	id: string; status: string; startDate: string; firstWindowEnd: string; endDate: string;
}) {
	const router = useRouter();
	const available = transitions[statusSchema.parse(status)];
	const [nextStatus, setNextStatus] = useState(available[0]);
	const [from, setFrom] = useState(startDate);
	const [to, setTo] = useState(firstWindowEnd);
	const [message, setMessage] = useState('');
	const [pending, startTransition] = useTransition();
	const request = useRef<{ status: string; key: string } | null>(null);
	const running = useRef(false);

	function changeStatus() {
		if (running.current) return;
		if (!request.current || request.current.status !== nextStatus) request.current = { status: nextStatus, key: crypto.randomUUID() };
		const key = request.current.key;
		running.current = true;
		setMessage('');
		startTransition(async () => {
			try {
				const result = await setChallengeStatus({ challengeId: id, idempotencyKey: key, status: nextStatus });
				if (result.error) { setMessage(result.error); return; }
				router.refresh();
			} catch {
				setMessage('The status update could not be confirmed. Retry without changing it.');
			} finally { running.current = false; }
		});
	}

	function generate() {
		if (running.current) return;
		running.current = true;
		setMessage('');
		startTransition(async () => {
			try {
				const result = await generateChallengeSchedule({ challengeId: id, startDate: from, endDate: to });
				if (!('generated' in result) || typeof result.generated !== 'number') {
					setMessage(result.error ?? 'Unable to generate tasks.');
					return;
				}
				setMessage(`Schedule updated: ${result.generated} new tasks.`);
				router.refresh();
			} catch {
				setMessage('Scheduling could not be confirmed. Retrying the same dates is safe.');
			} finally { running.current = false; }
		});
	}

	return <div className='academy-form-group'>
		<h2>Manage challenge</h2>
		<label className='academy-field'>Change status<select value={nextStatus} onChange={(e) => setNextStatus(statusSchema.parse(e.target.value))}>{available.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
		<button className='academy-button' type='button' onClick={changeStatus} disabled={pending}>Update status</button>
		{status !== 'completed' && status !== 'archived' && <>
			<h3>Generate scheduled tasks</h3>
			<p>Generate up to 366 days at a time. Existing tasks and their history are preserved.</p>
			<label className='academy-field'>From<input type='date' min={startDate} max={endDate} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
			<label className='academy-field'>Through<input type='date' min={startDate} max={endDate} value={to} onChange={(e) => setTo(e.target.value)} /></label>
			<button className='academy-button-secondary' type='button' onClick={generate} disabled={pending}>Generate tasks</button>
		</>}
		{message && <p role='status'>{message}</p>}
	</div>;
}
