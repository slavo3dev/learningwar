'use server';

import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type {
	LearningProfile,
	Json,
	MentorDatabase,
	MentorMemory,
	MentorMemoryCategory,
	MentorThought,
	MentorThoughtCategory,
} from '@/types/ai-mentor-database';
import type { Database as ChallengeDatabase } from '@/types/challenge-database';

const uuid = z.uuid();
const memoryCategory = z.enum([
	'personal_objective', 'professional_objective', 'learning_interest', 'existing_knowledge',
	'experience_level', 'learning_method', 'availability', 'learning_constraint',
	'important_decision', 'knowledge_gap', 'long_term_ambition', 'preference',
]);
const thoughtCategory = z.enum([
	'thought', 'question', 'idea', 'discovery', 'learning_interest',
	'knowledge_gap', 'project_idea', 'reflection', 'future_topic', 'other',
]);
const textList = z.array(z.string().trim().min(1).max(100)).max(20);

async function authenticatedClient() {
	const supabase = await createServerSupabaseClient<MentorDatabase>();
	const { data: { user }, error } = await supabase.auth.getUser();
	if (error || !user) return { ok: false as const };
	return { ok: true as const, supabase, user };
}

function failure(operation: string, code: string) {
	console.error('AI Mentor learning data operation failed', { operation, code });
	return { error: 'Unable to save or load your learning data. Please try again.' } as const;
}

async function mutate(requestId: string, action: string, payload: Json) {
	if (!uuid.safeParse(requestId).success) return { error: 'Invalid request.' } as const;
	const access = await authenticatedClient();
	if (!access.ok) return { error: 'Please sign in to use the AI Mentor.' } as const;
	const { data, error } = await access.supabase.rpc('manage_ai_mentor_data', {
		p_request_id: requestId,
		p_action: action,
		p_payload: payload,
	});
	if (error) return failure(action, error.code);
	return { success: true as const, data };
}

export async function readMentorLearning() {
	const access = await authenticatedClient();
	if (!access.ok) return { error: 'Please sign in to use the AI Mentor.' } as const;
	const [profile, memories, thoughts] = await Promise.all([
		access.supabase.from('ai_mentor_learning_profiles').select('*').maybeSingle(),
		access.supabase.from('ai_mentor_memories').select('*').order('updated_at', { ascending: false }).limit(50),
		access.supabase.from('ai_mentor_thoughts').select('*').order('updated_at', { ascending: false }).limit(50),
	]);
	if (profile.error) return failure('profile-read', profile.error.code);
	if (memories.error) return failure('memory-list', memories.error.code);
	if (thoughts.error) return failure('thought-list', thoughts.error.code);
	return {
		profile: profile.data as LearningProfile | null,
		memories: memories.data as MentorMemory[],
		thoughts: thoughts.data as MentorThought[],
		memoriesHaveMore: memories.data.length === 50,
		thoughtsHaveMore: thoughts.data.length === 50,
	};
}

export async function readMentorLinkOptions() {
	const access = await authenticatedClient();
	if (!access.ok) return { error: 'Please sign in to use the AI Mentor.' } as const;
	const challengeClient = await createServerSupabaseClient<ChallengeDatabase>();
	const [conversations, challenges] = await Promise.all([
		access.supabase.from('ai_mentor_conversations').select('id, title')
			.order('updated_at', { ascending: false }).limit(100),
		challengeClient.from('challenges').select('id, name')
			.eq('user_id', access.user.id).order('updated_at', { ascending: false }).limit(100),
	]);
	if (conversations.error) return failure('conversation-options', conversations.error.code);
	if (challenges.error) return failure('challenge-options', challenges.error.code);
	return { conversations: conversations.data, challenges: challenges.data };
}

export async function readMentorMemories({
	offset,
	category,
	search,
}: {
	offset: number;
	category: MentorMemoryCategory | 'all';
	search: string;
}) {
	if (!Number.isSafeInteger(offset) || offset < 0 || offset > 5000
		|| (category !== 'all' && !memoryCategory.safeParse(category).success)
		|| typeof search !== 'string' || search.length > 100) return { error: 'Invalid memory filter.' };
	const access = await authenticatedClient();
	if (!access.ok) return { error: 'Please sign in to use the AI Mentor.' };
	let query = access.supabase.from('ai_mentor_memories').select('*')
		.order('updated_at', { ascending: false }).range(offset, offset + 50);
	if (category !== 'all') query = query.eq('category', category);
	if (search.trim()) query = query.ilike('content', `%${search.trim()}%`);
	const { data, error } = await query;
	if (error) return failure('memory-search', error.code);
	return { memories: data.slice(0, 50) as MentorMemory[], hasMore: data.length > 50 };
}

export async function readMentorThoughts({
	offset,
	category,
	search,
}: {
	offset: number;
	category: MentorThoughtCategory | 'all';
	search: string;
}) {
	if (!Number.isSafeInteger(offset) || offset < 0 || offset > 5000
		|| (category !== 'all' && !thoughtCategory.safeParse(category).success)
		|| typeof search !== 'string' || search.length > 100) return { error: 'Invalid notebook filter.' };
	const access = await authenticatedClient();
	if (!access.ok) return { error: 'Please sign in to use the AI Mentor.' };
	const query = () => {
		let result = access.supabase.from('ai_mentor_thoughts').select('*')
			.order('updated_at', { ascending: false }).range(offset, offset + 50);
		if (category !== 'all') result = result.eq('category', category);
		return result;
	};
	if (!search.trim()) {
		const { data, error } = await query();
		if (error) return failure('thought-search', error.code);
		return { thoughts: data.slice(0, 50) as MentorThought[], hasMore: data.length > 50 };
	}
	const pattern = `%${search.trim()}%`;
	const [byTitle, byContent] = await Promise.all([
		query().ilike('title', pattern),
		query().ilike('content', pattern),
	]);
	if (byTitle.error) return failure('thought-search-title', byTitle.error.code);
	if (byContent.error) return failure('thought-search-content', byContent.error.code);
	const distinct = new Map([...byTitle.data, ...byContent.data].map((item) => [item.id, item]));
	const result = [...distinct.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
	return { thoughts: result.slice(0, 50) as MentorThought[], hasMore: byTitle.data.length > 50 || byContent.data.length > 50 || result.length > 50 };
}

const memoryInput = z.object({
	category: memoryCategory,
	content: z.string().trim().min(1).max(1000),
	sourceConversationId: uuid.nullable(),
});

export async function saveMentorMemory(
	requestId: string,
	id: string,
	mode: 'memory_create' | 'memory_update',
	input: z.infer<typeof memoryInput>,
) {
	const parsed = z.object({ id: uuid, mode: z.enum(['memory_create', 'memory_update']), input: memoryInput })
		.safeParse({ id, mode, input });
	if (!parsed.success) return { error: 'Check the memory details and try again.' };
	return mutate(requestId, parsed.data.mode, {
		id: parsed.data.id,
		category: parsed.data.input.category,
		content: parsed.data.input.content,
		source_conversation_id: parsed.data.input.sourceConversationId,
	});
}

export async function deleteMentorMemory(requestId: string, id: string) {
	if (!uuid.safeParse(id).success) return { error: 'Invalid memory.' };
	return mutate(requestId, 'memory_delete', { id });
}

export async function clearMentorMemories(requestId: string) {
	return mutate(requestId, 'memory_clear', {});
}

const profileInput = z.object({
	primary_objective: z.string().trim().max(1000),
	experience_level: z.enum(['', 'beginner', 'intermediate', 'advanced']),
	learning_interests: textList,
	preferred_methods: textList,
	daily_available_minutes: z.number().int().min(0).max(1440).nullable(),
	preferred_session_minutes: z.number().int().min(1).max(1440).nullable(),
	professional_ambitions: z.string().trim().max(2000),
	knowledge_gaps: z.string().trim().max(2000),
	preferred_formats: textList,
	learning_constraints: z.string().trim().max(2000),
	desired_curriculum_duration_days: z.number().int().min(1).max(3650).nullable(),
	memory_context_enabled: z.boolean(),
	memory_proposals_enabled: z.boolean(),
});

export async function saveMentorLearningProfile(requestId: string, input: z.infer<typeof profileInput>) {
	const parsed = profileInput.safeParse(input);
	if (!parsed.success) return { error: 'Check the learning profile details and try again.' };
	const result = await mutate(requestId, 'profile_save', {
		...parsed.data,
		experience_level: parsed.data.experience_level || null,
	});
	if ('error' in result) return result;
	const access = await authenticatedClient();
	if (!access.ok) return { error: 'Please sign in to use the AI Mentor.' };
	const { data, error } = await access.supabase.from('ai_mentor_learning_profiles').select('*').maybeSingle();
	if (error) return failure('profile-refresh', error.code);
	return { success: true as const, profile: data as LearningProfile | null };
}

const thoughtInput = z.object({
	title: z.string().trim().min(1).max(160),
	category: thoughtCategory,
	content: z.string().trim().min(1).max(10000),
	tags: z.array(z.string().trim().min(1).max(40)).max(10),
	sourceConversationId: uuid.nullable(),
	challengeId: uuid.nullable(),
	allowContext: z.boolean(),
});

export async function saveMentorThought(
	requestId: string,
	id: string,
	mode: 'thought_create' | 'thought_update',
	input: z.infer<typeof thoughtInput>,
) {
	const parsed = z.object({ id: uuid, mode: z.enum(['thought_create', 'thought_update']), input: thoughtInput })
		.safeParse({ id, mode, input });
	if (!parsed.success) return { error: 'Check the notebook entry and try again.' };
	return mutate(requestId, parsed.data.mode, {
		id: parsed.data.id,
		title: parsed.data.input.title,
		category: parsed.data.input.category,
		content: parsed.data.input.content,
		tags: parsed.data.input.tags,
		source_conversation_id: parsed.data.input.sourceConversationId,
		challenge_id: parsed.data.input.challengeId,
		allow_context: parsed.data.input.allowContext,
	});
}

export async function deleteMentorThought(requestId: string, id: string) {
	if (!uuid.safeParse(id).success) return { error: 'Invalid notebook entry.' };
	return mutate(requestId, 'thought_delete', { id });
}
