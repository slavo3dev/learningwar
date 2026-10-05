import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { test } from 'node:test';

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier === '@/lib/academyEnvironments') {
			return { url: pathToFileURL(resolve('lib/academyEnvironments.ts')).href, shortCircuit: true };
		}
		if (specifier === '@/lib') {
			return { url: 'data:text/javascript,export const createServerSupabaseClient = () => globalThis.testSupabase;', shortCircuit: true };
		}
		if (specifier === 'next/cache') {
			return { url: 'data:text/javascript,export const revalidatePath = (...args) => globalThis.testRevalidate(...args);', shortCircuit: true };
		}
		return nextResolve(specifier, context);
	},
});

const { academyEnvironments, getAvailableAcademyEnvironment } = await import('../lib/academyEnvironments.ts');
const { saveAcademyEnvironment } = await import('../app/dashboard/settings/actions.ts');

function luminance(hex) {
	const values = hex.match(/[a-f\d]{2}/gi).map((part) => {
		const channel = parseInt(part, 16) / 255;
		return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
	});
	return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}

function contrast(a, b) {
	const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (values[0] + 0.05) / (values[1] + 0.05);
}

test('all six environments can be selected and invalid identifiers are rejected', () => {
	assert.equal(academyEnvironments.length, 6);
	for (const environment of academyEnvironments) {
		assert.equal(getAvailableAcademyEnvironment(environment.id)?.name, environment.name);
	}
	assert.equal(getAvailableAcademyEnvironment('unrecognized'), undefined);
});

test('available palettes meet normal-text contrast on their main surfaces', () => {
	for (const { id, palette } of academyEnvironments) {
		for (const surface of ['--academy-background', '--academy-surface', '--academy-surface-muted', '--academy-sidebar']) {
			for (const foreground of ['--academy-text', '--academy-muted', '--academy-accent', '--academy-error', '--academy-success', '--academy-warning']) {
				assert.ok(contrast(palette[foreground], palette[surface]) >= 4.5, `${id}: ${foreground} on ${surface}`);
			}
			assert.ok(contrast(palette['--academy-focus'], palette[surface]) >= 3, `${id}: focus on ${surface}`);
		}
		for (const button of ['--academy-accent', '--academy-accent-hover']) {
			assert.ok(contrast(palette['--academy-on-accent'], palette[button]) >= 4.5, `${id}: button text on ${button}`);
		}
		for (const status of ['error', 'success', 'warning']) {
			assert.ok(contrast(palette[`--academy-${status}`], palette[`--academy-${status}-surface`]) >= 4.5, `${id}: ${status} on status surface`);
			for (const foreground of ['text', 'muted']) {
				assert.ok(contrast(palette[`--academy-${foreground}`], palette[`--academy-${status}-surface`]) >= 4.5, `${id}: ${foreground} on ${status} surface`);
			}
		}
		assert.ok(contrast(palette['--academy-on-error'], palette['--academy-error']) >= 4.5, `${id}: error button text`);
	}
});

test('appearance changes require an available environment and a signed-in user', async () => {
	let updates = 0;
	globalThis.testSupabase = { auth: {
		getUser: async () => ({ data: { user: null }, error: null }),
		updateUser: async () => { updates++; return { error: null }; },
	} };
	globalThis.testRevalidate = () => {};
	assert.match((await saveAcademyEnvironment('not-a-theme')).error, /available/);
	assert.match((await saveAcademyEnvironment('aegean-academy')).error, /sign in/);
	assert.equal(updates, 0);
});

test('appearance is saved to the current account and errors are reported', async () => {
	const writes = [];
	const revalidated = [];
	globalThis.testSupabase = { auth: {
		getUser: async () => ({ data: { user: { id: 'current-user' } }, error: null }),
		updateUser: async (value) => { writes.push(value); return { error: null }; },
	} };
	globalThis.testRevalidate = (...args) => revalidated.push(args);
	assert.deepEqual(await saveAcademyEnvironment('imperial-rome'), { success: true });
	assert.deepEqual(writes, [{ data: { academy_environment: 'imperial-rome' } }]);
	assert.deepEqual(revalidated, [['/dashboard', 'layout']]);

	globalThis.testSupabase.auth.updateUser = async () => ({ error: { message: 'write failed' } });
	const originalError = console.error;
	console.error = () => {};
	try {
		assert.match((await saveAcademyEnvironment('aegean-academy')).error, /Unable to save/);
	} finally {
		console.error = originalError;
	}
});

test('repeating a choice leaves the same preference and does not change another account', async () => {
	let signedInUser = 'user-a';
	const preferences = new Map([
		['user-a', 'athenian-marble'],
		['user-b', 'imperial-rome'],
	]);
	globalThis.testSupabase = { auth: {
		getUser: async () => ({ data: { user: { id: signedInUser } }, error: null }),
		updateUser: async ({ data }) => {
			preferences.set(signedInUser, data.academy_environment);
			return { error: null };
		},
	} };
	globalThis.testRevalidate = () => {};
	await saveAcademyEnvironment('aegean-academy');
	await saveAcademyEnvironment('aegean-academy');
	assert.equal(preferences.get('user-a'), 'aegean-academy');
	assert.equal(preferences.get('user-b'), 'imperial-rome');
	signedInUser = 'user-b';
	await saveAcademyEnvironment('athenian-marble');
	assert.equal(preferences.get('user-a'), 'aegean-academy');
	assert.equal(preferences.get('user-b'), 'athenian-marble');
});
