import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';

const url = process.env.ACADEMY_TEST_SUPABASE_URL;
const key = process.env.ACADEMY_TEST_SUPABASE_ANON_KEY;
const serviceKey = process.env.ACADEMY_TEST_SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key || process.env.ACADEMY_DISPOSABLE_INSTANCE !== 'yes') {
	throw new Error('Provide disposable local Supabase credentials and ACADEMY_DISPOSABLE_INSTANCE=yes.');
}
const endpoint = new URL(url);
if (endpoint.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(endpoint.hostname)) {
	throw new Error('AI mentor integration tests require a disposable loopback Supabase instance.');
}

function client() {
	return createClient(url, key, {
		auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
	});
}

async function createUser() {
	const instance = client();
	const { data, error } = await instance.auth.signUp({
		email: `${randomUUID()}@example.test`,
		password: randomUUID(),
	});
	assert.ifError(error);
	assert.ok(data.session, 'Disposable project must permit immediately confirmed test signups');
	return instance;
}

test('real JWTs enforce consent, isolation, duplicate requests and the per-user quota', async () => {
	const [first, second] = await Promise.all([createUser(), createUser()]);
	const anonymous = client();
	const conversation = randomUUID();
	const turn = randomUUID();
	let result = await anonymous.rpc('accept_ai_mentor_consent');
	assert.ok(result.error, 'anonymous requests must be denied');
	result = await first.rpc('create_ai_mentor_conversation', { p_id: conversation, p_title: 'Test' });
	assert.ifError(result.error);
	const args = { p_conversation_id: conversation, p_turn_id: turn, p_message: 'Synthetic test message' };
	result = await first.rpc('begin_ai_mentor_turn', args);
	assert.ok(result.error, 'consent must be required');
	result = await first.rpc('accept_ai_mentor_consent');
	assert.ifError(result.error);
	result = await first.rpc('begin_ai_mentor_turn', args);
	assert.ifError(result.error);
	assert.equal(result.data, true);
	result = await first.rpc('begin_ai_mentor_turn', args);
	assert.ifError(result.error);
	assert.equal(result.data, false);
	const otherMessages = await second.from('ai_mentor_messages').select('id');
	assert.ifError(otherMessages.error);
	assert.deepEqual(otherMessages.data, []);
	result = await second.rpc('accept_ai_mentor_consent');
	assert.ifError(result.error);
	result = await second.rpc('begin_ai_mentor_turn', { ...args, p_turn_id: randomUUID() });
	assert.ok(result.error, 'another user must not append to the conversation');
	result = await second.rpc('delete_ai_mentor_conversation', { p_id: conversation });
	assert.ifError(result.error);
	assert.equal(result.data, false);
	for (let i = 0; i < 19; i++) {
		result = await first.rpc('begin_ai_mentor_turn', { ...args, p_turn_id: randomUUID() });
		assert.ifError(result.error);
	}
	result = await first.rpc('begin_ai_mentor_turn', { ...args, p_turn_id: randomUUID() });
	assert.match(result.error?.message ?? '', /Daily mentor request limit reached/);
	result = await first.rpc('delete_ai_mentor_conversation', { p_id: conversation });
	assert.ifError(result.error);
	assert.equal(result.data, true);
	const deletedMessages = await first.from('ai_mentor_messages').select('id');
	assert.ifError(deletedMessages.error);
	assert.deepEqual(deletedMessages.data, []);
});

test('only the trusted service can persist an assistant response', async () => {
	assert.ok(serviceKey, 'Provide the disposable project service-role key.');
	const first = await createUser();
	const second = await createUser();
	const admin = createClient(url, serviceKey, {
		auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
	});
	const { data: { user }, error: userError } = await first.auth.getUser();
	assert.ifError(userError);
	assert.ok(user);
	const conversation = randomUUID();
	const turn = randomUUID();
	assert.ifError((await first.rpc('accept_ai_mentor_consent')).error);
	assert.ifError((await first.rpc('create_ai_mentor_conversation', { p_id: conversation, p_title: 'Synthetic' })).error);
	assert.ifError((await first.rpc('begin_ai_mentor_turn', {
		p_conversation_id: conversation, p_turn_id: turn, p_message: 'Synthetic question',
	})).error);
	const args = {
		p_user_id: user.id, p_turn_id: turn, p_status: 'completed', p_content: 'Synthetic answer',
		p_model: 'test-model', p_input_tokens: 4, p_output_tokens: 2, p_latency_ms: 20, p_estimated_cost_usd: null,
	};
	assert.ok((await first.rpc('finish_ai_mentor_turn', args)).error, 'ordinary JWT must not finalize');
	assert.ok((await second.rpc('finish_ai_mentor_turn', args)).error, 'another JWT must not finalize');
	let result = await admin.rpc('finish_ai_mentor_turn', args);
	assert.ifError(result.error);
	assert.equal(result.data, 'completed');
	result = await admin.rpc('finish_ai_mentor_turn', { ...args, p_content: 'Changed answer' });
	assert.ifError(result.error);
	assert.equal(result.data, 'completed');
	const messages = await first.from('ai_mentor_messages').select('role,content').eq('conversation_id', conversation);
	assert.ifError(messages.error);
	assert.deepEqual(messages.data.filter((message) => message.role === 'assistant').map((message) => message.content), ['Synthetic answer']);
	const other = await second.from('ai_mentor_messages').select('id');
	assert.ifError(other.error);
	assert.deepEqual(other.data, []);
	const quota = await first.rpc('get_ai_mentor_quota');
	assert.ifError(quota.error);
	assert.equal(quota.data[0].remaining, 19);
});

test('real JWTs enforce Phase 03B ownership, idempotency, write restrictions and quota preservation', async () => {
	const [first, second] = await Promise.all([createUser(), createUser()]);
	const requestId = randomUUID();
	const memoryId = randomUUID();
	const memoryArgs = {
		p_request_id: requestId,
		p_action: 'memory_create',
		p_payload: {
			id: memoryId,
			category: 'learning_method',
			content: 'Prefers project-based learning',
			source_conversation_id: null,
		},
	};
	const before = await first.rpc('get_ai_mentor_quota');
	assert.ifError(before.error);
	let result = await first.rpc('manage_ai_mentor_data', memoryArgs);
	assert.ifError(result.error);
	const retry = await first.rpc('manage_ai_mentor_data', memoryArgs);
	assert.ifError(retry.error);
	assert.deepEqual(retry.data, result.data);
	result = await first.rpc('manage_ai_mentor_data', {
		...memoryArgs,
		p_payload: { ...memoryArgs.p_payload, content: 'Changed request payload' },
	});
	assert.ok(result.error, 'reusing a request ID with another payload must be rejected');
	const ownMemories = await first.from('ai_mentor_memories').select('id,content');
	assert.ifError(ownMemories.error);
	assert.deepEqual(ownMemories.data, [{ id: memoryId, content: 'Prefers project-based learning' }]);
	const privateMemories = await second.from('ai_mentor_memories').select('id');
	assert.ifError(privateMemories.error);
	assert.deepEqual(privateMemories.data, []);
	assert.ok((await second.from('ai_mentor_memories').insert({
		id: randomUUID(), user_id: (await second.auth.getUser()).data.user.id,
		category: 'preference', content: 'Direct write',
	})).error, 'ordinary users cannot write memory rows directly');

	const profileResult = await first.rpc('manage_ai_mentor_data', {
		p_request_id: randomUUID(),
		p_action: 'profile_save',
		p_payload: {
			primary_objective: 'Learn SQL', experience_level: 'beginner',
			learning_interests: ['Databases'], preferred_methods: ['Projects'],
			daily_available_minutes: 30, preferred_session_minutes: 15,
			professional_ambitions: '', knowledge_gaps: '', preferred_formats: ['Exercises'],
			learning_constraints: '', desired_curriculum_duration_days: 90,
			memory_context_enabled: true, memory_proposals_enabled: false,
		},
	});
	assert.ifError(profileResult.error);
	const otherProfile = await second.from('ai_mentor_learning_profiles').select('user_id');
	assert.ifError(otherProfile.error);
	assert.deepEqual(otherProfile.data, []);
	const { data: { user: secondUser } } = await second.auth.getUser();
	assert.ok(secondUser);
	assert.ok((await second.from('ai_mentor_learning_profiles').insert({
		user_id: secondUser.id,
	})).error, 'ordinary users cannot write learning profile rows directly');

	const thoughtId = randomUUID();
	const thoughtResult = await first.rpc('manage_ai_mentor_data', {
		p_request_id: randomUUID(),
		p_action: 'thought_create',
		p_payload: {
			id: thoughtId, title: 'Private question', category: 'question',
			content: 'How do SQL indexes work?', tags: ['sql'],
			source_conversation_id: null, challenge_id: null, allow_context: false,
		},
	});
	assert.ifError(thoughtResult.error);
	const otherThoughts = await second.from('ai_mentor_thoughts').select('id');
	assert.ifError(otherThoughts.error);
	assert.deepEqual(otherThoughts.data, []);
	assert.ok((await second.from('ai_mentor_thoughts').insert({
		id: randomUUID(), user_id: secondUser.id, title: 'Direct', category: 'thought', content: 'Direct write',
	})).error, 'ordinary users cannot write notebook rows directly');

	const after = await first.rpc('get_ai_mentor_quota');
	assert.ifError(after.error);
	assert.equal(after.data[0].used, before.data[0].used, 'memory and notebook operations must not reserve provider usage');
});
