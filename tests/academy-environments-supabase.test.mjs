import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';

const url = process.env.ACADEMY_TEST_SUPABASE_URL;
const key = process.env.ACADEMY_TEST_SUPABASE_ANON_KEY;
if (!url || !key || process.env.ACADEMY_DISPOSABLE_INSTANCE !== 'yes') {
	throw new Error('Provide disposable local Supabase credentials and ACADEMY_DISPOSABLE_INSTANCE=yes.');
}
const endpoint = new URL(url);
if (endpoint.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(endpoint.hostname)) {
	throw new Error('Appearance integration tests require a disposable loopback Supabase instance.');
}

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier === '@/lib/academyEnvironments') {
			return { url: pathToFileURL(resolve('lib/academyEnvironments.ts')).href, shortCircuit: true };
		}
		if (specifier === '@/lib') {
			return { url: 'data:text/javascript,export const createServerSupabaseClient = () => globalThis.academyTestClient;', shortCircuit: true };
		}
		if (specifier === 'next/cache') {
			return { url: 'data:text/javascript,export const revalidatePath = () => {};', shortCircuit: true };
		}
		return nextResolve(specifier, context);
	},
});

const { saveAcademyEnvironment } = await import('../app/dashboard/settings/actions.ts');

function client() {
	return createClient(url, key, {
		auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
	});
}

async function createUser() {
	const instance = client();
	const email = `${randomUUID()}@example.test`;
	const password = randomUUID();
	const { data, error } = await instance.auth.signUp({
		email, password, options: { data: { display_marker: 'keep' } },
	});
	assert.ifError(error);
	assert.ok(data.session, 'Disposable project must permit immediately confirmed test signups');
	return { instance, email, password };
}

test('real Supabase accounts persist their own appearance without overwriting existing metadata', async () => {
	const [first, second] = await Promise.all([createUser(), createUser()]);
	globalThis.academyTestClient = client();
	assert.match((await saveAcademyEnvironment('aegean-academy')).error, /sign in/);
	globalThis.academyTestClient = first.instance;
	assert.deepEqual(await saveAcademyEnvironment('aegean-academy'), { success: true });
	assert.deepEqual(await saveAcademyEnvironment('aegean-academy'), { success: true });
	const other = await second.instance.auth.getUser();
	assert.ifError(other.error);
	assert.equal(other.data.user.user_metadata.academy_environment, undefined);
	assert.equal(other.data.user.user_metadata.display_marker, 'keep');
	const { error: signOutError } = await first.instance.auth.signOut();
	assert.ifError(signOutError);
	const fresh = client();
	const signedIn = await fresh.auth.signInWithPassword({ email: first.email, password: first.password });
	assert.ifError(signedIn.error);
	assert.equal(signedIn.data.user.user_metadata.academy_environment, 'aegean-academy');
	assert.equal(signedIn.data.user.user_metadata.display_marker, 'keep');
});
