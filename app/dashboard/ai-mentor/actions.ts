'use server';

import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { AI_MENTOR_PAGE_SIZE } from '@/lib/aiMentor';
import type { MentorDatabase } from '@/types/ai-mentor-database';

const uuid = z.uuid();

async function authenticatedClient() {
	const supabase = await createServerSupabaseClient<MentorDatabase>();
	const { data: { user }, error } = await supabase.auth.getUser();
	if (error || !user) return { ok: false, error: 'Please sign in to use the AI Mentor.' } as const;
	return { ok: true, supabase, user } as const;
}

function failure(operation: string, code: string) {
	console.error('AI Mentor operation failed', { operation, code });
	return { error: 'Unable to access the AI Mentor. Please try again or check its database setup.' } as const;
}

export async function readMentor(conversationId?: string) {
	if (conversationId && !uuid.safeParse(conversationId).success) return { error: 'Invalid conversation.' };
	const access = await authenticatedClient();
	if (!access.ok) return { error: access.error };
	const { supabase } = access;
	const [consent, conversations, quota] = await Promise.all([
		supabase.from('ai_mentor_consents').select('accepted_at').maybeSingle(),
		supabase.from('ai_mentor_conversations').select('id, user_id, title, created_at, updated_at')
			.order('updated_at', { ascending: false }).limit(200),
		supabase.rpc('get_ai_mentor_quota'),
	]);
	if (consent.error) return failure('consent-read', consent.error.code);
	if (conversations.error) return failure('conversation-list', conversations.error.code);
	if (quota.error || !quota.data?.[0]) return failure('quota', quota.error?.code ?? 'EMPTY');
	const selected = conversationId ?? conversations.data[0]?.id;
	if (conversationId && !conversations.data.some((item) => item.id === conversationId)) {
		return { error: 'Conversation not found.' };
	}
	const messages = selected ? await readMessages(selected, 0) : { messages: [], hasMore: false };
	if ('error' in messages) return { error: messages.error };
	return {
		consented: !!consent.data,
		conversations: conversations.data,
		conversationsLimited: conversations.data.length === 200,
		quota: quota.data[0],
		selected: selected ?? null,
		messages: messages.messages,
		hasMore: messages.hasMore,
	};
}

export async function readMessages(conversationId: string, offset: number) {
	if (!uuid.safeParse(conversationId).success || !Number.isSafeInteger(offset) || offset < 0 || offset > 10000) {
		return { error: 'Invalid conversation or page.' };
	}
	const access = await authenticatedClient();
	if (!access.ok) return { error: access.error };
	const owner = await access.supabase.from('ai_mentor_conversations').select('id')
		.eq('id', conversationId).maybeSingle();
	if (owner.error) return failure('conversation-read', owner.error.code);
	if (!owner.data) return { error: 'Conversation not found.' };
	const { data, error } = await access.supabase.from('ai_mentor_messages')
		.select('id, conversation_id, user_id, turn_id, role, content, created_at')
		.eq('conversation_id', conversationId)
		.order('created_at', { ascending: false })
		.order('id', { ascending: false })
		.range(offset, offset + AI_MENTOR_PAGE_SIZE);
	if (error) return failure('message-read', error.code);
	const page = data.slice(0, AI_MENTOR_PAGE_SIZE);
	if (page.length === 0) return { messages: [], hasMore: false };
	const turnIds = [...new Set(page.map((message) => message.turn_id))];
	const turns = await access.supabase.from('ai_mentor_turns').select('id, status').in('id', turnIds);
	if (turns.error) return failure('turn-read', turns.error.code);
	const statuses = new Map(turns.data.map((turn) => [turn.id, turn.status]));
	if (turnIds.some((id) => !statuses.has(id))) return failure('turn-read', 'MISSING');
	return {
		messages: page.reverse().map((message) => ({ ...message, turnStatus: statuses.get(message.turn_id) })),
		hasMore: data.length > AI_MENTOR_PAGE_SIZE,
	};
}

export async function setMentorConsent(accepted: boolean) {
	if (typeof accepted !== 'boolean') return { error: 'Invalid consent choice.' };
	const access = await authenticatedClient();
	if (!access.ok) return { error: access.error };
	const { error } = accepted
		? await access.supabase.rpc('accept_ai_mentor_consent')
		: await access.supabase.rpc('revoke_ai_mentor_consent');
	return error ? failure('consent-update', error.code) : { success: true };
}

export async function createMentorConversation(id: string) {
	if (!uuid.safeParse(id).success) return { error: 'Invalid conversation.' };
	const access = await authenticatedClient();
	if (!access.ok) return { error: access.error };
	const { error } = await access.supabase.rpc('create_ai_mentor_conversation', { p_id: id, p_title: 'New conversation' });
	return error ? failure('conversation-create', error.code) : { success: true };
}

export async function renameMentorConversation(id: string, title: string) {
	const parsed = z.object({ id: uuid, title: z.string().trim().min(1).max(120) }).safeParse({ id, title });
	if (!parsed.success) return { error: 'Enter a title between 1 and 120 characters.' };
	const access = await authenticatedClient();
	if (!access.ok) return { error: access.error };
	const { error } = await access.supabase.rpc('rename_ai_mentor_conversation', {
		p_id: parsed.data.id, p_title: parsed.data.title,
	});
	return error ? failure('conversation-rename', error.code) : { success: true };
}

export async function deleteMentorConversation(id: string) {
	if (!uuid.safeParse(id).success) return { error: 'Invalid conversation.' };
	const access = await authenticatedClient();
	if (!access.ok) return { error: access.error };
	const { data, error } = await access.supabase.rpc('delete_ai_mentor_conversation', { p_id: id });
	if (error) return failure('conversation-delete', error.code);
	if (!data) return { error: 'Conversation not found.' };
	return { success: true };
}
