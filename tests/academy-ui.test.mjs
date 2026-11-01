import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import typescript from 'typescript';

const reactUrl = pathToFileURL(resolve('node_modules/react/index.js')).href;
const challengeDomainUrl = pathToFileURL(resolve('lib/challengeDomain.ts')).href;
const documentLinkUrl = pathToFileURL(resolve('components/DocumentLink/DocumentLink.tsx')).href;
const academyEnvironmentsUrl = pathToFileURL(resolve('lib/academyEnvironments.ts')).href;
const modules = {
	'next/link': `import React from '${reactUrl}'; export default function Link({ href, children, ...props }) { return React.createElement('a', { href, ...props }, children); }`,
	'next/image': `import React from '${reactUrl}'; export default function Image(props) { return React.createElement('img', props); }`,
	'next/navigation': `export function usePathname() { return '/dashboard/porch'; } export function useRouter() { return {}; } export function notFound() { throw new Error('Not found'); }`,
	'@/lib/supabase/client': `export function createBrowserSupabaseClient() { throw new Error('Unexpected client creation'); }`,
	'@/app/dashboard/porch-actions': `export async function createPost() { throw new Error('Unexpected submission'); }`,
	'@/lib/marketingAnalytics': `export function trackApplicationEvent() {} export function sanitizeAnalyticsPath(path) { return path; }`,
	'@/lib/aiMentor': `export const AI_MENTOR_NAME = 'Socrates';`,
	'@/app/dashboard/challenges/actions': `export async function recordChallengeTask() { throw new Error('Unexpected submission'); }`,
	'challenge-controls-actions': `export async function generateChallengeSchedule() { throw new Error('Unexpected submission'); } export async function setChallengeStatus() { throw new Error('Unexpected submission'); }`,
	'@/components/AcademyMark/AcademyMark': `import React from '${reactUrl}'; export function AcademyMark() { return React.createElement('svg', { 'aria-hidden': true }); }`,
	'@/components/DocumentLink/DocumentLink': `export { DocumentLink } from '${documentLinkUrl}';`,
	'@/lib/academyEnvironments': `export * from '${academyEnvironmentsUrl}';`,
	'@/app/dashboard/settings/actions': `export async function saveAcademyEnvironment() { throw new Error('Unexpected submission'); }`,
	'@/lib/challengeRead': `export async function readChallenges() { return globalThis.testChallenges; } export async function challengeReader() { return globalThis.testChallengeReader; } export async function readChallengeTasks() { return globalThis.testChallengeTasks; } export function challengeSummary() { return globalThis.testChallengeSummary; }`,
	'@/lib/challengeDomain': `export { addCalendarDays, elapsedChallengeDays } from '${challengeDomainUrl}';`,
	'@/components/ChallengeTaskEditor/ChallengeTaskEditor': `import React from '${reactUrl}'; export function ChallengeTaskEditor({ task }) { return React.createElement('div', null, task.name); }`,
	'challenge-controls': `import React from '${reactUrl}'; export function ChallengeControls() { return React.createElement('div', null, 'Manage challenge'); }`,
};

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier === './ChallengeControls' && context.parentURL?.endsWith('/page.tsx')) {
			return { url: `data:text/javascript,${encodeURIComponent(modules['challenge-controls'])}`, shortCircuit: true };
		}
		if (specifier === '../actions' && context.parentURL?.endsWith('/ChallengeControls.tsx')) {
			return { url: `data:text/javascript,${encodeURIComponent(modules['challenge-controls-actions'])}`, shortCircuit: true };
		}
		if (Object.hasOwn(modules, specifier)) {
			return { url: `data:text/javascript,${encodeURIComponent(modules[specifier])}`, shortCircuit: true };
		}
		return nextResolve(specifier, context);
	},
	load(url, context, nextLoad) {
		if (url.endsWith('.tsx')) {
			const loaded = nextLoad(url, { ...context, format: 'module' });
			const source = typescript.transpileModule(loaded.source.toString(), {
				compilerOptions: { jsx: typescript.JsxEmit.ReactJSX, module: typescript.ModuleKind.ESNext },
			}).outputText;
			return { format: 'module', source, shortCircuit: true };
		}
		return nextLoad(url, context);
	},
});

const { Sidebar } = await import('../components/Sidebar/Sidebar.tsx');
const { AuthHeader } = await import('../components/AuthHeader/AuthHeader.tsx');
const { AcademyEnvironment, AcademyEnvironmentPicker, AcademyEnvironmentSelector } = await import('../components/AcademyEnvironment/AcademyEnvironment.tsx');
const { PorchForm } = await import('../components/PorchForm/PorchForm.tsx');
const { HeatmapGrid } = await import('../components/HeatmapGrid/HeatmapGrid.tsx');
const { ChallengeToday } = await import('../components/ChallengeToday/ChallengeToday.tsx');
const { ChallengeTaskEditor } = await import('../components/ChallengeTaskEditor/ChallengeTaskEditor.tsx');
const { ChallengeControls } = await import('../app/dashboard/challenges/[id]/ChallengeControls.tsx');
const { default: ChallengePage } = await import('../app/dashboard/challenges/[id]/page.tsx');

test('authentication pages provide a visible link back to the public homepage', () => {
	const html = renderToStaticMarkup(React.createElement(AuthHeader, { title: 'Welcome back', subtitle: 'Continue learning' }));
	assert.match(html, /<a href="\/"[^>]*>[\s\S]*?Back to home<\/a>/);
});

test('appearance picker shows the selected environment and all six choices', () => {
	const html = renderToStaticMarkup(React.createElement(AcademyEnvironment, { initial: 'aegean-academy' },
		React.createElement(AcademyEnvironmentPicker)));
	assert.match(html, /data-academy-environment="aegean-academy"/);
	assert.match(html, /name="academy-environment"[^>]*checked=""[^>]*value="aegean-academy"/);
	const spartan = html.match(/<input[^>]*value="spartan-academy"[^>]*>/)?.[0];
	assert.ok(spartan);
	assert.doesNotMatch(spartan, /disabled=""/);
	assert.doesNotMatch(html, /Not yet available/);
	const dark = renderToStaticMarkup(React.createElement(AcademyEnvironment, { initial: 'golden-lion' },
		React.createElement(AcademyEnvironmentPicker)));
	assert.match(dark, /data-academy-environment="golden-lion" data-academy-mode="dark"/);
	assert.match(dark, /name="academy-environment"[^>]*checked=""[^>]*value="golden-lion"/);
	const header = renderToStaticMarkup(React.createElement(AcademyEnvironment, { initial: 'golden-lion' },
		React.createElement(AcademyEnvironmentSelector)));
	assert.match(header, /<label for="academy-header-environment">Academy<\/label>/);
	assert.match(header, /<option value="golden-lion" selected="">Golden Lion<\/option>/);
});

test('academy navigation links to available routes and identifies the current page', () => {
	const html = renderToStaticMarkup(React.createElement(Sidebar, { userEmail: 'user@example.test' }));
	assert.match(html, /href="\/dashboard\/porch" aria-current="page"/);
	assert.match(html, /aria-label="Mobile navigation"/);
	assert.match(html, /aria-haspopup="dialog"/);
	assert.match(html, /href="\/dashboard\/challenges"/);
	const mobile = html.match(/<nav aria-label="Mobile navigation"[\s\S]*?<\/nav>/)?.[0];
	assert.ok(mobile);
	assert.match(mobile, /href="\/dashboard\/challenges"/);
});

test('new Porch reflections are private unless sharing is selected', () => {
	const html = renderToStaticMarkup(React.createElement(PorchForm));
	const checkbox = html.match(/<input[^>]*name="is_public"[^>]*>/)?.[0];
	assert.ok(checkbox);
	assert.doesNotMatch(checkbox, /\schecked(?:=|[\s>])/);
	assert.match(html, /Share publicly/);
});

test('heatmap distinguishes activity using the theme and retains entry counts', () => {
	const now = new Date();
	const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
	const html = renderToStaticMarkup(React.createElement(HeatmapGrid, { data: [{ date: today, count: 2 }] }));
	assert.match(html, /academy-heatmap-active/);
	assert.match(html, /academy-heatmap-empty/);
	assert.match(html, new RegExp(`${today}: 2 entries`));
	assert.match(html, /Scrollable learning activity calendar/);
	assert.match(html, /No activity/);
});

test('Today distinguishes a first challenge from existing drafts', async () => {
	globalThis.testChallenges = [];
	const empty = renderToStaticMarkup(await ChallengeToday());
	assert.match(empty, /href="\/dashboard\/challenges\/new"[^>]*>Create Your First Challenge/);
	globalThis.testChallenges = [{ status: 'draft' }];
	const draft = renderToStaticMarkup(await ChallengeToday());
	assert.match(draft, /href="\/dashboard\/challenges"[^>]*>View Your Challenges/);
	assert.doesNotMatch(draft, /Create Your First Challenge/);
});

test('active challenge status is explicit and requires an intentional selection', () => {
	const html = renderToStaticMarkup(React.createElement(ChallengeControls, {
		id: 'challenge', status: 'active', startDate: '2026-12-15', firstWindowEnd: '2026-12-20', endDate: '2026-12-20',
	}));
	assert.match(html, /Current status: <strong>active<\/strong>/);
	assert.match(html, /<option value="" selected="">Select a status<\/option>/);
	assert.match(html, /<button[^>]+disabled="">Update status<\/button>/);
	assert.match(html, /<summary[^>]*>Manage task schedule<\/summary>/);
});

test('task completion is prominent without hiding corrections or exposing actions for inactive tasks', () => {
	const task = { id: 'task', name: 'Read', status: 'pending', assigned_date: '2026-12-15', category: 'mind', required: true, estimated_minutes: 30, actual_minutes: null, notes: '' };
	const props = { task, startDate: '2026-12-15', endDate: '2026-12-20', actionable: true };
	const pending = renderToStaticMarkup(React.createElement(ChallengeTaskEditor, props));
	assert.match(pending, /aria-label="Mark Read complete"/);
	assert.match(pending, /<summary[^>]*>More task options<\/summary>/);
	const complete = renderToStaticMarkup(React.createElement(ChallengeTaskEditor, { ...props, task: { ...task, status: 'completed' } }));
	assert.doesNotMatch(complete, /aria-label="Mark Read complete"/);
	assert.match(complete, /More task options/);
	const inactive = renderToStaticMarkup(React.createElement(ChallengeTaskEditor, { ...props, actionable: false }));
	assert.doesNotMatch(inactive, /Mark complete|More task options/);
});

test('challenge tasks are grouped by their assigned day before management controls', async () => {
	const challenge = { id: '00000000-0000-4000-8000-000000000001', name: 'Test challenge', category: 'mind', status: 'active', objective: 'Learn', description: '', start_date: '2026-12-15', duration_days: 6, timezone: 'UTC' };
	const query = (table) => ({
		select() { return this; }, eq() { return this; }, order() { return this; }, limit() { return this; },
		async maybeSingle() { return { data: challenge, error: null }; },
		then(resolve) { resolve({ data: table === 'challenges' ? challenge : [], error: null }); },
	});
	globalThis.testChallengeReader = { userId: 'owner', supabase: { from: query } };
	globalThis.testChallengeSummary = { today: '2026-12-16', endDate: '2026-12-20', elapsed: 2, metrics: { adherence: null } };
	globalThis.testChallengeTasks = [
		{ id: 'tomorrow', updated_at: '1', name: 'Workout', assigned_date: '2026-12-17' },
		{ id: 'past', updated_at: '1', name: 'Past reading', assigned_date: '2026-12-15' },
		{ id: 'today', updated_at: '1', name: 'Read', assigned_date: '2026-12-16' },
	];
	const html = renderToStaticMarkup(await ChallengePage({ params: Promise.resolve({ id: challenge.id }) }));
	assert.match(html, /Day 2 · 2026-12-16 · Today/);
	assert.match(html, /Day 3 · 2026-12-17/);
	assert.ok(html.indexOf('Read') < html.indexOf('Workout'));
	assert.ok(html.indexOf('Your daily tasks') < html.indexOf('Manage challenge'));
	assert.doesNotMatch(html, /Past reading/);
});
