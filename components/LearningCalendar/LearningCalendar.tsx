import { createServerSupabaseClient, calculatePorchStreak } from '@/lib';
import { HeatmapGrid } from '@/components/HeatmapGrid';

function getRangeStart(days: number) {
	const start = new Date();
	start.setDate(start.getDate() - days + 1);
	start.setHours(0, 0, 0, 0);
	return start;
}

export async function LearningCalendar({ userId }: { userId: string }) {
	const supabase = await createServerSupabaseClient();
	const start = getRangeStart(365);

	const { data: posts } = await supabase
		.from('porch_posts')
		.select('post_date')
		.eq('user_id', userId)
		.gte('post_date', start.toISOString().slice(0, 10));

	const countsByDay = new Map<string, number>();
	posts?.forEach((post) => {
		countsByDay.set(
			post.post_date,
			(countsByDay.get(post.post_date) ?? 0) + 1,
		);
	});

	const activityData = Array.from(countsByDay.entries()).map(
		([date, count]) => ({
			date,
			count,
		}),
	);

	const { current, longest } = calculatePorchStreak(
		new Set(countsByDay.keys()),
	);

	return (
		<div className='academy-calendar rounded-xl border p-4 shadow-sm'>
			<div className='mb-3 flex flex-wrap items-center justify-between gap-3 border-b pb-3'>
				<div>
					<p className='text-xs font-medium uppercase tracking-wide text-[var(--academy-muted)]'>
						Learning Calendar
					</p>
					<p className='mt-0.5 text-sm text-[var(--academy-muted)]'>
						Last 365 days of porch activity
					</p>
				</div>
				<div className='flex gap-6 text-right'>
					<div>
						<p className='text-lg font-bold text-[var(--academy-accent)]'>
							{current}
						</p>
						<p className='text-xs text-[var(--academy-muted)]'>day streak</p>
					</div>
					<div>
						<p className='text-lg font-bold text-[var(--academy-text)]'>
							{longest}
						</p>
						<p className='text-xs text-[var(--academy-muted)]'>longest</p>
					</div>
				</div>
			</div>
			<HeatmapGrid data={activityData} />
		</div>
	);
}
