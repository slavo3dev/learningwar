import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { calculateTaskMetrics, challengeEndDate, dateInTimeZone, elapsedChallengeDays } from '@/lib/challengeDomain';
import type { Database, Tables } from '@/types/challenge-database';

const category = z.enum(['mind', 'discipline', 'body', 'hybrid']);
const taskStatus = z.enum(['pending', 'completed', 'partial', 'skipped', 'rescheduled', 'planned_rest']);

export async function challengeReader() {
	const supabase = await createServerSupabaseClient<Database>();
	const { data: { user }, error } = await supabase.auth.getUser();
	if (error || !user) redirect('/auth/sign-in');
	return { supabase, userId: user.id };
}

export function challengeSummary(challenge: Tables<'challenges'>, tasks: Tables<'challenge_tasks'>[], now = new Date()) {
	const today = dateInTimeZone(now, challenge.timezone);
	const metrics = calculateTaskMetrics(tasks.map((task) => ({
		assignedDate: task.assigned_date,
		category: category.parse(task.category),
		required: task.required,
		status: taskStatus.parse(task.status),
		estimatedMinutes: task.estimated_minutes,
		actualMinutes: task.actual_minutes,
	})), today);
	return {
		today,
		endDate: challengeEndDate(challenge.start_date, challenge.duration_days),
		elapsed: elapsedChallengeDays(challenge.start_date, challenge.duration_days, today),
		metrics,
	};
}

export async function readChallenges() {
	const { supabase, userId } = await challengeReader();
	const all: Tables<'challenges'>[] = [];
	for (let offset = 0; ; offset += 1000) {
		const { data, error } = await supabase.from('challenges').select('*')
			.eq('user_id', userId).order('id').range(offset, offset + 999);
		if (error) {
			console.error('Challenge read failed', { code: error.code });
			throw new Error('Unable to load challenges.');
		}
		all.push(...data);
		if (data.length < 1000) return all;
	}
}

export async function readChallengeTasks(challengeId: string) {
	const { supabase, userId } = await challengeReader();
	const all: Tables<'challenge_tasks'>[] = [];
	for (let offset = 0; ; offset += 1000) {
		const { data, error } = await supabase.from('challenge_tasks').select('*')
			.eq('user_id', userId).eq('challenge_id', challengeId).order('id').range(offset, offset + 999);
		if (error) {
			console.error('Challenge task read failed', { code: error.code });
			throw new Error('Unable to load challenge tasks.');
		}
		all.push(...data);
		if (data.length < 1000) return all;
	}
}
