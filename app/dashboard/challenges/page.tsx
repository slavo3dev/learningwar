import Link from 'next/link';
import { challengeSummary, readChallenges, readChallengeTasks } from '@/lib/challengeRead';

export default async function ChallengesPage() {
	const challenges = await readChallenges();
	const summaries = await Promise.all(challenges.map(async (challenge) => ({
		challenge,
		summary: challengeSummary(challenge, await readChallengeTasks(challenge.id)),
	})));
	return (
		<div className='academy-page'>
			<header className='academy-welcome'>
				<p className='academy-eyebrow'>My journey</p>
				<h1>Challenges</h1>
				<p>Your objectives and routines, in one place.</p>
				<Link className='academy-button' href='/dashboard/challenges/new'>Create challenge</Link>
			</header>
			<section className='academy-section' aria-label='Your challenges'>
				{summaries.length === 0 ? <p>You have no challenges yet. Create your first challenge to begin.</p> :
					<div className='academy-activity-grid'>
						{summaries.map(({ challenge, summary }) => <Link className='academy-activity-card' href={`/dashboard/challenges/${challenge.id}`} key={challenge.id}>
							<p className='academy-eyebrow'>{challenge.status} · {challenge.category}</p>
							<h2>{challenge.name}</h2>
							<p>{challenge.start_date} to {summary.endDate} · {challenge.timezone}</p>
							<p>Elapsed: {summary.elapsed} of {challenge.duration_days} days</p>
							<p>Adherence: {summary.metrics.adherence === null ? 'Not available' : `${Math.round(summary.metrics.adherence * 100)}%`} of generated required tasks due</p>
							<span className='academy-card-link'>View challenge →</span>
						</Link>)}
					</div>}
			</section>
		</div>
	);
}
