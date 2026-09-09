type Mentor = {
	id: string;
	full_name: string | null;
	username: string;
} | null;

function initials(name: string): string {
	return name
		.split(' ')
		.filter(Boolean)
		.map((p) => p[0])
		.slice(0, 2)
		.join('')
		.toUpperCase();
}

export function MentorCard({ mentor }: { mentor: Mentor }) {
	if (!mentor) {
		return (
			<div className='mb-4 rounded-lg border border-dashed border-academy-border bg-academy-surface-muted p-4 text-sm text-academy-muted'>
				You don&apos;t have a mentor assigned yet. Reach out and
				we&apos;ll get you paired up.
			</div>
		);
	}

	const label = mentor.full_name ?? mentor.username;

	return (
		<div className='mb-4 flex items-center gap-3 rounded-lg border border-academy-border bg-academy-surface p-4'>
			<div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-academy-accent text-sm font-semibold text-academy-on-accent'>
				{initials(label)}
			</div>
			<div>
				<p className='text-sm font-medium text-academy-text'>{label}</p>
				<p className='text-xs text-academy-muted'>Your mentor</p>
			</div>
		</div>
	);
}
