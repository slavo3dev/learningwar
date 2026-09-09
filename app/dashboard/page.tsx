import Link from 'next/link';
import { ArrowRight, BookOpenCheck, MessageCircle, Swords } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib';
import { LearningCalendar } from '@/components/LearningCalendar/LearningCalendar';
import { ChallengeToday } from '@/components/ChallengeToday/ChallengeToday';

const activities = [
	{ title: 'Reflect on the Porch', description: 'Capture what you learned and what comes next.', href: '/dashboard/porch', icon: MessageCircle },
	{ title: 'Test your knowledge', description: 'Turn what you have learned into understanding.', href: '/dashboard/sessions', icon: BookOpenCheck },
	{ title: 'Practice a conversation', description: 'Prepare for an interview, sales call, or pitch.', href: '/dashboard/prep', icon: Swords },
];

export default async function DashboardPage() {
	const supabase = await createServerSupabaseClient();
	const { data: { user } } = await supabase.auth.getUser();

	return (
		<div className='academy-page'>
			<header className='academy-welcome'>
				<p className='academy-eyebrow'>Knowledge. Discipline. Mastery.</p>
				<h1>Today&apos;s mission</h1>
				<p>Make space for deliberate practice, reflection, and steady progress.</p>
			</header>

			<ChallengeToday />

			<section aria-labelledby='practice-heading' className='academy-section'>
				<div className='academy-section-heading'>
					<div><p className='academy-eyebrow'>Your practice</p><h2 id='practice-heading'>Choose your next step</h2></div>
				</div>
				<div className='academy-activity-grid'>
					{activities.map(({ title, description, href, icon: Icon }) => (
						<Link href={href} key={href} className='academy-activity-card'>
							<span className='academy-icon'><Icon size={21} aria-hidden='true' /></span>
							<h3>{title}</h3>
							<p>{description}</p>
							<span className='academy-card-link'>Open <ArrowRight size={16} aria-hidden='true' /></span>
						</Link>
					))}
				</div>
			</section>

			<section aria-labelledby='activity-heading' className='academy-section'>
				<div className='academy-section-heading'>
					<div><p className='academy-eyebrow'>Consistency over time</p><h2 id='activity-heading'>Your learning activity</h2></div>
					<Link href='/dashboard/calendar' className='academy-text-link'>View calendar <ArrowRight size={16} aria-hidden='true' /></Link>
				</div>
				{user && <LearningCalendar userId={user.id} />}
			</section>
		</div>
	);
}
