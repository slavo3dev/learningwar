import Link from 'next/link';
import { z } from 'zod';
import { challengeReader, readChallenges } from '@/lib/challengeRead';
import { challengeEndDate, dateInTimeZone } from '@/lib/challengeDomain';
import { ChallengeTaskEditor } from '@/components/ChallengeTaskEditor/ChallengeTaskEditor';
import type { Tables } from '@/types/challenge-database';

export async function ChallengeCalendar({ requestedDate }: { requestedDate?: string }) {
	const selected = requestedDate ?? dateInTimeZone(new Date(), 'UTC');
	const valid = z.iso.date().safeParse(selected).success;
	const { supabase, userId } = await challengeReader();
	const challenges = await readChallenges();
	const tasks: Tables<'challenge_tasks'>[] = [];
	const milestones: Tables<'challenge_milestones'>[] = [];
	if (valid) {
		for (let offset = 0; ; offset += 1000) {
			const result = await supabase.from('challenge_tasks').select('*').eq('user_id', userId)
				.eq('assigned_date', selected).order('id').range(offset, offset + 999);
			if (result.error) throw new Error('Unable to load scheduled tasks.');
			tasks.push(...result.data);
			if (result.data.length < 1000) break;
		}
		for (let offset = 0; ; offset += 1000) {
			const result = await supabase.from('challenge_milestones').select('*').eq('user_id', userId)
				.eq('milestone_date', selected).order('id').range(offset, offset + 999);
			if (result.error) throw new Error('Unable to load milestones.');
			milestones.push(...result.data);
			if (result.data.length < 1000) break;
		}
	}
	const byId = new Map(challenges.map((challenge) => [challenge.id, challenge]));
	return <section className='academy-section'>
		<h2>Challenge schedule</h2>
		<p>Dates are shown in each challenge&apos;s fixed time zone.</p>
		<form method='get' className='academy-form-group'>
			<label className='academy-field'>Select a date<input type='date' name='date' defaultValue={valid ? selected : ''} required /></label>
			<button className='academy-button' type='submit'>View date</button>
		</form>
		{!valid ? <p role='alert'>Select a valid calendar date.</p> : <>
			<h3>Milestones on {selected}</h3>
			{milestones.length ? <ul>{milestones.map((milestone) => <li key={milestone.id}>{milestone.name} · {byId.get(milestone.challenge_id)?.name}</li>)}</ul> : <p>No milestones on this date.</p>}
			<h3>Tasks on {selected}</h3>
			{tasks.length ? tasks.map((task) => {
				const challenge = byId.get(task.challenge_id);
				if (!challenge) return null;
				return <div key={`${task.id}:${task.updated_at}`}>
					<Link className='academy-text-link' href={`/dashboard/challenges/${challenge.id}`}>{challenge.name} · {challenge.timezone}</Link>
					<ChallengeTaskEditor task={task} startDate={challenge.start_date} endDate={challengeEndDate(challenge.start_date, challenge.duration_days)} actionable={['scheduled', 'active', 'paused'].includes(challenge.status)} />
				</div>;
			}) : <p>No generated tasks on this date.</p>}
		</>}
	</section>;
}
