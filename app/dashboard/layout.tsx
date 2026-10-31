import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib';
import { Sidebar } from '@/components/Sidebar/Sidebar';
import './academy.css';

export default async function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const supabase = await createServerSupabaseClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		redirect('/auth/sign-in');
	}

	return (
		<div className='academy-shell'>
			<Sidebar userEmail={user.email ?? ''} />
			<main id='main-content' className='academy-main'>
				{children}
			</main>
		</div>
	);
}
