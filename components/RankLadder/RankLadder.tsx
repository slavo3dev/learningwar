import { PORCH_LEVELS, getPorchLevel } from '@/lib/porchLevels';

export function RankLadder({ currentStreak }: { currentStreak: number }) {
	const currentLevel = getPorchLevel(currentStreak);

	return (
		<div className='flex max-h-80 flex-col rounded-xl border border-academy-border bg-academy-surface p-4 shadow-sm'>
			<h3 className='mb-0.5 text-xs font-semibold uppercase tracking-wide text-academy-muted'>
				Rank Progression
			</h3>
			<p className='mb-3 text-[11px] text-academy-muted'>
				Ranks are inspired by the Spartan agoge.
			</p>

			<div className='flex flex-col gap-1.5 overflow-y-auto pr-1'>
				{PORCH_LEVELS.map((lvl) => {
					const isAchieved = currentStreak >= lvl.minStreak;
					const isCurrent = lvl.level === currentLevel.level;

					return (
						<div
							key={lvl.level}
							className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
								isCurrent
									? 'border-academy-accent bg-academy-accent/5'
									: isAchieved
										? 'border-academy-border bg-academy-surface-muted'
										: 'border-academy-border bg-academy-surface opacity-50'
							}`}>
							<div
								className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
									isCurrent
										? 'bg-academy-accent text-academy-on-accent'
										: isAchieved
											? 'bg-academy-surface-muted text-academy-text'
											: 'bg-academy-surface-muted text-academy-muted'
								}`}>
								{lvl.level}
							</div>

							<div className='min-w-0 flex-1'>
								<div className='flex flex-wrap items-center gap-1.5'>
									<span
										className={`text-xs font-semibold ${
											isCurrent
												? 'text-academy-accent'
												: 'text-academy-text'
										}`}>
										{lvl.name}
									</span>
									{isCurrent && (
										<span className='rounded-full bg-academy-accent px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-academy-on-accent'>
											Current
										</span>
									)}
									<span className='text-[10px] text-academy-muted'>
										{lvl.minStreak === 0
											? 'Start'
											: `${lvl.minStreak}d`}
									</span>
								</div>
								<p className='mt-0.5 text-[11px] leading-snug text-academy-muted'>
									{lvl.description}
								</p>
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}
