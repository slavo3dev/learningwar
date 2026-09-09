import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import typescript from 'typescript';

const reactUrl = pathToFileURL(resolve('node_modules/react/index.js')).href;
const modules = {
	'next/link': `import React from '${reactUrl}'; export default function Link({ href, children, ...props }) { return React.createElement('a', { href, ...props }, children); }`,
	'next/image': `import React from '${reactUrl}'; export default function Image(props) { return React.createElement('img', props); }`,
	'next/navigation': `export function usePathname() { return '/dashboard/porch'; } export function useRouter() { return {}; }`,
	'@/lib/supabase/client': `export function createBrowserSupabaseClient() { throw new Error('Unexpected client creation'); }`,
	'@/app/dashboard/porch-actions': `export async function createPost() { throw new Error('Unexpected submission'); }`,
	'@/components/AcademyMark/AcademyMark': `import React from '${reactUrl}'; export function AcademyMark() { return React.createElement('svg', { 'aria-hidden': true }); }`,
	'@/lib/challengeRead': `export async function readChallenges() { return globalThis.testChallenges; } export async function readChallengeTasks() { throw new Error('Unexpected task read'); } export function challengeSummary() { throw new Error('Unexpected summary'); }`,
	'@/components/ChallengeTaskEditor/ChallengeTaskEditor': `export function ChallengeTaskEditor() { throw new Error('Unexpected task editor'); }`,
};

registerHooks({
	resolve(specifier, context, nextResolve) {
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
const { PorchForm } = await import('../components/PorchForm/PorchForm.tsx');
const { HeatmapGrid } = await import('../components/HeatmapGrid/HeatmapGrid.tsx');
const { ChallengeToday } = await import('../components/ChallengeToday/ChallengeToday.tsx');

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
