import { DocumentLink } from '@/components/DocumentLink/DocumentLink';
import { AcademyMark } from '@/components/AcademyMark/AcademyMark';
import { ArrowLeft } from 'lucide-react';

interface AuthHeaderProps {
	title: string;
	subtitle: string;
}

export function AuthHeader({ title, subtitle }: AuthHeaderProps) {
	return (
		<div className='mb-8 text-center'>
			<div className='mb-2 text-left'>
				<DocumentLink
					href='/'
					className='inline-flex min-h-11 items-center gap-2 text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'>
					<ArrowLeft size={16} aria-hidden='true' />
					Back to home
				</DocumentLink>
			</div>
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
