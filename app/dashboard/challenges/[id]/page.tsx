import { notFound } from 'next/navigation';
import { z } from 'zod';
import Link from 'next/link';
import { addCalendarDays, elapsedChallengeDays } from '@/lib/challengeDomain';
import { challengeReader, challengeSummary, readChallengeTasks } from '@/lib/challengeRead';
import { ChallengeTaskEditor } from '@/components/ChallengeTaskEditor/ChallengeTaskEditor';
import { ChallengeControls } from './ChallengeControls';

export default async function ChallengePage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	if (!z.uuid().safeParse(id).success) notFound();
	const { supabase, userId } = await challengeReader();
	const challengeResult = await supabase.from('challenges').select('*').eq('id', id).eq('user_id', userId).maybeSingle();
	if (challengeResult.error) throw new Error('Unable to load challenge.');
	if (!challengeResult.data) notFound();
	const challenge = challengeResult.data;
	const [tasks, goals, milestones, routines, events] = await Promise.all([
		readChallengeTasks(id),
		supabase.from('challenge_goals').select('*').eq('challenge_id', id).eq('user_id', userId),
		supabase.from('challenge_milestones').select('*').eq('challenge_id', id).eq('user_id', userId).order('milestone_date'),
		supabase.from('challenge_routines').select('*').eq('challenge_id', id).eq('user_id', userId),
		supabase.from('challenge_task_events').select('id, task_id, status, assigned_date, actual_minutes, recorded_at, challenge_tasks!inner(challenge_id)')
			.eq('user_id', userId).eq('challenge_tasks.challenge_id', id).order('recorded_at', { ascending: false }).limit(30),
	]);
	if (goals.error || milestones.error || routines.error || events.error) throw new Error('Unable to load challenge details.');
	const summary = challengeSummary(challenge, tasks);
	const firstWindowEnd = challenge.duration_days <= 366 ? summary.endDate : addCalendarDays(challenge.start_date, 365);
	const actionable = ['scheduled', 'active', 'paused'].includes(challenge.status);
	const sortedTasks = [...tasks].sort((a, b) => a.assigned_date.localeCompare(b.assigned_date));
	const upcoming = sortedTasks.filter((task) => task.assigned_date >= summary.today).slice(0, 30);
	const tasksByDate = new Map<string, typeof upcoming>();
	for (const task of upcoming) {
		const dayTasks = tasksByDate.get(task.assigned_date) ?? [];
		dayTasks.push(task);
		tasksByDate.set(task.assigned_date, dayTasks);
	}
	return (
		<div className='academy-page'>
			<header className='academy-welcome'>
				<p className='academy-eyebrow'>{challenge.category} · {challenge.status}</p>
				<h1>{challenge.name}</h1>
				<p>{challenge.objective}</p>
				{challenge.description && <p>{challenge.description}</p>}
				<p>{challenge.start_date} to {summary.endDate} · {challenge.timezone}</p>
				<p>Elapsed: {summary.elapsed} of {challenge.duration_days} days · Adherence: {summary.metrics.adherence === null ? 'Not available' : `${Math.round(summary.metrics.adherence * 100)}%`} of generated required tasks due</p>
			</header>
			<section className='academy-section'><h2>Your daily tasks</h2>
				<p>Mark a task complete when you finish it. Showing up to 30 tasks from today onward, in {challenge.timezone}.</p>
				{upcoming.length ? Array.from(tasksByDate).map(([date, dayTasks]) => <section key={date} className='mt-6' aria-label={`Tasks for ${date}`}>
					<h3 className='font-semibold'>Day {elapsedChallengeDays(challenge.start_date, challenge.duration_days, date)} · {date}{date === summary.today ? ' · Today' : ''}</h3>
					{dayTasks.map((task) => <ChallengeTaskEditor key={`${task.id}:${task.updated_at}`} task={task} startDate={challenge.start_date} endDate={summary.endDate} actionable={actionable} />)}
				</section>) : <p>No upcoming tasks. Check your routines and task schedule below.</p>}
				<Link className='academy-text-link' href='/dashboard/calendar'>View another date in the calendar</Link>
			</section>
			<section className='academy-section'>
				<ChallengeControls key={challenge.status} id={id} status={challenge.status} startDate={challenge.start_date} firstWindowEnd={firstWindowEnd} endDate={summary.endDate} />
			</section>
			<section className='academy-section academy-form-group'><h2>Goals</h2>
				{goals.data.length ? <ul>{goals.data.map((goal) => <li key={goal.id}>{goal.name}: {goal.target_value} {goal.unit}</li>)}</ul> : <p>No goals added.</p>}
				<h2>Milestones</h2>
				{milestones.data.length ? <ul>{milestones.data.map((milestone) => <li key={milestone.id}>{milestone.name} · {milestone.milestone_date}</li>)}</ul> : <p>No milestones added.</p>}
				<h2>Routines</h2>
				{routines.data.length ? <ul>{routines.data.map((routine) => <li key={routine.id}>{routine.name} · {routine.frequency} · {routine.estimated_minutes} min · {routine.required ? 'required' : 'optional'} · {routine.start_date} to {routine.end_date}</li>)}</ul> : <p>No routines added.</p>}
			</section>
			<section className='academy-section academy-form-group'><h2>Recent task history</h2>
				{events.data.length ? <ul>{events.data.map((event) => <li key={event.id}>{event.assigned_date} · {event.status.replace('_', ' ')} · {event.actual_minutes === null ? 'No actual time recorded' : `${event.actual_minutes} min`} · {event.recorded_at}</li>)}</ul> : <p>No task updates yet.</p>}
			</section>
		</div>
	);
}
