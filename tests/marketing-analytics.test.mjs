import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier === '@/lib/analyticsConsent') {
			return { url: pathToFileURL(resolve('lib/analyticsConsent.ts')).href, shortCircuit: true };
		}
		return nextResolve(specifier, context);
	},
});

const { getAnalyticsConsent, saveAnalyticsConsent } = await import('../lib/analyticsConsent.ts');
const { trackMarketingEvent, trackApplicationEvent, sanitizeAnalyticsPath } = await import('../lib/marketingAnalytics.ts');

function browser(pathname = '/') {
	const values = new Map();
	const target = new EventTarget();
	globalThis.window = Object.assign(target, {
		location: { pathname },
		localStorage: {
			getItem: (key) => values.get(key) ?? null,
			setItem: (key, value) => values.set(key, value),
		},
	});
	return window;
}

test('no events are queued before consent or after rejection', () => {
	const page = browser();
	trackMarketingEvent({ event: 'primary_cta_click', placement: 'header' });
	assert.equal(page.dataLayer, undefined);
	assert.equal(saveAnalyticsConsent('denied'), true);
	page.dataLayer = [];
	trackMarketingEvent({ event: 'registration_conversion', outcome: 'confirmation_pending' });
	assert.deepEqual(page.dataLayer, []);
});

test('only consented public-page events reach the data layer', () => {
	const page = browser('/auth/sign-up');
	assert.equal(saveAnalyticsConsent('granted'), true);
	page.dataLayer = [];
	trackMarketingEvent({ event: 'registration_conversion', outcome: 'confirmation_pending' });
	assert.deepEqual(page.dataLayer, [{ event: 'registration_conversion', outcome: 'confirmation_pending' }]);
	page.location.pathname = '/dashboard';
	trackMarketingEvent({ event: 'primary_cta_click', placement: 'header' });
	assert.equal(page.dataLayer.length, 1);
	page.location.pathname = '/';
	saveAnalyticsConsent('denied');
	trackMarketingEvent({ event: 'primary_cta_click', placement: 'header' });
	assert.equal(page.dataLayer.length, 1);
});

test('unavailable storage is reported and cannot grant consent', () => {
	const page = browser();
	const originalError = console.error;
	const errors = [];
	console.error = (...args) => errors.push(args);
	try {
		page.localStorage.getItem = () => { throw new Error('blocked'); };
		page.localStorage.setItem = () => { throw new Error('blocked'); };
		assert.equal(getAnalyticsConsent(), 'unavailable');
		assert.equal(saveAnalyticsConsent('granted'), false);
		page.dataLayer = [];
		trackMarketingEvent({ event: 'primary_cta_click', placement: 'header' });
		assert.deepEqual(page.dataLayer, []);
		assert.ok(errors.length >= 2);
	} finally {
		console.error = originalError;
	}
});

test('private application events remain blocked even with consent and a data layer', () => {
	const page = browser('/dashboard/challenges/private-id');
	saveAnalyticsConsent('granted');
	page.dataLayer = [];
	trackApplicationEvent({ event: 'challenge_created' });
	trackApplicationEvent({ event: 'application_page_view', page_path: '/dashboard/challenges/[id]' });
	assert.deepEqual(page.dataLayer, []);
});

test('page paths use known route patterns and strip query strings and fragments', () => {
	assert.equal(sanitizeAnalyticsPath('/dashboard/calendar?email=private#section'), '/dashboard/calendar');
	assert.equal(sanitizeAnalyticsPath('/dashboard/settings'), '/dashboard/settings');
	assert.equal(sanitizeAnalyticsPath('/dashboard/challenges/new'), '/dashboard/challenges/new');
	assert.equal(sanitizeAnalyticsPath('/dashboard/challenges/secret-id?token=secret'), '/dashboard/challenges/[id]');
	assert.equal(sanitizeAnalyticsPath('/dashboard/inbox/secret-id'), '/dashboard/inbox/[studentId]');
	assert.equal(sanitizeAnalyticsPath('/dashboard/challenges/secret-id/unknown'), null);
	assert.equal(sanitizeAnalyticsPath('/auth/callback?token=secret'), null);
	assert.equal(sanitizeAnalyticsPath('/unknown/private'), null);
});

test('the service worker does not cache third-party analytics scripts', async () => {
	const listeners = {};
	const self = {
		location: { origin: 'https://learningwar.example' },
		addEventListener: (name, callback) => { listeners[name] = callback; },
	};
	runInNewContext(await readFile('public/sw.js', 'utf8'), { self, URL });
	let intercepted = false;
	listeners.fetch({
		request: { method: 'GET', url: 'https://www.googletagmanager.com/gtm.js?id=GTM-example' },
		respondWith: () => { intercepted = true; },
	});
	assert.equal(intercepted, false);
});
