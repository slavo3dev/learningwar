'use client';

import { useRef, useState, useTransition } from 'react';
import { createPost } from '@/app/dashboard/porch-actions';
import { trackApplicationEvent } from '@/lib/marketingAnalytics';

const MOODS = [
	{ value: 1, emoji: '😓', label: 'Rough' },
	{ value: 2, emoji: '😐', label: 'Okay' },
	{ value: 3, emoji: '🙂', label: 'Good' },
	{ value: 4, emoji: '🔥', label: 'Great' },
];

export function PorchForm({ onSuccess }: { onSuccess?: () => void }) {
	const [isPending, startTransition] = useTransition();
	const [error, setError] = useState<string | null>(null);
	const formRef = useRef<HTMLFormElement>(null);

	function handleSubmit(formData: FormData) {
		setError(null);
		startTransition(async () => {
			const result = await createPost(formData);
			if (result?.error) {
				setError(result.error);
				return;
			}
			trackApplicationEvent({ event: 'porch_post_saved' });
			formRef.current?.reset();
			onSuccess?.();
		});
	}

	return (
		<form
			ref={formRef}
			action={handleSubmit}
			className='rounded-xl border border-academy-border bg-academy-surface p-6 shadow-sm'>
			<div className='mb-4 border-b border-academy-border pb-4'>
				<p className='text-xs font-medium uppercase tracking-wide text-academy-muted'>
					Today&apos;s Entry
				</p>
				<h2 className='mt-0.5 text-base font-semibold text-academy-text'>
					What did you work on today?
				</h2>
			</div>

			<div className='space-y-4'>
				<div>
					<label htmlFor='porch-what-learned' className='mb-1.5 block text-sm font-medium text-academy-text'>
						What you learned
					</label>
					<textarea
						id='porch-what-learned'
						name='what_learned'
						rows={2}
						required
						placeholder='e.g. Finally understood how Next.js server actions handle form submissions...'
						className='w-full resize-none rounded-lg border border-academy-border p-3 text-sm text-academy-text outline-none transition-colors placeholder:text-academy-muted focus:border-academy-accent focus:ring-2 focus:ring-academy-accent/10'
					/>
				</div>

				<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
					<div>
						<label htmlFor='porch-challenges' className='mb-1.5 block text-sm font-medium text-academy-text'>
							Challenges
						</label>
						<textarea
							id='porch-challenges'
							name='challenges'
							rows={2}
							placeholder='What tripped you up? (optional)'
							className='w-full resize-none rounded-lg border border-academy-border p-3 text-sm text-academy-text outline-none transition-colors placeholder:text-academy-muted focus:border-academy-accent focus:ring-2 focus:ring-academy-accent/10'
						/>
					</div>
					<div>
						<label htmlFor='porch-tomorrow' className='mb-1.5 block text-sm font-medium text-academy-text'>
							Plan for tomorrow
						</label>
						<textarea
							id='porch-tomorrow'
							name='tomorrow'
							rows={2}
							placeholder="What's next? (optional)"
							className='w-full resize-none rounded-lg border border-academy-border p-3 text-sm text-academy-text outline-none transition-colors placeholder:text-academy-muted focus:border-academy-accent focus:ring-2 focus:ring-academy-accent/10'
						/>
					</div>
				</div>
			</div>

			<div className='mt-5 flex flex-col gap-4 border-t border-academy-border pt-4 sm:flex-row sm:items-center sm:justify-between'>
				<div>
					<p className='mb-1.5 text-xs font-medium text-academy-muted'>
						How did today feel?
					</p>
					<div className='flex gap-2'>
						{MOODS.map((m) => (
							<label
								key={m.value}
								className='flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-academy-border px-3 py-2 text-xs text-academy-muted transition-colors has-checked:border-academy-accent has-checked:bg-academy-accent/5 has-checked:text-academy-accent'>
								<input
									type='radio'
									name='mood'
									value={m.value}
									defaultChecked={m.value === 3}
									className='sr-only'
								/>
								<span className='text-lg leading-none'>
									{m.emoji}
								</span>
								<span className='font-medium'>{m.label}</span>
							</label>
						))}
					</div>
				</div>

				<div className='flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-start sm:gap-2'>
					<label className='flex items-center gap-1.5 text-xs text-academy-muted'>
						<input
							type='checkbox'
							name='is_public'
							className='h-3.5 w-3.5 rounded border-academy-border text-academy-accent focus:ring-academy-accent'
						/>
						Share publicly
					</label>
					<button
						type='submit'
						disabled={isPending}
						className='rounded-lg bg-academy-accent px-5 py-2 text-sm font-medium text-academy-on-accent transition-colors hover:bg-academy-accent-hover disabled:opacity-50'>
						{isPending ? 'Posting...' : 'Post update'}
					</button>
				</div>
			</div>

			{error && <p className='mt-3 text-xs text-academy-error'>{error}</p>}
		</form>
	);
}
