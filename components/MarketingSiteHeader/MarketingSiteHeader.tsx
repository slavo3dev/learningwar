import Link from 'next/link';
import { DocumentLink } from '@/components/DocumentLink/DocumentLink';
import { MarketingCTA } from '@/components/MarketingCTA/MarketingCTA';
import { AcademyMark } from '@/components/AcademyMark/AcademyMark';

const navigation = [
	{ label: 'Method', href: '#how-it-works' },
	{ label: 'Features', href: '#features' },
	{ label: 'Progress', href: '#progress' },
	{ label: 'FAQ', href: '#faq' },
];

export function MarketingSiteHeader() {
	return (
		<header className='relative z-20 border-b border-white/10 bg-academy-deep text-white'>
			<div className='mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:gap-5 sm:px-8 lg:px-10'>
				<Link
					href='/'
					className='flex shrink-0 items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight'>
					<span className='rounded-lg bg-academy-surface p-0.5'><AcademyMark size={34} /></span>
					<span className='text-sm font-bold tracking-tight sm:text-lg'>
						Learning<span className='text-academy-highlight'>War</span>
					</span>
				</Link>

				<nav
					aria-label='Main navigation'
					className='hidden items-center gap-7 md:flex'>
					{navigation.map((item) => (
						<a
							key={item.href}
							href={item.href}
							className='text-sm text-white/70 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight'>
							{item.label}
						</a>
					))}
				</nav>

				<div className='flex shrink-0 items-center gap-4'>
					<DocumentLink
						href='/auth/sign-in'
						className='hidden text-sm font-medium text-white/75 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight sm:inline'>
						Sign in
					</DocumentLink>
					<MarketingCTA
						placement='header'
						className='px-3 py-2 text-[11px] sm:px-5 sm:py-2.5 sm:text-sm'>
						Get started
					</MarketingCTA>
				</div>
			</div>
			<nav
				aria-label='Mobile navigation'
				className='flex gap-4 overflow-x-auto border-t border-white/10 px-5 py-3 text-xs text-white/70 md:hidden'>
				{navigation.map((item) => (
					<a
						key={item.href}
						href={item.href}
						className='shrink-0 rounded-sm transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight'>
						{item.label}
					</a>
				))}
				<DocumentLink
					href='/auth/sign-in'
					className='shrink-0 rounded-sm transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight sm:hidden'>
					Sign in
				</DocumentLink>
			</nav>
		</header>
	);
}
