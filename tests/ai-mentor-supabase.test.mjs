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
