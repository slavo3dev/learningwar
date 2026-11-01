'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
	BookOpenCheck,
	Bot,
	CalendarDays,
	Home,
	Target,
	LogOut,
	Menu,
	MessageCircle,
	MessagesSquare,
	Palette,
	Swords,
	UserRound,
	X,
} from 'lucide-react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { AcademyMark } from '@/components/AcademyMark/AcademyMark';
import { sanitizeAnalyticsPath, trackApplicationEvent } from '@/lib/marketingAnalytics';
import { AI_MENTOR_NAME } from '@/lib/aiMentor';

const groups = [
	{
		label: 'My journey',
		items: [
			{ label: 'Today', href: '/dashboard', icon: Home },
			{ label: 'Challenges', href: '/dashboard/challenges', icon: Target },
			{ label: 'Calendar', href: '/dashboard/calendar', icon: CalendarDays },
		],
	},
	{
		label: 'Practice',
		items: [
			{ label: `AI Mentor · ${AI_MENTOR_NAME}`, href: '/dashboard/ai-mentor', icon: Bot },
			{ label: 'Knowledge Check', href: '/dashboard/sessions', icon: BookOpenCheck },
			{ label: 'Prep Sessions', href: '/dashboard/prep', icon: Swords },
		],
	},
	{
		label: 'Community',
		items: [
			{ label: 'Daily Porch', href: '/dashboard/porch', icon: MessageCircle },
			{ label: 'Mentor Inbox', href: '/dashboard/inbox', icon: MessagesSquare },
		],
	},
	{
		label: 'Account',
		items: [
			{ label: 'Profile', href: '/dashboard/profile', icon: UserRound },
			{ label: 'Appearance', href: '/dashboard/settings', icon: Palette },
		],
	},
];

const mobileItems = [
	groups[0].items[0],
	groups[0].items[1],
	groups[0].items[2],
	groups[2].items[0],
];

function isActive(pathname: string, href: string) {
	return pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`));
}

export function Sidebar({ userEmail }: { userEmail: string }) {
	const pathname = usePathname();
	const router = useRouter();
	const drawerRef = useRef<HTMLDialogElement>(null);
	const lastPage = useRef<string | null>(null);
	const [signOutError, setSignOutError] = useState('');
	const [drawerOpen, setDrawerOpen] = useState(false);

	useEffect(() => {
		if (pathname === lastPage.current) return;
		lastPage.current = pathname;
		const pagePath = sanitizeAnalyticsPath(pathname);
		if (pagePath) trackApplicationEvent({ event: 'application_page_view', page_path: pagePath });
	}, [pathname]);

	async function handleSignOut() {
		setSignOutError('');
		const supabase = createBrowserSupabaseClient();
		const { error } = await supabase.auth.signOut();
		if (error) {
			setSignOutError('Could not sign out. Please try again.');
			return;
		}
		drawerRef.current?.close();
		router.push('/auth/sign-in');
		router.refresh();
	}

	function navigation(closeDrawer = false) {
		return (
			<nav aria-label='Academy navigation' className='academy-nav'>
				{groups.map((group) => (
					<div key={group.label}>
						<p className='academy-nav-label'>{group.label}</p>
						{group.items.map(({ label, href, icon: Icon }) => (
							<Link
								key={href}
								href={href}
								aria-current={isActive(pathname, href) ? 'page' : undefined}
								onClick={() => {
									trackApplicationEvent({ event: 'navigation_click', destination: href });
									if (closeDrawer) drawerRef.current?.close();
								}}
								className='academy-nav-link'>
								<Icon size={19} aria-hidden='true' />
								{label}
							</Link>
						))}
					</div>
				))}
			</nav>
		);
	}

	function account() {
		return (
			<div className='academy-account'>
				<p className='academy-account-email' title={userEmail}>{userEmail}</p>
				<button type='button' onClick={handleSignOut} className='academy-nav-link w-full'>
					<LogOut size={19} aria-hidden='true' /> Sign out
				</button>
				{signOutError && <p role='alert' className='academy-error'>{signOutError}</p>}
			</div>
		);
	}

	return (
		<>
			<aside className='academy-sidebar'>
				<Link href='/dashboard' className='academy-brand'>
					<AcademyMark />
					<span><strong>LearningWar</strong><small>Knowledge. Discipline. Mastery.</small></span>
				</Link>
				{navigation()}
				{account()}
			</aside>

			<nav aria-label='Mobile navigation' className='academy-mobile-nav'>
				{mobileItems.map(({ label, href, icon: Icon }) => (
					<Link key={href} href={href} aria-current={isActive(pathname, href) ? 'page' : undefined} onClick={() => trackApplicationEvent({ event: 'navigation_click', destination: href })}>
						<Icon size={20} aria-hidden='true' />
						<span>{label === 'Knowledge Check' ? 'Learn' : label === 'Daily Porch' ? 'Porch' : label}</span>
					</Link>
				))}
				<button type='button' onClick={() => { drawerRef.current?.showModal(); setDrawerOpen(true); }} aria-haspopup='dialog' aria-controls='academy-drawer' aria-expanded={drawerOpen}>
					<Menu size={20} aria-hidden='true' /><span>More</span>
				</button>
			</nav>

			<dialog
				id='academy-drawer'
				ref={drawerRef}
				aria-labelledby='academy-drawer-title'
				className='academy-drawer'
				onKeyDown={(event) => {
					if (event.key === 'Escape' && !event.defaultPrevented && event.target instanceof Element && event.target.closest('dialog') === event.currentTarget) {
						event.preventDefault();
						event.currentTarget.close();
					}
				}}
				onCancel={(event) => { event.preventDefault(); event.currentTarget.close(); }}
				onClose={() => setDrawerOpen(false)}>
				<div className='academy-drawer-header'>
					<div className='flex items-center gap-2'>
						<AcademyMark size={36} />
						<h2 id='academy-drawer-title'>Explore the academy</h2>
					</div>
					<button type='button' onClick={() => drawerRef.current?.close()} aria-label='Close navigation'>
						<X size={22} aria-hidden='true' />
					</button>
				</div>
				{navigation(true)}
				{account()}
			</dialog>
		</>
	);
}
