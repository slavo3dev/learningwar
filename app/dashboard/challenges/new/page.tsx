import { dateInTimeZone } from '@/lib/challengeDomain';
import { ChallengeForm } from './ChallengeForm';

export default function NewChallengePage() {
	return (
		<div className='academy-page'>
			<header className='academy-welcome'>
				<p className='academy-eyebrow'>Your next mission</p>
				<h1>Create a challenge</h1>
				<p>Define an objective, choose your routines, and review your plan.</p>
			</header>
			<ChallengeForm initialDate={dateInTimeZone(new Date(), 'UTC')} />
		</div>
	);
}
