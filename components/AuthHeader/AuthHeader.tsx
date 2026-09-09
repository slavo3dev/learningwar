import { DocumentLink } from '@/components/DocumentLink/DocumentLink';
import { AcademyMark } from '@/components/AcademyMark/AcademyMark';

interface AuthHeaderProps {
	title: string;
	subtitle: string;
}

export function AuthHeader({ title, subtitle }: AuthHeaderProps) {
	return (
		<div className='mb-8 text-center'>
			<DocumentLink href='/' className='inline-flex items-center gap-2'>
				<AcademyMark size={38} />
				<span className='text-2xl font-bold text-primary tracking-tight'>
					LearningWar
				</span>
			</DocumentLink>
			<p className='mt-1 text-sm text-muted-foreground'>{subtitle}</p>
			<p className='mt-3 text-lg font-semibold text-foreground'>
				{title}
			</p>
		</div>
	);
}
