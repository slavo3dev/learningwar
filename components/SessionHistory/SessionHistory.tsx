'use client';

import { useState, useTransition } from 'react';
import { DIFFICULTY_META, type SessionDifficulty } from '@/lib/quizConstants';
import { deleteSession } from '@/app/dashboard/sessions/session-actions';

type SessionResult = {
	id: string;
	question: string;
	userAnswer: string | number;
	correct: boolean;
	feedback?: string;
	correctAnswer?: string;
};

type SessionRow = {
	id: string;
	topic: string;
	score: number | null;
	difficulty: string | null;
	details: unknown;
	completed_at: string | null;
	created_at: string;
};

export function SessionHistory({
	sessions: allSessions,
}: {
	sessions: SessionRow[];
}) {
	// Same pattern as PrepHistory: filter deleted IDs out of the prop
	// during render, rather than mirroring the prop into state via
	// useEffect. The prop stays the single source of truth.
	const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
	const sessions = allSessions.filter((s) => !deletedIds.has(s.id));

	const [expandedId, setExpandedId] = useState<string | null>(null);
	const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
	const [deleteError, setDeleteError] = useState<string | null>(null);
	const [isPending, startTransition] = useTransition();

	function handleDelete(id: string) {
		setDeleteError(null);
		startTransition(async () => {
			const result = await deleteSession(id);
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
				<p className='text-sm text-academy-muted'>
					No sessions yet — your history will show up here.
				</p>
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
					const results = (
						s.details as { results?: SessionResult[] } | null
					)?.results;
					const difficultyLabel = s.difficulty
						? DIFFICULTY_META[s.difficulty as SessionDifficulty]
								?.label
						: null;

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
											{new Date(
												s.created_at,
											).toLocaleDateString()}
											{difficultyLabel &&
												` · ${difficultyLabel}`}
										</p>
									</div>
									<div className='flex items-center gap-2'>
										<span
											className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
												(s.score ?? 0) >= 70
													? 'bg-academy-success-surface text-academy-success'
													: 'bg-academy-warning-surface text-academy-warning'
											}`}>
											{s.score}%
										</span>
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

							{isOpen && results && (
								<div className='space-y-2 border-t border-academy-border p-3'>
									{results.map((r, i) => (
										<div
											key={r.id}
											className={`rounded-md border p-2 text-xs ${
												r.correct
													? 'border-academy-success-border bg-academy-success-surface'
													: 'border-academy-error-border bg-academy-error-surface'
											}`}>
											<p className='font-medium text-academy-text'>
												{i + 1}. {r.question}
											</p>
											<p className='mt-1 text-academy-muted'>
												Your answer:{' '}
												{r.userAnswer || '(none)'}
											</p>
											{r.correctAnswer && !r.correct && (
												<p className='text-academy-muted'>
													Correct answer:{' '}
													{r.correctAnswer}
												</p>
											)}
											{r.feedback && (
												<p className='mt-1 italic text-academy-muted'>
													{r.feedback}
												</p>
											)}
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
