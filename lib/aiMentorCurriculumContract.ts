import type { LearningProfile, MentorMemory } from '@/types/ai-mentor-database';

export type SocratesCurriculumInput = {
	learningObjective: string | null;
	currentExperience: string | null;
	existingKnowledge: string[];
	desiredOutcomes: string[];
	learningPreferences: string[];
	availableDailyMinutes: number | null;
	preferredSessionMinutes: number | null;
	desiredCurriculumDurationDays: number | null;
	relevantKnowledgeGaps: string[];
	userApprovedInterests: string[];
	existingChallengeConstraints: string[];
};

function unique(values: (string | null | undefined)[]) {
	return [...new Set(values.map((value) => value?.trim()).filter((value): value is string => !!value))];
}

export function prepareSocratesCurriculumInput(
	profile: LearningProfile | null,
	approvedMemories: MentorMemory[],
	existingChallengeConstraints: string[] = [],
): SocratesCurriculumInput {
	const usableMemories = profile?.memory_context_enabled ? approvedMemories : [];
	const memoryContent = (category: MentorMemory['category']) =>
		usableMemories.filter((memory) => memory.confirmation_status === 'confirmed' && memory.category === category)
			.map((memory) => memory.content);

	return {
		learningObjective: profile?.primary_objective ?? null,
		currentExperience: profile?.experience_level ?? memoryContent('experience_level')[0] ?? null,
		existingKnowledge: unique(memoryContent('existing_knowledge')),
		desiredOutcomes: unique([profile?.professional_ambitions, ...memoryContent('professional_objective'), ...memoryContent('long_term_ambition')]),
		learningPreferences: unique([
			...(profile?.preferred_methods ?? []),
			...(profile?.preferred_formats ?? []),
			...memoryContent('learning_method'),
			...memoryContent('preference'),
		]),
		availableDailyMinutes: profile?.daily_available_minutes ?? null,
		preferredSessionMinutes: profile?.preferred_session_minutes ?? null,
		desiredCurriculumDurationDays: profile?.desired_curriculum_duration_days ?? null,
		relevantKnowledgeGaps: unique([profile?.knowledge_gaps, ...memoryContent('knowledge_gap')]),
		userApprovedInterests: unique([...(profile?.learning_interests ?? []), ...memoryContent('learning_interest')]),
		existingChallengeConstraints: unique(existingChallengeConstraints),
	};
}
