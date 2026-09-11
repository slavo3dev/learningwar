import Link from 'next/link';
import { challengeSummary, readChallenges, readChallengeTasks } from '@/lib/challengeRead';
import { ChallengeTaskEditor } from '@/components/ChallengeTaskEditor/ChallengeTaskEditor';

export async function ChallengeToday() {
	const allChallenges = await readChallenges();
	const challenges = allChallenges.filter((challenge) => ['active', 'scheduled', 'paused'].includes(challenge.status));
	if (challenges.length === 0) return <section className='academy-section academy-form-group'>
		<h2>Your challenges</h2><p>No active, scheduled, or paused challenges yet.</p>
		{allChallenges.length === 0
			? <Link className='academy-button' href='/dashboard/challenges/new'>Create Your First Challenge</Link>
			: <Link className='academy-button' href='/dashboard/challenges'>View Your Challenges</Link>}
	</section>;
	const details = await Promise.all(challenges.map(async (challenge) => {
		const tasks = await readChallengeTasks(challenge.id);
		const summary = challengeSummary(challenge, tasks);
		return { challenge, summary, todayTasks: tasks.filter((task) => task.assigned_date === summary.today) };
	}));
	const todayTasks = details.flatMap((item) => item.todayTasks);
	const planned = todayTasks.filter((task) => task.status !== 'planned_rest').reduce((total, task) => total + task.estimated_minutes, 0);
	const actual = todayTasks.reduce((total, task) => total + (task.actual_minutes ?? 0), 0);
	return <section className='academy-section'>
		<h2>Today&apos;s challenges</h2>
		<p>Today is calculated separately for each challenge&apos;s time zone.</p>
		<p>Planned: {planned} min · Recorded actual time: {actual} min · Completed: {todayTasks.filter((task) => task.status === 'completed').length} of {todayTasks.length} tasks</p>
		{details.map(({ challenge, summary, todayTasks: items }) => <div key={challenge.id} className='academy-form-group'>
			<Link className='academy-text-link' href={`/dashboard/challenges/${challenge.id}`}>{challenge.name} · {challenge.status}</Link>
			<p>{summary.today} · {challenge.timezone} · elapsed {summary.elapsed}/{challenge.duration_days} days · adherence {summary.metrics.adherence === null ? 'not available' : `${Math.round(summary.metrics.adherence * 100)}%`} of generated required tasks due</p>
			{items.length ? items.map((task) => <ChallengeTaskEditor key={`${task.id}:${task.updated_at}`} task={task} startDate={challenge.start_date} endDate={summary.endDate} actionable />) : <p>No generated tasks today.</p>}
		</div>)}
	</section>;
}
