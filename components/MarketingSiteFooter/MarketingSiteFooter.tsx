import Image from 'next/image';
import Link from 'next/link';

export function MarketingSiteFooter() {
	return (
		<footer className='bg-[#111923] text-white'>
			<div className='mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10'>
				<Link
					href='/'
					className='flex w-fit items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#efbf73]'>
					<Image
						src='/icons/icon-192.png'
						alt=''
						width={34}
						height={34}
						className='rounded-lg'
					/>
					<span className='text-sm font-bold'>
						Learning<span className='text-[#efbf73]'>War</span>
					</span>
				</Link>
				<p className='max-w-sm text-sm leading-6 text-white/55'>
					Knowledge. Discipline. Mastery. Build a learning practice
					you can return to.
				</p>
				<nav aria-label='Footer navigation' className='flex gap-5 text-sm'>
					<Link
						href='/auth/sign-in'
						className='text-white/70 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#efbf73]'>
						Sign in
					</Link>
					<Link
						href='/auth/sign-up'
						className='text-white/70 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#efbf73]'>
						Create account
					</Link>
					<a
						href='#top'
						className='text-white/70 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#efbf73]'>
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
						className='transition hover:text-[#efbf73] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#efbf73]'>
						slavo.io
					</a>{' '}
					&amp;{' '}
					<a
						href='https://prototypenext.com'
						className='transition hover:text-[#efbf73] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#efbf73]'>
						Prototype.NEXT
					</a>
				</p>
			</div>
		</footer>
	);
}
