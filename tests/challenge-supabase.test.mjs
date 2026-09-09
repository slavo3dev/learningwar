import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';

const url = process.env.CHALLENGE_TEST_SUPABASE_URL;
const key = process.env.CHALLENGE_TEST_SUPABASE_ANON_KEY;
if (!url || !key || process.env.CHALLENGE_DISPOSABLE_INSTANCE !== 'yes') {
	throw new Error('Provide disposable local Supabase credentials and CHALLENGE_DISPOSABLE_INSTANCE=yes.');
}
const endpoint = new URL(url);
if (endpoint.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(endpoint.hostname)) {
	throw new Error('Challenge integration tests must only run against a disposable loopback Supabase instance.');
}

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier === 'next/cache') {
			return { url: 'data:text/javascript,export function revalidatePath() {}', shortCircuit: true };
		}
		if (specifier === '@/lib/supabase/server') {
			return { url: 'data:text/javascript,export async function createServerSupabaseClient() { return globalThis.challengeTestClient; }', shortCircuit: true };
		}
		if (specifier === '@/lib/challengeValidation') {
			return nextResolve(new URL('../lib/challengeValidation.ts', import.meta.url).href, context);
		}
		if (specifier === './challengeDomain' && context.parentURL?.endsWith('/lib/challengeValidation.ts')) {
			return nextResolve(new URL('../lib/challengeDomain.ts', import.meta.url).href, context);
		}
		return nextResolve(specifier, context);
	},
});

const actions = await import('../app/dashboard/challenges/actions.ts');

function client() {
	return createClient(url, key, {
		auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
	});
}

async function signedInClient() {
	const instance = client();
	const { data, error } = await instance.auth.signUp({
		email: `${randomUUID()}@example.test`,
		password: randomUUID(),
	});
	assert.ifError(error);
	assert.ok(data.session, 'Disposable project must allow immediately confirmed test signups');
	return instance;
}

test('real Supabase JWTs enforce challenge ownership and idempotent operations', async () => {
	const [owner, other] = await Promise.all([signedInClient(), signedInClient()]);
	const anonymous = client();
	const request = {
		name: 'Reading practice',
		description: '',
		objective: 'Read consistently',
		category: 'mind',
		start_date: '2024-03-08',
		duration_days: 9,
		timezone: 'America/New_York',
		goals: [{ name: 'Books', target_value: 2, unit: 'books' }],
		milestones: [{ name: 'Halfway', milestone_date: '2024-03-12', notes: '' }],
		routines: [{
			name: 'Read', category: 'mind', estimated_minutes: 30, required: true,
			start_date: '2024-03-08', end_date: '2024-03-16',
			frequency: 'weekly', weekdays: [0, 2], notes: '',
		}],
	};
	const creation = { p_idempotency_key: randomUUID(), p_payload: request };
	const [created, retried] = await Promise.all([
		owner.rpc('create_challenge', creation),
		owner.rpc('create_challenge', creation),
	]);
	assert.ifError(created.error);
	assert.ifError(retried.error);
	assert.equal(created.data, retried.data);
	const challengeId = created.data;

	const ownerChallenges = await owner.from('challenges').select('id').eq('id', challengeId);
	assert.ifError(ownerChallenges.error);
	assert.equal(ownerChallenges.data.length, 1);
	const otherChallenges = await other.from('challenges').select('id').eq('id', challengeId);
	assert.ifError(otherChallenges.error);
	assert.deepEqual(otherChallenges.data, []);
	assert.ok((await anonymous.from('challenges').select('id')).error);
	assert.ok((await anonymous.rpc('create_challenge', creation)).error);
	assert.ok((await owner.from('challenges').insert({
		name: 'Direct write', objective: 'Denied', category: 'mind',
		start_date: '2024-03-08', duration_days: 9, timezone: 'UTC',
	})).error);
	assert.ok((await owner.rpc('create_challenge', {
		...creation, p_payload: { ...request, name: 'Different payload' },
	})).error);

	const routines = await owner.from('challenge_routines').select('id').eq('challenge_id', challengeId);
	assert.ifError(routines.error);
	assert.equal(routines.data.length, 1);
	const routineId = routines.data[0].id;
	const generation = { p_routine_id: routineId, p_start_date: '2024-03-08', p_end_date: '2024-03-16' };
	assert.ok((await other.rpc('generate_challenge_tasks', generation)).error);
	const generated = await Promise.all([
		owner.rpc('generate_challenge_tasks', generation),
		owner.rpc('generate_challenge_tasks', generation),
	]);
	for (const result of generated) assert.ifError(result.error);
	assert.equal(generated[0].data + generated[1].data, 2);

	const tasks = await owner.from('challenge_tasks').select('id, occurrence_date, assigned_date, status').eq('challenge_id', challengeId).order('occurrence_date');
	assert.ifError(tasks.error);
	assert.deepEqual(tasks.data.map((task) => task.occurrence_date), ['2024-03-10', '2024-03-12']);
	const task = tasks.data[0];
	assert.ok((await other.rpc('set_challenge_status', {
		p_challenge_id: challengeId, p_idempotency_key: randomUUID(), p_status: 'active',
	})).error);
	const activated = await owner.rpc('set_challenge_status', {
		p_challenge_id: challengeId, p_idempotency_key: randomUUID(), p_status: 'active',
	});
	assert.ifError(activated.error);

	const completion = {
		p_task_id: task.id, p_idempotency_key: randomUUID(), p_status: 'completed',
		p_assigned_date: task.assigned_date, p_actual_minutes: 25,
	};
	assert.ok((await other.rpc('record_challenge_task', completion)).error);
	const [first, retry] = await Promise.all([
		owner.rpc('record_challenge_task', completion),
		owner.rpc('record_challenge_task', completion),
	]);
	assert.ifError(first.error);
	assert.ifError(retry.error);
	assert.equal(first.data.id, retry.data.id);
	const events = await owner.from('challenge_task_events').select('id').eq('task_id', task.id);
	assert.ifError(events.error);
	assert.equal(events.data.length, 1);
	const privateEvents = await other.from('challenge_task_events').select('id').eq('task_id', task.id);
	assert.ifError(privateEvents.error);
	assert.deepEqual(privateEvents.data, []);

	const actionRequest = { idempotencyKey: randomUUID(), payload: request };
	globalThis.challengeTestClient = anonymous;
	assert.ok((await actions.createChallenge(actionRequest)).error);
	globalThis.challengeTestClient = owner;
	assert.ok((await actions.createChallenge({
		...actionRequest,
		payload: { ...request, routines: [{ ...request.routines[0], weekdays: [0, 0] }] },
	})).error);
	const [actionCreated, actionRetried] = await Promise.all([
		actions.createChallenge(actionRequest), actions.createChallenge(actionRequest),
	]);
	assert.ok(actionCreated.challengeId);
	assert.equal(actionCreated.challengeId, actionRetried.challengeId);
	globalThis.challengeTestClient = anonymous;
	assert.ok((await actions.setChallengeStatus({
		challengeId: actionCreated.challengeId, idempotencyKey: randomUUID(), status: 'active',
	})).error);
	globalThis.challengeTestClient = other;
	assert.ok((await actions.setChallengeStatus({
		challengeId: actionCreated.challengeId, idempotencyKey: randomUUID(), status: 'active',
	})).error);
	globalThis.challengeTestClient = owner;
	const ownRoutines = await owner.from('challenge_routines').select('id').eq('challenge_id', actionCreated.challengeId);
	assert.ifError(ownRoutines.error);
	const schedule = { challengeId: actionCreated.challengeId, startDate: '2024-03-08', endDate: '2024-03-16' };
	globalThis.challengeTestClient = other;
	assert.ok((await actions.generateChallengeSchedule(schedule)).error);
	globalThis.challengeTestClient = anonymous;
	assert.ok((await actions.generateChallengeSchedule(schedule)).error);
	globalThis.challengeTestClient = owner;
	const generatedByAction = await Promise.all([
		actions.generateChallengeSchedule(schedule), actions.generateChallengeSchedule(schedule),
	]);
	assert.equal(generatedByAction[0].generated + generatedByAction[1].generated, 2);
	assert.equal((await actions.generateChallengeSchedule(schedule)).generated, 0);
	assert.ok((await actions.setChallengeStatus({
		challengeId: actionCreated.challengeId, idempotencyKey: randomUUID(), status: 'active',
	})).event);
	const actionTasks = await owner.from('challenge_tasks').select('id, assigned_date').eq('challenge_id', actionCreated.challengeId);
	assert.ifError(actionTasks.error);
	const update = {
		taskId: actionTasks.data[0].id, idempotencyKey: randomUUID(), status: 'skipped',
		assignedDate: actionTasks.data[0].assigned_date, actualMinutes: null,
	};
	globalThis.challengeTestClient = anonymous;
	assert.ok((await actions.recordChallengeTask(update)).error);
	globalThis.challengeTestClient = other;
	assert.ok((await actions.recordChallengeTask(update)).error);
	globalThis.challengeTestClient = owner;
	const [updated, repeated] = await Promise.all([
		actions.recordChallengeTask(update), actions.recordChallengeTask(update),
	]);
	assert.ok(updated.event);
	assert.equal(updated.event.id, repeated.event.id);
	assert.ok((await actions.recordChallengeTask({ ...update, status: 'completed' })).error);
	const actionEvents = await owner.from('challenge_task_events').select('id').eq('task_id', update.taskId);
	assert.ifError(actionEvents.error);
	assert.equal(actionEvents.data.length, 1);
});
