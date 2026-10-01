import type { CSSProperties } from 'react';

type AcademyVariable =
	| '--academy-background' | '--academy-surface' | '--academy-sidebar'
	| '--academy-surface-muted' | '--academy-text' | '--academy-muted'
	| '--academy-accent' | '--academy-accent-hover' | '--academy-on-accent'
	| '--academy-border' | '--academy-focus' | '--academy-heatmap-empty'
	| '--academy-heatmap-active';

type AcademyPalette = CSSProperties & Record<AcademyVariable, string>;

const athenian: AcademyPalette = {
	'--academy-background': '#f5f2e9', '--academy-surface': '#fcfaf4',
	'--academy-sidebar': '#f8f5ec', '--academy-surface-muted': '#eae6da',
	'--academy-text': '#292b24', '--academy-muted': '#65675c',
	'--academy-accent': '#626849', '--academy-accent-hover': '#50563c',
	'--academy-on-accent': '#fcfaf4', '--academy-border': '#d8d2c2',
	'--academy-focus': '#50563c', '--academy-heatmap-empty': '#e9e6dc',
	'--academy-heatmap-active': '#626849',
};

const aegean: AcademyPalette = {
	'--academy-background': '#eaf3f7', '--academy-surface': '#ffffff',
	'--academy-sidebar': '#f5fafc', '--academy-surface-muted': '#dbeaf0',
	'--academy-text': '#21465e', '--academy-muted': '#4a6370',
	'--academy-accent': '#2b668b', '--academy-accent-hover': '#204e6b',
	'--academy-on-accent': '#ffffff', '--academy-border': '#b9d2de',
	'--academy-focus': '#204e6b', '--academy-heatmap-empty': '#dbeaf0',
	'--academy-heatmap-active': '#2b668b',
};

const imperial: AcademyPalette = {
	'--academy-background': '#f2ebdd', '--academy-surface': '#fff9ef',
	'--academy-sidebar': '#f9f2e6', '--academy-surface-muted': '#e8dccb',
	'--academy-text': '#392b25', '--academy-muted': '#66554c',
	'--academy-accent': '#8c2929', '--academy-accent-hover': '#6e2020',
	'--academy-on-accent': '#fff9ef', '--academy-border': '#dacbb0',
	'--academy-focus': '#6e2020', '--academy-heatmap-empty': '#e8dccb',
	'--academy-heatmap-active': '#8c2929',
};

export const academyEnvironments = [
	{ id: 'athenian-marble', name: 'Athenian Marble', description: 'Wisdom and philosophy', preview: ['#f5f2e9', '#626849'], palette: athenian },
	{ id: 'aegean-academy', name: 'Aegean Academy', description: 'Discovery and clarity', preview: ['#eaf3f7', '#2b668b'], palette: aegean },
	{ id: 'attic-bronze', name: 'Attic Bronze', description: 'Reflection and mastery', preview: ['#24201c', '#bf9258'], palette: null },
	{ id: 'imperial-rome', name: 'Imperial Rome', description: 'Leadership and excellence', preview: ['#f2ebdd', '#8c2929'], palette: imperial },
	{ id: 'spartan-academy', name: 'Spartan Academy', description: 'Discipline and courage', preview: ['#191b1f', '#bc6761'], palette: null },
	{ id: 'golden-lion', name: 'Golden Lion', description: 'Mastery and growth', preview: ['#101827', '#d4af55'], palette: null },
] as const;

export type AcademyEnvironmentId = typeof academyEnvironments[number]['id'];
type AvailableAcademyEnvironment = Extract<typeof academyEnvironments[number], { palette: AcademyPalette }>;
export const defaultAcademyEnvironment = academyEnvironments[0];

export function getAvailableAcademyEnvironment(value: unknown) {
	return academyEnvironments.find((environment): environment is AvailableAcademyEnvironment =>
		environment.id === value && environment.palette !== null);
}
