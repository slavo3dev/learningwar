import Link from 'next/link';
import { DocumentLink } from '@/components/DocumentLink/DocumentLink';
import { AcademyMark } from '@/components/AcademyMark/AcademyMark';

export function MarketingSiteFooter() {
	return (
		<footer className='bg-academy-deep text-white'>
			<div className='mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10'>
				<Link
					href='/'
					className='flex w-fit items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight'>
					<span className='rounded-lg bg-academy-surface p-0.5'><AcademyMark size={30} /></span>
					<span className='text-sm font-bold'>
						Learning<span className='text-academy-highlight'>War</span>
					</span>
				</Link>
				<p className='max-w-sm text-sm leading-6 text-white/55'>
					Knowledge. Discipline. Mastery. Build a learning practice
					you can return to.
				</p>
				<nav aria-label='Footer navigation' className='flex gap-5 text-sm'>
					<DocumentLink
						href='/auth/sign-in'
						className='text-white/70 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight'>
						Sign in
					</DocumentLink>
					<DocumentLink
						href='/auth/sign-up'
						className='text-white/70 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight'>
						Create account
					</DocumentLink>
					<a
						href='#top'
						className='text-white/70 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight'>
						Back to top
					</a>
				</nav>
			</div>
			<div className='border-t border-white/10 px-5 py-4 text-center text-xs text-white/40'>
				<p>© {new Date().getFullYear()} LearningWar</p>
				<p className='mt-1'>
					Powered by{' '}
					<a
						href='https://slavo.io'
						className='transition hover:text-academy-highlight focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-academy-highlight'>
						slavo.io
					</a>{' '}
					&amp;{' '}
					<a
						href='https://prototypenext.com'
						className='transition hover:text-academy-highlight focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-academy-highlight'>
						Prototype.NEXT
					</a>
				</p>
			</div>
		</footer>
	);
}
