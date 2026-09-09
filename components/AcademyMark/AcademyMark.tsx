export function AcademyMark({ size = 44 }: { size?: number }) {
	const leaves = [
		[49.4, 111.89, 170], [37, 101.84, 232], [22.1, 96.13, 206],
		[17.98, 80.71, 268], [9.28, 67.33, 242], [15.01, 52.44, 304],
		[15.83, 36.5, 278], [29.22, 27.82, 340], [39.26, 15.41, 314],
	];
	return (
		<svg width={size} height={size} viewBox='0 0 120 120' aria-hidden='true' focusable='false'>
			<g fill='var(--academy-accent)' stroke='var(--academy-accent)'>
				{leaves.map(([x, y, angle]) => (
					<g key={`${x}-${y}`}>
						<path d='M0 0 C3 -4 9 -4 12 0 C9 4 3 4 0 0Z' transform={`translate(${x} ${y}) rotate(${angle})`} />
						<path d='M0 0 C3 -4 9 -4 12 0 C9 4 3 4 0 0Z' transform={`translate(${120 - x} ${y}) scale(-1 1) rotate(${angle})`} />
					</g>
				))}
				<path d='M50 110 Q60 116 70 110' fill='none' strokeWidth='2' strokeLinecap='round' />
			</g>
			<circle cx='60' cy='113' r='2.5' fill='var(--academy-gold)' />
			<polygon points='60,27 64,34 71,29 72,37 80,34 78,43 87,43 83,50 91,53 84,58 91,63 83,66 87,74 78,73 80,82 72,79 71,87 64,82 60,89 56,82 49,87 48,79 40,82 42,73 33,74 37,66 29,63 36,58 29,53 37,50 33,43 42,43 40,34 48,37 49,29 56,34' fill='var(--academy-gold)' />
			<g fill='var(--academy-surface)' stroke='var(--academy-text)' strokeWidth='1.6'>
				<circle cx='46' cy='40' r='5' />
				<circle cx='74' cy='40' r='5' />
				<path d='M60 37 C72 37 78 47 77 58 C76 68 70 76 60 80 C50 76 44 68 43 58 C42 47 48 37 60 37Z' />
			</g>
			<g stroke='var(--academy-text)' fill='none' strokeLinecap='round' strokeWidth='1.6'>
				<path d='M49 51 Q54 48 57 52 M71 51 Q66 48 63 52 M60 52 L60 64 M60 70 L60 73 M54 73.5 Q57 77 60 73 Q63 77 66 73.5' />
			</g>
			<path d='M50 56 Q53.5 53.5 57 56 Q53.5 57.5 50 56 M70 56 Q66.5 53.5 63 56 Q66.5 57.5 70 56 M54.5 64 L65.5 64 L60 70Z' fill='var(--academy-text)' />
		</svg>
	);
}
