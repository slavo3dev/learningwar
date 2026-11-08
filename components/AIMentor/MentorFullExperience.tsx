'use client';

import { useState } from 'react';
import { MentorLearningWorkspace } from '@/components/AIMentor/MentorLearningWorkspace';
import { MentorWorkspace } from '@/components/AIMentor/AIMentor';

export function MentorFullExperience() {
	const [section, setSection] = useState<'conversation' | 'learning'>('conversation');
	return (
		<div className='ai-mentor-full-experience'>
			<nav className='ai-mentor-learning-tabs' aria-label='AI Mentor sections'>
				<button type='button' aria-current={section === 'conversation' ? 'page' : undefined} onClick={() => setSection('conversation')}>Conversations and usage</button>
				<button type='button' aria-current={section === 'learning' ? 'page' : undefined} onClick={() => setSection('learning')}>Personal learning workspace</button>
			</nav>
			{section === 'conversation' ? <MentorWorkspace /> : <MentorLearningWorkspace />}
		</div>
	);
}
