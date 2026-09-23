'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { addCalendarDays, challengeEndDate } from '@/lib/challengeDomain';
import { challengeCreationSchema } from '@/lib/challengeValidation';
import { trackApplicationEvent } from '@/lib/marketingAnalytics';
import { createChallenge, generateChallengeSchedule } from '../actions';

type Payload = z.infer<typeof challengeCreationSchema>['payload'];
const categories = ['mind', 'discipline', 'body', 'hybrid'] as const;
const categorySchema = z.enum(categories);
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const field = 'academy-field';

export function ChallengeForm({ initialDate }: { initialDate: string }) {
	const router = useRouter();
	const [step, setStep] = useState(0);
	const [error, setError] = useState('');
	const [createdId, setCreatedId] = useState('');
	const [pending, startTransition] = useTransition();
	const running = useRef(false);
	const request = useRef<{ payload: string; key: string } | null>(null);
	const [payload, setPayload] = useState<Payload>({
		name: '', description: '', objective: '', category: 'mind',
		start_date: initialDate, duration_days: 90, timezone: 'UTC',
		goals: [], milestones: [], routines: [],
	});

	let endDate = '';
	try {
		endDate = challengeEndDate(payload.start_date, payload.duration_days);
	} catch (issue) {
		if (!(issue instanceof RangeError)) throw issue;
	}
	const weeklyMinutes = payload.routines.reduce((total, routine) =>
		total + routine.estimated_minutes * (routine.frequency === 'daily' ? 7 : routine.weekdays.length), 0);

	function review() {
		const result = challengeCreationSchema.safeParse({ idempotencyKey: crypto.randomUUID(), payload });
		if (!result.success) {
			const issue = result.error.issues[0];
			const path = issue.path.slice(1);
			const label = path[0] === 'goals' && typeof path[1] === 'number'
				? `Goal ${path[1] + 1}${path[2] ? ` · ${String(path[2]).replace('_', ' ')}` : ''}`
				: path.join(' → ') || 'Challenge';
			setError(`${label}: ${issue.message}`);
			return;
		}
		setError('');
		setStep(4);
	}

	function save() {
		if (running.current) return;
		const signature = JSON.stringify(payload);
		if (!request.current || request.current.payload !== signature) {
			request.current = { payload: signature, key: crypto.randomUUID() };
		}
		const key = request.current.key;
		running.current = true;
		setError('');
		startTransition(async () => {
			try {
				const result = await createChallenge({ idempotencyKey: key, payload });
				if (!('challengeId' in result) || !result.challengeId) {
					setError(result.error ?? 'Could not create the challenge.');
					return;
				}
				if (createdId !== result.challengeId) trackApplicationEvent({ event: 'challenge_created' });
				setCreatedId(result.challengeId);
				const generationEnd = payload.duration_days <= 366
					? endDate : addCalendarDays(payload.start_date, 365);
				const schedule = await generateChallengeSchedule({
					challengeId: result.challengeId,
					startDate: payload.start_date,
					endDate: generationEnd,
				});
				if (schedule.error) {
					setError('The challenge was saved, but scheduling failed. Retry or open the challenge to try again.');
					return;
				}
				router.push(`/dashboard/challenges/${result.challengeId}`);
				router.refresh();
			} catch {
				setError('The request could not be completed. Retry without changing your challenge.');
			} finally {
				running.current = false;
			}
		});
	}

	function updateRoutine(index: number, patch: Partial<Payload['routines'][number]>) {
		setPayload((current) => ({ ...current, routines: current.routines.map((item, i) => i === index ? { ...item, ...patch } : item) }));
	}

	return (
		<div className='academy-section academy-form'>
			<p className='academy-eyebrow'>Step {step + 1} of 5</p>
			{step === 0 && <section>
				<h2>Define your mission</h2>
				<label className={field}>Challenge name<input maxLength={200} value={payload.name} onChange={(e) => setPayload({ ...payload, name: e.target.value })} /></label>
				<label className={field}>Description <span>(optional)</span><textarea maxLength={5000} value={payload.description} onChange={(e) => setPayload({ ...payload, description: e.target.value })} /></label>
				<label className={field}>Primary objective<textarea maxLength={1000} value={payload.objective} onChange={(e) => setPayload({ ...payload, objective: e.target.value })} /></label>
				<label className={field}>Category<select value={payload.category} onChange={(e) => setPayload({ ...payload, category: categorySchema.parse(e.target.value) })}>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
			</section>}
			{step === 1 && <section>
				<h2>Choose your duration</h2>
				<label className={field}>Start date<input type='date' value={payload.start_date} onChange={(e) => setPayload({ ...payload, start_date: e.target.value })} /></label>
				<label className={field}>Duration<select value={[3, 6, 9, 30, 90, 300].includes(payload.duration_days) ? String(payload.duration_days) : 'custom'} onChange={(e) => setPayload({ ...payload, duration_days: e.target.value === 'custom' ? 1 : Number(e.target.value) })}>{[3, 6, 9, 30, 90, 300].map((days) => <option key={days} value={days}>{days} days</option>)}<option value='custom'>Custom</option></select></label>
				<label className={field}>Duration in days<input type='number' min='1' max='3652059' value={payload.duration_days} onChange={(e) => setPayload({ ...payload, duration_days: Number(e.target.value) })} /></label>
				<label className={field}>Challenge time zone<input value={payload.timezone} onChange={(e) => setPayload({ ...payload, timezone: e.target.value })} placeholder='America/New_York' /><span>Use an IANA time zone, such as America/New_York, or UTC. This cannot be changed later.</span></label>
				<p>End date: <strong>{endDate || 'Enter a valid start date and duration'}</strong></p>
			</section>}
			{step === 2 && <section>
				<h2>Goals and milestones</h2>
				<p className='academy-form-hint'>Add measurable goals and milestone dates, or continue without them.</p>
				{payload.goals.map((goal, index) => <fieldset className='academy-form-group' key={index}><legend>Goal {index + 1}</legend>
					<label className={field}>Name<input value={goal.name} onChange={(e) => setPayload({ ...payload, goals: payload.goals.map((g, i) => i === index ? { ...g, name: e.target.value } : g) })} /></label>
					<label className={field}>Target<input type='number' step='any' value={goal.target_value} onChange={(e) => setPayload({ ...payload, goals: payload.goals.map((g, i) => i === index ? { ...g, target_value: Number(e.target.value) } : g) })} /></label>
					<label className={field}>Unit <span>(what you are measuring, such as books or hours)</span><input value={goal.unit} onChange={(e) => setPayload({ ...payload, goals: payload.goals.map((g, i) => i === index ? { ...g, unit: e.target.value } : g) })} /></label>
					<button type='button' className='academy-button-secondary' onClick={() => setPayload({ ...payload, goals: payload.goals.filter((_, i) => i !== index) })}>Remove goal {index + 1}</button>
				</fieldset>)}
				<button type='button' className='academy-button-secondary' onClick={() => setPayload({ ...payload, goals: [...payload.goals, { name: '', target_value: 1, unit: '' }] })}>Add goal</button>
				{payload.milestones.map((milestone, index) => <fieldset className='academy-form-group' key={index}><legend>Milestone {index + 1}</legend>
					<label className={field}>Name<input value={milestone.name} onChange={(e) => setPayload({ ...payload, milestones: payload.milestones.map((m, i) => i === index ? { ...m, name: e.target.value } : m) })} /></label>
					<label className={field}>Target date<input type='date' min={payload.start_date} max={endDate || undefined} value={milestone.milestone_date} onChange={(e) => setPayload({ ...payload, milestones: payload.milestones.map((m, i) => i === index ? { ...m, milestone_date: e.target.value } : m) })} /></label>
					<label className={field}>Notes <span>(optional)</span><textarea value={milestone.notes} onChange={(e) => setPayload({ ...payload, milestones: payload.milestones.map((m, i) => i === index ? { ...m, notes: e.target.value } : m) })} /></label>
					<button type='button' className='academy-button-secondary' onClick={() => setPayload({ ...payload, milestones: payload.milestones.filter((_, i) => i !== index) })}>Remove milestone {index + 1}</button>
				</fieldset>)}
				<button type='button' className='academy-button-secondary' onClick={() => setPayload({ ...payload, milestones: [...payload.milestones, { name: '', milestone_date: payload.start_date, notes: '' }] })}>Add milestone</button>
			</section>}
			{step === 3 && <section>
				<h2>Plan your routines</h2>
				<p className='academy-form-hint'>Choose daily or weekly activities. You can add several routines.</p>
				{payload.routines.map((routine, index) => <fieldset className='academy-form-group' key={index}><legend>Routine {index + 1}</legend>
					<label className={field}>Name<input value={routine.name} onChange={(e) => updateRoutine(index, { name: e.target.value })} /></label>
					<label className={field}>Category<select value={routine.category} onChange={(e) => updateRoutine(index, { category: categorySchema.parse(e.target.value) })}>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
					<label className={field}>Estimated minutes<input type='number' min='0' value={routine.estimated_minutes} onChange={(e) => updateRoutine(index, { estimated_minutes: Number(e.target.value) })} /></label>
					<label className={field}>Frequency<select value={routine.frequency} onChange={(e) => updateRoutine(index, { frequency: z.enum(['daily', 'weekly']).parse(e.target.value), weekdays: [] })}><option value='daily'>Daily</option><option value='weekly'>Weekly</option></select></label>
					{routine.frequency === 'weekly' && <fieldset className='academy-weekdays'><legend>Weekdays</legend>{weekdays.map((day, dayIndex) => <label key={day}><input type='checkbox' checked={routine.weekdays.includes(dayIndex)} onChange={(e) => updateRoutine(index, { weekdays: e.target.checked ? [...routine.weekdays, dayIndex].sort() : routine.weekdays.filter((d) => d !== dayIndex) })} /> {day}</label>)}</fieldset>}
					<label className={field}>Routine start<input type='date' min={payload.start_date} max={endDate || undefined} value={routine.start_date} onChange={(e) => updateRoutine(index, { start_date: e.target.value })} /></label>
					<label className={field}>Routine end<input type='date' min={payload.start_date} max={endDate || undefined} value={routine.end_date} onChange={(e) => updateRoutine(index, { end_date: e.target.value })} /></label>
					<label><input type='checkbox' checked={routine.required} onChange={(e) => updateRoutine(index, { required: e.target.checked })} /> Required for adherence</label>
					<label className={field}>Notes <span>(optional)</span><textarea value={routine.notes} onChange={(e) => updateRoutine(index, { notes: e.target.value })} /></label>
					<button type='button' className='academy-button-secondary' onClick={() => setPayload({ ...payload, routines: payload.routines.filter((_, i) => i !== index) })}>Remove routine {index + 1}</button>
				</fieldset>)}
				<button type='button' className='academy-button-secondary' disabled={!endDate} onClick={() => setPayload({ ...payload, routines: [...payload.routines, { name: '', category: payload.category, estimated_minutes: 30, required: true, start_date: payload.start_date, end_date: endDate, frequency: 'daily', weekdays: [], notes: '' }] })}>Add routine</button>
			</section>}
			{step === 4 && <section>
				<h2>Review your challenge</h2>
				<p><strong>{payload.name}</strong> · {payload.category}</p>
				<p>{payload.objective}</p>
				<p>{payload.description}</p>
				<p>{payload.start_date} to {endDate} · {payload.duration_days} days · {payload.timezone}</p>
				<p>Estimated weekly commitment: {weeklyMinutes} minutes; daily average: {Math.round(weeklyMinutes / 7)} minutes. Actual time is recorded separately.</p>
				<h3>Goals</h3>{payload.goals.length ? <ul>{payload.goals.map((goal, index) => <li key={index}>{goal.name}: {goal.target_value} {goal.unit}</li>)}</ul> : <p>No goals added.</p>}
				<h3>Milestones</h3>{payload.milestones.length ? <ul>{payload.milestones.map((milestone, index) => <li key={index}>{milestone.name} · {milestone.milestone_date}</li>)}</ul> : <p>No milestones added.</p>}
				<h3>Routines</h3>{payload.routines.length ? <ul>{payload.routines.map((routine, index) => <li key={index}>{routine.name} · {routine.estimated_minutes} min · {routine.frequency === 'daily' ? 'daily' : routine.weekdays.map((day) => weekdays[day]).join(', ')} · {routine.required ? 'required' : 'optional'}</li>)}</ul> : <p>No routines added.</p>}
				<p>Challenges start as drafts. For challenges over 366 days, the first 366 days will be scheduled; additional days must be generated separately.</p>
			</section>}
			{error && <p role='alert' className='academy-form-error'>{error}</p>}
			{createdId && error && <p><a className='academy-text-link' href={`/dashboard/challenges/${createdId}`}>Open saved challenge</a></p>}
			<div className='academy-form-actions'>
				{step > 0 && <button type='button' className='academy-button-secondary' disabled={pending || Boolean(createdId)} onClick={() => { setError(''); setStep(step - 1); }}>Back</button>}
				{step < 3 && <button type='button' className='academy-button' onClick={() => { setError(''); setStep(step + 1); }}>Continue</button>}
				{step === 3 && <button type='button' className='academy-button' onClick={review}>Review</button>}
				{step === 4 && <button type='button' className='academy-button' disabled={pending} onClick={save}>{pending ? 'Saving…' : createdId ? 'Retry scheduling' : 'Create challenge'}</button>}
			</div>
		</div>
	);
}
