'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib';
import { getAvailableAcademyEnvironment } from '@/lib/academyEnvironments';

export async function saveAcademyEnvironment(value: unknown) {
	const environment = getAvailableAcademyEnvironment(value);
	if (!environment) return { error: 'Select an available Academy environment.' };

	const supabase = await createServerSupabaseClient();
	const { data: { user }, error: authError } = await supabase.auth.getUser();
	if (authError || !user) return { error: 'Please sign in to change your appearance.' };

	const { error } = await supabase.auth.updateUser({
		data: { academy_environment: environment.id },
	});
	if (error) {
		console.error('Unable to save Academy appearance:', error.message);
		return { error: 'Unable to save your appearance. Please try again.' };
	}

	revalidatePath('/dashboard', 'layout');
	return { success: true };
}
