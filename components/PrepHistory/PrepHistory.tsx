'use client';

import { useState, useTransition } from 'react';
import {
	TRACK_META,
	type PrepTrack,
	type PrepAnswerResult,
} from '@/lib/prepConstants';
import type { PrepSession } from '@/types/database';
import { deletePrepSession } from '@/app/dashboard/prep/prep-actions';

export function PrepHistory({
	sessions: allSessions,
}: {
	sessions: PrepSession[];
}) {
	// Instead of mirroring `sessions` into local state (which needs a
	// useEffect to stay in sync with fresh server data — an anti-pattern
	// React warns about), we track only the IDs removed this render pass
	// and filter them out of the prop directly during render. The prop
	// itself is always the source of truth, so a fresh fetch after
	// router.refresh() is reflected immediately with no sync step.
	const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
	const sessions = allSessions.filter((s) => !deletedIds.has(s.id));

	const [expandedId, setExpandedId] = useState<string | null>(null);
	const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
	const [deleteError, setDeleteError] = useState<string | null>(null);
	const [isPending, startTransition] = useTransition();

	function handleDelete(id: string) {
		setDeleteError(null);
		startTransition(async () => {
			const result = await deletePrepSession(id);
			if (result?.error) {
				setDeleteError(result.error);
				return;
			}
			setDeletedIds((prev) => new Set(prev).add(id));
			setConfirmDeleteId(null);
			if (expandedId === id) setExpandedId(null);
		});
	}

	if (sessions.length === 0) {
		return (
			<div className='rounded-xl border border-academy-border bg-academy-surface p-6 shadow-sm'>
				<p className='text-sm text-academy-muted'>No prep sessions yet.</p>
			</div>
		);
	}

	return (
		<div className='rounded-xl border border-academy-border bg-academy-surface p-4 shadow-sm'>
			<div className='mb-3 flex items-center justify-between'>
				<p className='text-xs font-medium uppercase tracking-wide text-academy-muted'>
					Past sessions
				</p>
				{deleteError && (
					<p className='text-xs font-medium text-academy-error'>
						{deleteError}
					</p>
				)}
			</div>
			<div className='space-y-2'>
				{sessions.map((s) => {
					const isOpen = expandedId === s.id;
					const isConfirming = confirmDeleteId === s.id;
					const details = s.details as {
						guide?: string;
						results?: PrepAnswerResult[];
					} | null;

					return (
						<div key={s.id} className='rounded-lg bg-academy-surface-muted'>
							<div className='flex w-full items-center justify-between px-3 py-2'>
								<button
									onClick={() =>
										setExpandedId(isOpen ? null : s.id)
									}
									className='flex flex-1 items-center justify-between text-left'>
									<div>
										<p className='text-sm font-medium text-academy-text'>
											{s.topic}
										</p>
										<p suppressHydrationWarning className='text-xs text-academy-muted'>
											{TRACK_META[s.track as PrepTrack]
												?.label ?? s.track}{' '}
											·{' '}
											{new Date(
												s.created_at,
											).toLocaleDateString()}
										</p>
									</div>
									<div className='flex items-center gap-2'>
										{s.mode === 'qa' ? (
											<span
												className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
													(s.overall_score ?? 0) >= 70
														? 'bg-academy-success-surface text-academy-success'
														: 'bg-academy-warning-surface text-academy-warning'
												}`}>
												{s.overall_score}%
											</span>
										) : (
											<span className='rounded-full bg-academy-surface-muted px-2 py-0.5 text-xs font-semibold text-academy-muted'>
												Guide
											</span>
										)}
										<span className='text-academy-muted'>
											{isOpen ? '▲' : '▼'}
										</span>
									</div>
								</button>

								{isConfirming ? (
									<div className='ml-3 flex shrink-0 items-center gap-1.5'>
										<span className='text-xs text-academy-muted'>
											Delete?
										</span>
										<button
											onClick={() => handleDelete(s.id)}
											disabled={isPending}
											className='rounded-md bg-academy-error px-2 py-1 text-xs font-semibold text-academy-on-accent disabled:opacity-50'>
											{isPending ? '…' : 'Yes'}
										</button>
										<button
											onClick={() =>
												setConfirmDeleteId(null)
											}
											disabled={isPending}
											className='rounded-md border border-academy-border px-2 py-1 text-xs font-semibold text-academy-muted'>
											Cancel
										</button>
									</div>
								) : (
									<button
										onClick={() => setConfirmDeleteId(s.id)}
										aria-label='Delete session'
										className='ml-3 shrink-0 rounded-md p-1.5 text-academy-muted hover:bg-academy-error-surface hover:text-academy-error'>
										<svg
											xmlns='http://www.w3.org/2000/svg'
											width='16'
											height='16'
											viewBox='0 0 24 24'
											fill='none'
											stroke='currentColor'
											strokeWidth='2'
											strokeLinecap='round'
											strokeLinejoin='round'>
											<path d='M3 6h18' />
											<path d='M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' />
											<path d='M10 11v6' />
											<path d='M14 11v6' />
											<path d='M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' />
										</svg>
									</button>
								)}
							</div>

							{isOpen && details?.guide && (
								<div className='whitespace-pre-wrap border-t border-academy-border p-3 text-xs text-academy-text'>
									{details.guide}
								</div>
							)}

							{isOpen && details?.results && (
								<div className='space-y-2 border-t border-academy-border p-3'>
									{details.results.map((r, i) => (
										<div
											key={r.id}
											className='rounded-md border border-academy-border bg-academy-surface p-2 text-xs'>
											<p className='font-medium text-academy-text'>
												{i + 1}. {r.question}
											</p>
											<p className='mt-1 text-academy-muted'>
												{r.answer || '(no answer)'}
											</p>
											<p className='mt-1 text-academy-accent'>
												Overall {r.overallScore}/10 —{' '}
												{r.suggestion}
											</p>
										</div>
									))}
								</div>
							)}
						</div>
					);
				})}
			</div>
		</div>
	);
}
