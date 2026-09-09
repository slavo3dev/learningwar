import type { LucideIcon } from 'lucide-react';

export function MarketingFeatureCard({
	icon: Icon,
	title,
	description,
	status = 'available',
}: {
	icon: LucideIcon;
	title: string;
	description: string;
	status?: 'available' | 'planned';
}) {
	const isPlanned = status === 'planned';

	return (
		<article className='h-full rounded-2xl border border-academy-border bg-academy-surface p-6 shadow-[0_8px_30px_rgba(27,36,46,0.04)]'>
			<div className='flex items-start justify-between gap-4'>
				<div className='mb-5 inline-flex size-11 items-center justify-center rounded-xl bg-academy-surface-muted text-academy-accent'>
					<Icon aria-hidden='true' size={21} strokeWidth={1.8} />
				</div>
				<span
					className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
						isPlanned
							? 'bg-academy-surface-muted text-academy-accent'
							: 'bg-academy-success-surface text-academy-success'
					}`}>
					{isPlanned ? 'Planned' : 'Available'}
				</span>
			</div>
			<h3 className='text-lg font-semibold tracking-tight text-academy-text'>
				{title}
			</h3>
			<p className='mt-2 text-sm leading-6 text-academy-muted'>{description}</p>
		</article>
	);
}
