import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib';
import { Sidebar } from '@/components/Sidebar/Sidebar';
import { AcademyEnvironment, AcademyEnvironmentSelector } from '@/components/AcademyEnvironment/AcademyEnvironment';
import { AIMentorProvider, AIMentorTrigger } from '@/components/AIMentor/AIMentor';
import { defaultAcademyEnvironment, getAvailableAcademyEnvironment } from '@/lib/academyEnvironments';
import './academy.css';
import './ai-mentor.css';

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

	const initial = getAvailableAcademyEnvironment(user.user_metadata?.academy_environment) ?? defaultAcademyEnvironment;
	return (
		<AcademyEnvironment initial={initial.id}>
			<AIMentorProvider>
				<Sidebar userEmail={user.email ?? ''} />
				<main id='main-content' className='academy-main'>
					<header className='academy-header'>
						<AIMentorTrigger />
						<AcademyEnvironmentSelector />
						<Link href='/dashboard/settings'>Appearance settings</Link>
					</header>
					{children}
				</main>
			</AIMentorProvider>
		</AcademyEnvironment>
	);
}
