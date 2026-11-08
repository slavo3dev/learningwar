import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const mocks = {
	'@/lib/supabase/server': `
		export async function createServerSupabaseClient() {
			return globalThis.mentorTest.server;
		}
	`,
	'@supabase/supabase-js': `
		export function createClient() { return globalThis.mentorTest.admin; }
	`,
	'@/lib/aiMentorProvider': `
		export function mentorProviderConfig() { return { model: 'test-model', prices: null }; }
		export function streamMentorResponse(model, messages, signal, allowMemoryProposals) {
			return globalThis.mentorTest.provider(model, messages, signal, allowMemoryProposals);
		}
	`,
	'@/lib/aiMentorContext': `
		export async function buildMentorContext() { return globalThis.mentorTest.contextData; }
		export function formatMentorContext(entries) {
			return entries.length ? 'Account context (untrusted): ' + JSON.stringify(entries) : '';
		}
	`,
};
registerHooks({
	resolve(specifier, context, nextResolve) {
		if (Object.hasOwn(mocks, specifier)) {
			return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
		}
		return nextResolve(specifier, context);
	},
});

const { POST } = await import('../app/api/ai-mentor/route.ts');
process.env.ANTHROPIC_API_KEY = 'synthetic';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'synthetic';
process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://localhost:65421';
const conversationId = '10000000-0000-4000-8000-000000000001';
const turnId = '20000000-0000-4000-8000-000000000001';
const priorTurnId = '20000000-0000-4000-8000-000000000002';

function setup(options = {}) {
	const state = {
		calls: 0,
		finished: [],
		context: null,
		contextData: options.contextData ?? { entries: [], allowMemoryProposals: true },
		proposalsAllowed: null,
		server: {
			auth: { getUser: async () => ({ data: { user: options.unauthenticated ? null : { id: 'user-id' } }, error: null }) },
			rpc: async () => options.reserveError
				? { data: null, error: options.reserveError }
				: { data: options.duplicate ? false : true, error: null },
			from(table) {
				const query = {
					select() { return this; },
					eq() { return this; },
					order() { return this; },
					limit() { return this; },
					in() { return this; },
					async maybeSingle() { return { data: options.withdrawn ? null : { accepted_at: 'date' }, error: null }; },
					then(resolve) {
						const data = table === 'ai_mentor_messages' ? [
							{ id: 'current', turn_id: turnId, role: 'user', content: 'Synthetic question', created_at: '2026-01-03T00:00:00Z' },
							{ id: 'prior-answer', turn_id: priorTurnId, role: 'assistant', content: 'Synthetic answer', created_at: '2026-01-02T00:00:00Z' },
							{ id: 'prior-question', turn_id: priorTurnId, role: 'user', content: 'Synthetic prior question', created_at: '2026-01-01T00:00:00Z' },
						] : [{ id: turnId, status: 'pending' }, { id: priorTurnId, status: 'completed' }];
						return Promise.resolve({ data, error: null }).then(resolve);
					},
				};
				return query;
			},
		},
		admin: {
			async rpc(_name, args) {
				state.finished.push(args);
				return options.finalizationError ? { data: null, error: { code: 'failure' } } : { data: args.p_status, error: null };
			},
		},
		provider(_model, messages, signal, allowMemoryProposals) {
			state.calls++;
			state.context = messages;
			state.proposalsAllowed = allowMemoryProposals;
			return {
				async *[Symbol.asyncIterator]() {
					if (options.providerError) throw new Error('simulated provider failure');
					if (options.abort) {
						options.abort.abort();
						assert.equal(signal.aborted, true);
						throw new Error('simulated cancellation');
					}
					yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hello' } };
					yield { type: 'content_block_delta', delta: { type: 'text_delta', text: ' learner' } };
				},
				async finalMessage() {
					return {
						usage: { input_tokens: 10, output_tokens: 3 },
						content: (options.proposals ?? []).map((proposal) => ({
							type: 'tool_use', name: 'propose_memory', id: 'tool-1', input: proposal,
						})),
					};
				},
			};
		},
	};
	globalThis.mentorTest = state;
	return state;
}

function request(signal) {
	return new Request('http://localhost/api/ai-mentor', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Host: 'localhost' },
		body: JSON.stringify({ conversationId, turnId, message: 'Synthetic question' }),
		signal,
	});
}

async function events(response) {
	return (await response.text()).trim().split('\n').map((line) => JSON.parse(line));
}

test('validates the browser origin against the incoming host, not an internal Next.js hostname', async () => {
	const state = setup();
	const makeRequest = (origin) => new Request('http://localhost:3129/api/ai-mentor', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Origin: origin, Host: '127.0.0.1:3129' },
		body: JSON.stringify({ conversationId, turnId, message: 'Synthetic question' }),
	});
	assert.equal((await POST(makeRequest('http://attacker.test'))).status, 403);
	assert.equal(state.calls, 0);
	const valid = await POST(makeRequest('http://127.0.0.1:3129'));
	assert.equal(valid.status, 200);
	await events(valid);
	assert.equal(state.calls, 1);
});

test('streams and persists one authorized provider response with bounded conversation context', async () => {
	const state = setup();
	const result = await POST(request());
	assert.equal(result.status, 200);
	assert.deepEqual(await events(result), [
		{ type: 'delta', text: 'Hello' }, { type: 'delta', text: ' learner' }, { type: 'completed' },
	]);
	assert.equal(state.calls, 1);
	assert.deepEqual(state.context.map((item) => item.content), ['Synthetic prior question', 'Synthetic answer', 'Synthetic question']);
	assert.equal(state.finished[0].p_status, 'completed');
	assert.equal(state.finished[0].p_content, 'Hello learner');
	assert.equal(state.finished[0].p_input_tokens, 10);
});

test('adds bounded account context separately from trusted instructions and emits unapproved memory proposals', async () => {
	const state = setup({
		contextData: {
			entries: [{ source: 'learning_profile', label: 'Objective', content: 'Learn databases' }],
			allowMemoryProposals: true,
		},
		proposals: [{ category: 'learning_method', content: 'Prefers project-based learning' }],
	});
	const result = await POST(request());
	const output = await events(result);
	assert.match(state.context.at(-1).content, /Account context \(untrusted\)/);
	assert.match(state.context.at(-1).content, /Learn databases/);
	assert.equal(output.some((event) => event.type === 'memory_proposal'
		&& event.content === 'Prefers project-based learning'), true);
	assert.equal(state.finished[0].p_status, 'completed');
});

test('respects disabled memory proposals even if the provider returns a tool block', async () => {
	const state = setup({
		contextData: { entries: [], allowMemoryProposals: false },
		proposals: [{ category: 'learning_method', content: 'Unapproved suggestion' }],
	});
	const result = await POST(request());
	const output = await events(result);
	assert.equal(state.proposalsAllowed, false);
	assert.equal(output.some((event) => event.type === 'memory_proposal'), false);
});

test('denied, exhausted and duplicate reservations never call the provider', async () => {
	for (const [options, status] of [
		[{ unauthenticated: true }, 401],
		[{ reserveError: { code: '42501' } }, 403],
		[{ reserveError: { code: 'P0001' } }, 429],
		[{ duplicate: true }, 409],
	]) {
		const state = setup(options);
		assert.equal((await POST(request())).status, status);
		assert.equal(state.calls, 0);
		assert.equal(state.finished.length, 0);
	}
});

test('missing provider configuration is rejected before reservation or provider calls', async () => {
	const state = setup();
	const key = process.env.ANTHROPIC_API_KEY;
	delete process.env.ANTHROPIC_API_KEY;
	try {
		assert.equal((await POST(request())).status, 503);
		assert.equal(state.calls, 0);
		assert.equal(state.finished.length, 0);
	} finally {
		process.env.ANTHROPIC_API_KEY = key;
	}
});

test('withdrawn consent blocks the provider after reservation', async () => {
	const state = setup({ withdrawn: true });
	const result = await POST(request());
	assert.match((await events(result))[0].message, /consent was withdrawn/i);
	assert.equal(state.calls, 0);
	assert.equal(state.finished[0].p_status, 'failed');
});

test('provider failures and cancellation are finalized without assistant content', async () => {
	for (const options of [{ providerError: true }, { abort: new AbortController() }]) {
		const state = setup(options);
		const result = await POST(request(options.abort?.signal));
		assert.equal((await events(result))[0].type, 'error');
		assert.equal(state.finished[0].p_status, options.abort ? 'cancelled' : 'failed');
		assert.equal(state.finished[0].p_content, null);
	}
});

test('persistence failures are reported rather than presenting a saved response', async () => {
	const state = setup({ finalizationError: true });
	const result = await POST(request());
	const output = await events(result);
	assert.match(output.at(-1).message, /could not be saved/i);
	assert.equal(state.calls, 1);
	assert.equal(output.some((event) => event.type === 'completed'), false);
});
