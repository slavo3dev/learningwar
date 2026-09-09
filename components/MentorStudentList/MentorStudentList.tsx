import Link from 'next/link';
import { getMentorStudentList } from '@/app/dashboard/inbox-actions';

export async function MentorStudentList() {
	const students = await getMentorStudentList();

	if (students.length === 0) {
		return (
			<p className='text-sm text-academy-muted'>No students assigned yet.</p>
		);
	}

	return (
		<div className='flex flex-col divide-y divide-academy-border'>
			{students.map((s) => {
				const label =
					s.student?.full_name ?? s.student?.username ?? 'Unknown';

				return (
					<Link
						key={s.student_id}
						href={`/dashboard/inbox/${s.student_id}`}
						className='flex items-center justify-between px-2 py-3 hover:bg-academy-surface-muted'>
						<span className='text-sm font-medium text-academy-text'>
							{label}
						</span>
						{s.unreadCount > 0 && (
							<span className='rounded-full bg-academy-accent px-2 py-0.5 text-xs font-semibold text-academy-on-accent'>
								{s.unreadCount}
							</span>
						)}
					</Link>
				);
			})}
		</div>
	);
}
