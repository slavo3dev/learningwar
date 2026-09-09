import { createServerSupabaseClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { LearningCalendar } from '@/components/LearningCalendar/LearningCalendar';
import { ChallengeCalendar } from '@/components/ChallengeCalendar/ChallengeCalendar';

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
	const supabase = await createServerSupabaseClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		redirect('/auth/sign-in');
	}

	return (
		<div className='p-6'>
			<h1 className='mb-6 text-xl font-semibold text-academy-text'>
				Learning Calendar
			</h1>
			<LearningCalendar userId={user.id} />
			<ChallengeCalendar requestedDate={(await searchParams).date} />
		</div>
	);
}
