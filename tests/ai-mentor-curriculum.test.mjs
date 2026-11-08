import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepareSocratesCurriculumInput } from '../lib/aiMentorCurriculumContract.ts';

const profile = {
	user_id: 'user-id',
	primary_objective: 'Learn databases',
	experience_level: null,
	learning_interests: ['SQL', 'SQL'],
	preferred_methods: ['Projects'],
	daily_available_minutes: 30,
	preferred_session_minutes: 15,
	professional_ambitions: 'Become a database engineer',
	knowledge_gaps: 'Indexes',
	preferred_formats: ['Exercises'],
	learning_constraints: null,
	desired_curriculum_duration_days: 90,
	memory_context_enabled: false,
	memory_proposals_enabled: false,
	updated_at: '2026-12-16T00:00:00Z',
};

function memory(category, content) {
	return {
		id: content,
		user_id: 'user-id',
		category,
		content,
		source_conversation_id: null,
		confirmation_status: 'confirmed',
		confirmed_at: '2026-12-16T00:00:00Z',
		created_at: '2026-12-16T00:00:00Z',
		updated_at: '2026-12-16T00:00:00Z',
	};
}

test('assembles the curriculum contract only from the confirmed profile, approved memory and supplied existing challenge constraints', () => {
	const result = prepareSocratesCurriculumInput({ ...profile, memory_context_enabled: true }, [
		memory('existing_knowledge', 'Basic SQL'),
		memory('learning_interest', 'Data modeling'),
		memory('learning_method', 'Build projects'),
		memory('knowledge_gap', 'Transactions'),
	], ['Challenge dates are fixed', 'Challenge dates are fixed']);

	assert.deepEqual(result, {
		learningObjective: 'Learn databases',
		currentExperience: null,
		existingKnowledge: ['Basic SQL'],
		desiredOutcomes: ['Become a database engineer'],
		learningPreferences: ['Projects', 'Exercises', 'Build projects'],
		availableDailyMinutes: 30,
		preferredSessionMinutes: 15,
		desiredCurriculumDurationDays: 90,
		relevantKnowledgeGaps: ['Indexes', 'Transactions'],
		userApprovedInterests: ['SQL', 'Data modeling'],
		existingChallengeConstraints: ['Challenge dates are fixed'],
	});
});

test('does not use unconfirmed personal facts as curriculum inputs', () => {
	const result = prepareSocratesCurriculumInput({ ...profile, memory_context_enabled: true }, [
		{ ...memory('experience_level', 'Advanced'), confirmation_status: 'pending' },
	]);
	assert.equal(result.currentExperience, null);
});

test('excludes approved memories when the user has disabled memory context', () => {
	const result = prepareSocratesCurriculumInput(profile, [memory('experience_level', 'Advanced')]);
	assert.equal(result.currentExperience, null);
});
