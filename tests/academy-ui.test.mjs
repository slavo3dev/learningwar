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

test('academy navigation links to available routes and identifies the current page', () => {
	const html = renderToStaticMarkup(React.createElement(Sidebar, { userEmail: 'user@example.test' }));
	assert.match(html, /href="\/dashboard\/porch" aria-current="page"/);
	assert.match(html, /aria-label="Mobile navigation"/);
	assert.match(html, /aria-haspopup="dialog"/);
	assert.doesNotMatch(html, /href="\/dashboard\/challenges"/);
});

test('new Porch reflections are private unless sharing is selected', () => {
	const html = renderToStaticMarkup(React.createElement(PorchForm));
	const checkbox = html.match(/<input[^>]*name="is_public"[^>]*>/)?.[0];
	assert.ok(checkbox);
	assert.doesNotMatch(checkbox, /\schecked(?:=|[\s>])/);
	assert.match(html, /Share publicly/);
});
