import { AI_MENTOR_NAME } from '@/lib/aiMentor';
import { MentorFullExperience } from '@/components/AIMentor/MentorFullExperience';

export default function AIMentorPage() {
	return (
		<div className='ai-mentor-page'>
			<header>
				<p className='academy-eyebrow'>Your personal learning companion</p>
				<h1>{AI_MENTOR_NAME} · AI Mentor</h1>
				<p>Explore ideas, understand concepts and build better learning habits.</p>
			</header>
			<MentorFullExperience />
		</div>
	);
}
