import Image from 'next/image';
import {
	ArrowDown,
	BookOpen,
	CalendarDays,
	Check,
	ChevronDown,
	Flame,
	Lightbulb,
	MessageCircle,
	RefreshCw,
	Target,
	TrendingUp,
	Users,
} from 'lucide-react';
import { MarketingCTA } from '@/components/MarketingCTA/MarketingCTA';
import { MarketingFeatureCard } from '@/components/MarketingFeatureCard/MarketingFeatureCard';
import { MarketingSiteFooter } from '@/components/MarketingSiteFooter/MarketingSiteFooter';
import { MarketingSiteHeader } from '@/components/MarketingSiteHeader/MarketingSiteHeader';

const practiceFeatures = [
	{
		icon: BookOpen,
		title: 'AI Knowledge Checks',
		description:
			'Choose what you are learning and test your understanding with generated questions, answer feedback, and saved results.',
	},
	{
		icon: Target,
		title: 'Interview, sales, and pitch practice',
		description:
			'Rehearse realistic open-ended questions across three focused Prep tracks, then review feedback on your answers.',
	},
	{
		icon: MessageCircle,
		title: 'Daily Porch',
		description:
			'Record what you learned, what challenged you, and what you plan to do next. Share a reflection publicly or keep it private.',
	},
	{
		icon: Flame,
		title: 'Streaks and Spartan ranks',
		description:
			'Build a visible learning habit. Daily Porch activity contributes to your streak and rank progression.',
	},
	{
		icon: CalendarDays,
		title: 'Activity history',
		description:
			'Use your learning calendar, activity heatmap, and profile to reflect on consistency over time.',
	},
	{
		icon: Users,
		title: 'Mentor relationships',
		description:
			'When assigned a mentor, continue the conversation through a shared message wall and threaded replies.',
	},
];

const learningCycle = [
	{
		icon: BookOpen,
		number: '01',
		title: 'Learn',
		description: 'Choose a subject and build understanding.',
	},
	{
		icon: Target,
		number: '02',
		title: 'Practice',
		description: 'Work with the ideas, not just the material.',
	},
	{
		icon: Check,
		number: '03',
		title: 'Test',
		description: 'Check what you can recall and explain.',
	},
	{
		icon: MessageCircle,
		number: '04',
		title: 'Reflect',
		description: 'Notice what clicked and what needs work.',
	},
	{
		icon: RefreshCw,
		number: '05',
		title: 'Review',
		description: 'Return to your answers and activity.',
	},
	{
		icon: TrendingUp,
		number: '06',
		title: 'Improve',
		description: 'Use each session to make the next one count.',
	},
];

const faqs = [
	{
		question: 'What can I use in LearningWar today?',
		answer:
			'You can write Daily Porch reflections, take AI-powered Knowledge Checks, practice interview, sales, and pitch questions, track activity, progress through ranks, and use mentor messaging when you have an assigned mentor.',
	},
	{
		question: 'Does LearningWar have structured courses or curricula?',
		answer:
			'Not yet. Knowledge Checks let you choose a topic, and Prep Runner currently offers interview, sales, and pitch tracks. Structured learning curricula are planned and are not presented as available today.',
	},
	{
		question: 'Is a personalized learning mission available now?',
		answer:
			'Personalized onboarding, learning missions, and daily activity recommendations are planned. The mission preview on this page is an illustration of that future direction, not a feature you can use today.',
	},
	{
		question: 'How does rank progression work?',
		answer:
			'LearningWar has ten Spartan-inspired ranks tied to your Daily Porch streak. Your profile also brings together activity and learning history.',
	},
	{
		question: 'Is the AI Mentor available?',
		answer:
			'The expanded AI Mentor is planned. Today, AI is used for Knowledge Check question generation and grading, and Prep Runner answer feedback.',
	},
	{
		question: 'Can I use LearningWar on my phone?',
		answer:
			'The current web app is installable as a progressive web app. A unified web and mobile experience is part of the future product direction.',
	},
];

const structuredData = {
	'@context': 'https://schema.org',
	'@type': 'SoftwareApplication',
	name: 'LearningWar',
	applicationCategory: 'EducationalApplication',
	operatingSystem: 'Web',
	description:
		'An AI-powered personal learning and mastery platform built around knowledge, discipline, deliberate practice, consistency, and continuous improvement.',
	url: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
};

export function MarketingHome() {
	return (
		<div id='top' className='min-h-screen bg-academy-background text-academy-text'>
			<MarketingSiteHeader />
			<main>
				<section className='relative isolate overflow-hidden bg-academy-deep text-white'>
					<div className='absolute inset-y-0 right-0 w-full lg:w-[58%]'>
						<Image
							src='/images/auth-signin-warrior.webp'
							alt='A warrior looking toward a sunlit city'
							fill
							priority
							sizes='(max-width: 1024px) 100vw, 58vw'
							className='object-cover object-[52%_center] opacity-75'
						/>
						<div className='absolute inset-0 bg-gradient-to-r from-academy-deep via-academy-deep/80 to-academy-deep/35 lg:via-academy-deep/35' />
						<div className='absolute inset-0 bg-gradient-to-t from-academy-deep via-transparent to-academy-deep/20 lg:from-academy-deep/35' />
					</div>

					<div className='relative mx-auto grid min-h-[680px] max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:py-24'>
						<div className='max-w-2xl'>
							<p className='mb-6 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-academy-highlight'>
								<span className='h-px w-8 bg-academy-highlight' />
								Knowledge. Discipline. Mastery.
							</p>
							<h1 														className='text-4xl font-semibold leading-[1.04] tracking-[-0.045em] sm:text-6xl lg:text-6xl xl:text-7xl'>
								Master Your Mind.
								<br />
								<span className='text-academy-highlight'>
									Build Your Future.
								</span>
							</h1>
							<p className='mt-7 max-w-xl text-base leading-7 text-white/75 sm:text-lg sm:leading-8'>
								Turn what you want to learn into a practice you
								can return to. Learn deliberately, test your
								understanding, and make consistency part of your
								progress.
							</p>
							<div className='mt-9 flex flex-col gap-3 sm:flex-row sm:items-center'>
								<MarketingCTA placement='hero'>
									Start Your Learning Mission
								</MarketingCTA>
								<a
									href='#how-it-works'
									className='inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/60 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight'>
									How It Works
									<ArrowDown aria-hidden='true' size={16} />
								</a>
							</div>
							<p className='mt-6 text-xs text-white/55'>
								Build understanding through practice, reflection,
								and daily consistency.
							</p>
						</div>

						<div className='flex items-end justify-start lg:justify-end'>
							<div
								aria-label='Illustrative preview of a planned personalized learning mission'
								className='w-full max-w-sm rounded-2xl border border-white/15 bg-academy-deep/80 p-5 shadow-2xl backdrop-blur-md sm:p-6'>
								<div className='flex items-start justify-between gap-4'>
									<div>
										<p className='text-xs font-semibold uppercase tracking-[0.15em] text-white/55'>
											Your learning mission
										</p>
										<h2 className='mt-2 text-lg font-semibold'>
											A path shaped around you
										</h2>
									</div>
									<span className='rounded-full border border-academy-highlight/35 bg-academy-highlight/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-academy-highlight'>
										Planned
									</span>
								</div>
								<div className='mt-5 space-y-3'>
									{[
										'Choose a learning focus',
										'Practice with intention',
										'Reflect and review',
									].map((step, index) => (
										<div
											key={step}
											className='flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-3'>
											<span className='flex size-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-academy-highlight'>
												{index + 1}
											</span>
											<span className='text-sm text-white/80'>
												{step}
											</span>
										</div>
									))}
								</div>
								<p className='mt-4 text-xs leading-5 text-white/45'>
									Illustrative preview. Personalized missions
									are not available yet.
								</p>
							</div>
						</div>
					</div>
				</section>

				<section
					aria-labelledby='problem-title'
					className='bg-academy-surface px-5 py-20 sm:px-8 sm:py-24 lg:px-10'>
					<div className='mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center'>
						<div>
							<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-accent'>
								The challenge
							</p>
							<h2
								id='problem-title'
								className='mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl'>
								Passive learning feels productive.
								<br className='hidden sm:block' /> Mastery asks
								for more.
							</h2>
						</div>
						<div className='max-w-2xl text-base leading-7 text-academy-muted'>
							<p>
								Reading and watching can introduce an idea. To
								make it your own, you also need to retrieve it,
								use it, notice where you struggle, and return to
								it over time.
							</p>
							<p className='mt-4'>
								LearningWar brings those deliberate steps
								together with practical tools for testing
								knowledge, practicing communication, reflecting
								on your day, and keeping a learning habit.
							</p>
						</div>
					</div>
				</section>

				<section
					id='how-it-works'
					aria-labelledby='method-title'
					className='scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24 lg:px-10'>
					<div className='mx-auto max-w-7xl'>
						<div className='mx-auto max-w-2xl text-center'>
							<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-accent'>
								The LearningWar method
							</p>
							<h2
								id='method-title'
								className='mt-4 text-3xl font-semibold tracking-tight sm:text-4xl'>
								A cycle that moves learning forward
							</h2>
							<p className='mt-4 text-base leading-7 text-academy-muted'>
								Build an active learning practice with six
								repeatable moves.
							</p>
						</div>
						<div className='mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
							{learningCycle.map((step) => {
								const Icon = step.icon;
								return (
									<article
										key={step.number}
										className='rounded-2xl border border-academy-border bg-academy-surface p-6'>
										<div className='flex items-center justify-between'>
											<span className='inline-flex size-10 items-center justify-center rounded-xl bg-academy-surface-muted text-academy-accent'>
												<Icon
													aria-hidden='true'
													size={20}
												/>
											</span>
											<span className='text-xs font-bold tracking-[0.14em] text-academy-muted'>
												{step.number}
											</span>
										</div>
										<h3 className='mt-5 text-lg font-semibold'>
											{step.title}
										</h3>
										<p className='mt-2 text-sm leading-6 text-academy-muted'>
											{step.description}
										</p>
									</article>
								);
							})}
						</div>
					</div>
				</section>

				<section
					aria-labelledby='mission-title'
					className='overflow-hidden bg-academy-deep px-5 py-20 text-white sm:px-8 sm:py-24 lg:px-10'>
					<div className='mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center'>
						<div>
							<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-highlight'>
								Where we are headed
							</p>
							<h2
								id='mission-title'
								className='mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl'>
								A learning mission, personalized to your goals.
							</h2>
							<p className='mt-5 max-w-xl text-base leading-7 text-white/65'>
								Personalized onboarding, structured missions,
								and daily recommendations are part of the
								planned product direction. Today, you can start
								with Knowledge Checks, Prep practice, and your
								Daily Porch.
							</p>
							<div className='mt-6 inline-flex items-center gap-2 rounded-full border border-academy-highlight/35 bg-academy-highlight/10 px-3 py-1.5 text-xs font-semibold text-academy-highlight'>
								<Lightbulb aria-hidden='true' size={14} />
								Planned, not available yet
							</div>
						</div>
						<div className='rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7'>
							<div className='flex items-center justify-between border-b border-white/10 pb-5'>
								<div>
									<p className='text-sm font-semibold'>
										Learning mission preview
									</p>
									<p className='mt-1 text-xs text-white/50'>
										Illustrative concept
									</p>
								</div>
								<span className='rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white/65'>
									Roadmap
								</span>
							</div>
							<div className='mt-5 space-y-3'>
								{[
									{
										step: '01',
										title: 'Set a learning intention',
										detail: 'Start with what matters to you.',
									},
									{
										step: '02',
										title: 'Choose a deliberate practice',
										detail: 'Move from input to active recall.',
									},
									{
										step: '03',
										title: 'Reflect and choose what is next',
										detail: 'Carry insight into your next session.',
									},
								].map((item) => (
									<div
										key={item.step}
										className='flex gap-4 rounded-2xl bg-white/[0.06] p-4'>
										<span className='pt-0.5 text-xs font-bold text-academy-highlight'>
											{item.step}
										</span>
										<div>
											<p className='text-sm font-semibold'>
												{item.title}
											</p>
											<p className='mt-1 text-xs leading-5 text-white/50'>
												{item.detail}
											</p>
										</div>
									</div>
								))}
							</div>
						</div>
					</div>
				</section>

				<section
					id='features'
					aria-labelledby='features-title'
					className='scroll-mt-8 bg-academy-surface px-5 py-20 sm:px-8 sm:py-24 lg:px-10'>
					<div className='mx-auto max-w-7xl'>
						<div className='max-w-2xl'>
							<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-accent'>
								Tools for deliberate learning
							</p>
							<h2
								id='features-title'
								className='mt-4 text-3xl font-semibold tracking-tight sm:text-4xl'>
								Everything you need to keep showing up
							</h2>
							<p className='mt-4 text-base leading-7 text-academy-muted'>
								Explore what is available today. Planned
								capabilities are labeled clearly.
							</p>
						</div>
						<div className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
							{practiceFeatures.map((feature) => (
								<MarketingFeatureCard
									key={feature.title}
									{...feature}
								/>
							))}
							<MarketingFeatureCard
								icon={Target}
								title='Personalized learning missions'
								description='Personalized onboarding, structured missions, and activity recommendations are planned.'
								status='planned'
							/>
							<MarketingFeatureCard
								icon={Lightbulb}
								title='Expanded AI Mentor'
								description='A broader AI Mentor experience and consolidated Slavo.io learning tools are planned.'
								status='planned'
							/>
						</div>
					</div>
				</section>

				<section
					aria-labelledby='categories-title'
					className='px-5 py-20 sm:px-8 sm:py-24 lg:px-10'>
					<div className='mx-auto max-w-7xl'>
						<div className='grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end'>
							<div>
								<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-accent'>
									Choose a place to begin
								</p>
								<h2
									id='categories-title'
									className='mt-4 text-3xl font-semibold tracking-tight sm:text-4xl'>
									Learn across topics and practice tracks
								</h2>
							</div>
							<p className='max-w-2xl text-base leading-7 text-academy-muted'>
								Knowledge Checks can be generated for a topic
								you choose. Prep Runner currently focuses on
								three practical communication tracks. Structured
								curricula are planned, not available yet.
							</p>
						</div>
						<div className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
							{[
								{
									label: 'Knowledge Check',
									title: 'Any topic you are learning',
									note: 'Available now',
								},
								{
									label: 'Prep track',
									title: 'Interview practice',
									note: 'Available now',
								},
								{
									label: 'Prep track',
									title: 'Sales conversations',
									note: 'Available now',
								},
								{
									label: 'Prep track',
									title: 'Pitches and presentations',
									note: 'Available now',
								},
							].map((category) => (
								<article
									key={category.title}
									className='rounded-2xl border border-academy-border bg-academy-surface p-5'>
									<span className='text-xs font-semibold uppercase tracking-wider text-academy-accent'>
										{category.label}
									</span>
									<h3 className='mt-8 min-h-14 text-lg font-semibold leading-6'>
										{category.title}
									</h3>
									<p className='mt-3 flex items-center gap-2 text-xs font-medium text-academy-muted'>
										<Check
											aria-hidden='true'
											size={14}
											className='text-academy-success'
										/>
										{category.note}
									</p>
								</article>
							))}
						</div>
						<div className='mt-4 flex flex-col gap-2 rounded-2xl border border-dashed border-academy-border bg-academy-surface-muted/60 p-5 sm:flex-row sm:items-center sm:justify-between'>
							<div className='flex items-center gap-3'>
								<span className='inline-flex size-9 items-center justify-center rounded-xl bg-academy-surface text-academy-accent'>
									<BookOpen aria-hidden='true' size={18} />
								</span>
								<div>
									<p className='text-sm font-semibold'>
										Structured learning curricula
									</p>
									<p className='text-xs text-academy-muted'>
										Planned for a future release
									</p>
								</div>
							</div>
							<span className='w-fit rounded-full bg-academy-surface-muted px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-academy-accent'>
								Planned
							</span>
						</div>
					</div>
				</section>

				<section
					id='progress'
					aria-labelledby='progress-title'
					className='scroll-mt-8 bg-academy-deep px-5 py-20 text-white sm:px-8 sm:py-24 lg:px-10'>
					<div className='mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_0.9fr] lg:items-center'>
						<div>
							<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-highlight'>
								Consistency over intensity
							</p>
							<h2
								id='progress-title'
								className='mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl'>
								Make progress visible. Keep your learning habit
								yours.
							</h2>
							<p className='mt-5 max-w-xl text-base leading-7 text-white/65'>
								Daily Porch activity fuels your streak-based rank
								progression. Your profile, learning calendar, and
								activity heatmap help you look back at the
								consistency you are building—without turning
								someone else&apos;s progress into your
								scoreboard.
							</p>
							<div className='mt-7 flex flex-wrap gap-2'>
								{[
									'Daily streak',
									'10 Spartan-inspired ranks',
									'Activity heatmap',
									'Learning calendar',
								].map((item) => (
									<span
										key={item}
										className='rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/75'>
										{item}
									</span>
								))}
							</div>
						</div>
						<div className='rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8'>
							<div className='flex items-center justify-between gap-4'>
								<div>
									<p className='text-sm font-semibold'>
										Rank progression
									</p>
									<p className='mt-1 text-xs text-white/50'>
										Earned through learning consistency
									</p>
								</div>
								<Flame
									aria-hidden='true'
									className='text-academy-highlight'
									size={21}
								/>
							</div>
							<div className='mt-8 flex items-center'>
								{[
									{ rank: 'Paides', level: '01' },
									{ rank: 'Hoplite', level: '05' },
									{ rank: 'Spartan Legend', level: '10' },
								].map((milestone, index) => (
									<div
										key={milestone.rank}
										className={`relative flex min-w-0 flex-1 flex-col ${index < 2 ? 'after:absolute after:left-7 after:right-0 after:top-3.5 after:h-px after:bg-white/20' : ''}`}>
										<span className='relative z-10 inline-flex size-7 items-center justify-center rounded-full border border-academy-highlight/70 bg-academy-deep text-[9px] font-bold text-academy-highlight'>
											{milestone.level}
										</span>
										<span className='mt-3 pr-2 text-xs font-semibold text-white/80'>
											{milestone.rank}
										</span>
									</div>
								))}
							</div>
							<div className='mt-8 flex items-start gap-3 rounded-2xl bg-white/[0.06] p-4'>
								<CalendarDays
									aria-hidden='true'
									size={18}
									className='mt-0.5 shrink-0 text-academy-highlight'
								/>
								<p className='text-xs leading-5 text-white/60'>
									Your calendar and heatmap offer a
									personal view of the days you returned
									to learning.
								</p>
							</div>
						</div>
					</div>
				</section>

				<section
					aria-labelledby='porch-title'
					className='bg-academy-surface-muted px-5 py-20 sm:px-8 sm:py-24 lg:px-10'>
					<div className='mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center'>
						<div className='order-2 rounded-3xl border border-academy-border bg-academy-surface p-6 shadow-[0_12px_40px_rgba(27,36,46,0.06)] sm:p-8 lg:order-1'>
							<div className='flex items-center justify-between gap-4 border-b border-academy-surface-muted pb-4'>
								<div className='flex items-center gap-3'>
									<span className='inline-flex size-10 items-center justify-center rounded-full bg-academy-deep text-academy-highlight'>
										<Users
											aria-hidden='true'
											size={18}
										/>
									</span>
									<div>
										<p className='text-sm font-semibold'>
											Daily Porch
										</p>
										<p className='text-xs text-academy-muted'>
											A place for your daily reflection
										</p>
									</div>
								</div>
								<span className='rounded-full bg-academy-success-surface px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-academy-success'>
									Available
								</span>
							</div>
							<div className='mt-6 space-y-4'>
								<div>
									<p className='text-xs font-semibold text-academy-muted'>
										What did you learn today?
									</p>
									<div className='mt-2 h-12 rounded-xl border border-academy-border bg-academy-surface' />
								</div>
								<div className='grid gap-3 sm:grid-cols-2'>
									<div className='rounded-xl bg-academy-background p-3'>
										<p className='text-[11px] font-semibold text-academy-muted'>
											What challenged you?
										</p>
										<div className='mt-2 h-7 rounded-lg border border-academy-border bg-academy-surface' />
									</div>
									<div className='rounded-xl bg-academy-background p-3'>
										<p className='text-[11px] font-semibold text-academy-muted'>
											What comes next?
										</p>
										<div className='mt-2 h-7 rounded-lg border border-academy-border bg-academy-surface' />
									</div>
								</div>
								<p className='text-xs text-academy-muted'>
									Choose whether each reflection is public or
									private.
								</p>
							</div>
						</div>
						<div className='order-1 lg:order-2'>
							<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-accent'>
								Community & accountability
							</p>
							<h2
								id='porch-title'
								className='mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl'>
								Your learning deserves a place to land.
							</h2>
							<p className='mt-5 text-base leading-7 text-academy-muted'>
								The Daily Porch is a space to capture what you
								learned, acknowledge a challenge, and set an
								intention for tomorrow. Share with the community
								or keep your reflection private.
							</p>
							<p className='mt-4 text-sm leading-6 text-academy-muted'>
								No streak pressure or perfect-day performance.
								Just a simple practice of noticing what you
								learn, day by day.
							</p>
						</div>
					</div>
				</section>

				<section
					aria-labelledby='founder-title'
					className='bg-academy-surface px-5 py-20 sm:px-8 sm:py-24 lg:px-10'>
					<div className='mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:items-start'>
						<div>
							<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-accent'>
								The idea behind LearningWar
							</p>
							<h2
								id='founder-title'
								className='mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl'>
								Learning is a practice, not a performance.
							</h2>
						</div>
						<div className='max-w-3xl'>
							<p className='text-lg leading-8 text-academy-text'>
								For more than three years, founder Slavo Popovic
								mentored developers through slavo.io. LearningWar
								grows from that experience: make room for
								deliberate practice, consistent reflection, and
								meaningful guidance.
							</p>
							<p className='mt-5 text-base leading-7 text-academy-muted'>
								The goal is not to collect more lessons. It is
								to build the discipline to return, apply what
								you know, and keep improving—one learning
								session at a time.
							</p>
							<p className='mt-6 text-sm font-semibold text-academy-text'>
								Slavo Popovic
								<span className='ml-2 font-normal text-academy-muted'>
									Founder, LearningWar
								</span>
							</p>
						</div>
					</div>
				</section>

				<section aria-labelledby='membership-title' className='bg-academy-background px-5 py-20 sm:px-8 lg:px-10'>
					<div className='mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:items-center'>
						<div>
							<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-accent'>One academy</p>
							<h2 id='membership-title' className='mt-4 text-3xl font-semibold tracking-tight sm:text-4xl'>A single membership, designed for your journey.</h2>
							<p className='mt-5 max-w-xl text-base leading-7 text-academy-muted'>The planned membership will bring the academy experience together under one price.</p>
						</div>
						<div className='rounded-2xl border border-academy-border bg-academy-surface p-7 shadow-sm sm:p-9'>
							<p className='text-xs font-bold uppercase tracking-[0.15em] text-academy-accent'>Planned membership</p>
							<p className='mt-4 text-4xl font-semibold'>$99 <span className='text-base font-normal text-academy-muted'>/ month</span></p>
							<p className='mt-4 text-sm leading-6 text-academy-muted'>Membership checkout is not available yet. The six academy environments are planned for the same membership.</p>
						</div>
					</div>
				</section>

				<section aria-labelledby='blog-title' className='bg-academy-surface px-5 py-16 sm:px-8 lg:px-10'>
					<div className='mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 sm:flex-row sm:items-center'>
						<div>
							<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-accent'>Keep exploring</p>
							<h2 id='blog-title' className='mt-3 text-2xl font-semibold tracking-tight'>Ideas for a lifelong learning practice</h2>
						</div>
						<a href='https://slavo.io/blog' className='inline-flex min-h-11 items-center rounded-full border border-academy-text px-5 text-sm font-semibold text-academy-text hover:bg-academy-surface-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-accent'>Visit the Slavo.io blog</a>
					</div>
				</section>

				<section
					id='faq'
					aria-labelledby='faq-title'
					className='scroll-mt-8 bg-academy-background px-5 py-20 sm:px-8 sm:py-24 lg:px-10'>
					<div className='mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.7fr_1.3fr]'>
						<div>
							<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-accent'>
								Good to know
							</p>
							<h2
								id='faq-title'
								className='mt-4 text-3xl font-semibold tracking-tight sm:text-4xl'>
								Frequently asked questions
							</h2>
						</div>
						<div className='divide-y divide-academy-border border-y border-academy-border'>
							{faqs.map((faq) => (
								<details
									key={faq.question}
									className='group py-5'>
									<summary className='flex cursor-pointer list-none items-center justify-between gap-5 text-left text-sm font-semibold text-academy-text marker:hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-accent [&::-webkit-details-marker]:hidden'>
										{faq.question}
										<ChevronDown
											aria-hidden='true'
											size={18}
											className='shrink-0 text-academy-accent transition group-open:rotate-180'
										/>
									</summary>
									<p className='max-w-2xl pt-4 pr-8 text-sm leading-6 text-academy-muted'>
										{faq.answer}
									</p>
								</details>
							))}
						</div>
					</div>
				</section>

				<section
					aria-labelledby='final-cta-title'
					className='bg-academy-surface-muted px-5 py-20 sm:px-8 sm:py-24 lg:px-10'>
					<div className='mx-auto flex max-w-4xl flex-col items-center text-center'>
						<p className='text-xs font-bold uppercase tracking-[0.18em] text-academy-accent'>
							Your next step starts here
						</p>
						<h2
							id='final-cta-title'
							className='mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl'>
							Build a practice that brings you closer to mastery.
						</h2>
						<p className='mt-5 max-w-2xl text-base leading-7 text-academy-muted'>
							Start with a topic, a question, or a few minutes of
							reflection. Keep learning on your terms.
						</p>
						<MarketingCTA
							placement='final_cta'
							className='mt-8 bg-academy-deep text-white shadow-md hover:bg-academy-deep-hover focus-visible:outline-academy-deep'>
							Start Your Learning Mission
						</MarketingCTA>
						<p className='mt-4 text-xs text-academy-muted'>
							Already have an account?{' '}
							<a
								href='/auth/sign-in'
								className='font-semibold text-academy-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-accent'>
								Sign in
							</a>
						</p>
					</div>
				</section>
			</main>
			<MarketingSiteFooter />
			<script
				type='application/ld+json'
				dangerouslySetInnerHTML={{
					__html: JSON.stringify(structuredData).replace(
						/</g,
						'\\u003c',
					),
				}}
			/>
		</div>
	);
}
