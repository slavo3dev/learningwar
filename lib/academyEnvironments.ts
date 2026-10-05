import type { CSSProperties } from 'react';

type AcademyVariable =
	| '--academy-background' | '--academy-surface' | '--academy-sidebar'
	| '--academy-surface-muted' | '--academy-text' | '--academy-muted'
	| '--academy-accent' | '--academy-accent-hover' | '--academy-on-accent'
	| '--academy-border' | '--academy-focus' | '--academy-heatmap-empty'
	| '--academy-heatmap-active' | '--academy-gold'
	| '--academy-error' | '--academy-on-error' | '--academy-error-surface' | '--academy-error-border'
	| '--academy-success' | '--academy-success-surface' | '--academy-success-border'
	| '--academy-warning' | '--academy-warning-surface';

type AcademyPalette = CSSProperties & Record<AcademyVariable, string>;

const lightStatus = {
	'--academy-error': '#922626', '--academy-on-error': '#ffffff',
	'--academy-error-surface': '#f9e8e5', '--academy-error-border': '#cf9c96',
	'--academy-success': '#246a45', '--academy-success-surface': '#e9f4ed',
	'--academy-success-border': '#9abfa7', '--academy-warning': '#79511e',
	'--academy-warning-surface': '#f6ecd7',
};

const darkStatus = {
	'--academy-error': '#ffb4a9', '--academy-on-error': '#2d1919',
	'--academy-error-surface': '#512926', '--academy-error-border': '#c27972',
	'--academy-success': '#a9deb8', '--academy-success-surface': '#203f2c',
	'--academy-success-border': '#6f9c78', '--academy-warning': '#f0c77e',
	'--academy-warning-surface': '#4b3b20',
};

const athenian: AcademyPalette = {
	...lightStatus,
	'--academy-background': '#f5f2e9', '--academy-surface': '#fcfaf4',
	'--academy-sidebar': '#f8f5ec', '--academy-surface-muted': '#eae6da',
	'--academy-text': '#292b24', '--academy-muted': '#65675c',
	'--academy-accent': '#626849', '--academy-accent-hover': '#50563c',
	'--academy-on-accent': '#fcfaf4', '--academy-border': '#d8d2c2',
	'--academy-focus': '#50563c', '--academy-heatmap-empty': '#e9e6dc',
	'--academy-heatmap-active': '#626849',
	'--academy-gold': '#a58a52',
};

const aegean: AcademyPalette = {
	...lightStatus,
	'--academy-background': '#eaf3f7', '--academy-surface': '#ffffff',
	'--academy-sidebar': '#f5fafc', '--academy-surface-muted': '#dbeaf0',
	'--academy-text': '#21465e', '--academy-muted': '#4a6370',
	'--academy-accent': '#2b668b', '--academy-accent-hover': '#204e6b',
	'--academy-on-accent': '#ffffff', '--academy-border': '#b9d2de',
	'--academy-focus': '#204e6b', '--academy-heatmap-empty': '#dbeaf0',
	'--academy-heatmap-active': '#2b668b',
	'--academy-gold': '#a58a52',
};

const imperial: AcademyPalette = {
	...lightStatus,
	'--academy-background': '#f2ebdd', '--academy-surface': '#fff9ef',
	'--academy-sidebar': '#f9f2e6', '--academy-surface-muted': '#e8dccb',
	'--academy-text': '#392b25', '--academy-muted': '#66554c',
	'--academy-accent': '#8c2929', '--academy-accent-hover': '#6e2020',
	'--academy-on-accent': '#fff9ef', '--academy-border': '#dacbb0',
	'--academy-focus': '#6e2020', '--academy-heatmap-empty': '#e8dccb',
	'--academy-heatmap-active': '#8c2929',
	'--academy-gold': '#9b7437',
};

const attic: AcademyPalette = {
	...darkStatus,
	'--academy-background': '#24201c', '--academy-surface': '#342d25',
	'--academy-sidebar': '#2b251e', '--academy-surface-muted': '#40382e',
	'--academy-text': '#f2e4d0', '--academy-muted': '#d4c7b5',
	'--academy-accent': '#d7b27c', '--academy-accent-hover': '#e7c796',
	'--academy-on-accent': '#24201c', '--academy-border': '#766449',
	'--academy-focus': '#e7c796', '--academy-heatmap-empty': '#4b4033',
	'--academy-heatmap-active': '#d7b27c', '--academy-gold': '#d4b784',
};

const spartan: AcademyPalette = {
	...darkStatus,
	'--academy-background': '#191b1f', '--academy-surface': '#26292e',
	'--academy-sidebar': '#202227', '--academy-surface-muted': '#34383d',
	'--academy-text': '#eee9e2', '--academy-muted': '#cbc5bd',
	'--academy-accent': '#e69890', '--academy-accent-hover': '#f1b3ac',
	'--academy-on-accent': '#21191b', '--academy-border': '#776965',
	'--academy-focus': '#f1b3ac', '--academy-heatmap-empty': '#484346',
	'--academy-heatmap-active': '#e69890', '--academy-gold': '#d4b784',
};

const golden: AcademyPalette = {
	...darkStatus,
	'--academy-background': '#101827', '--academy-surface': '#1c283a',
	'--academy-sidebar': '#162233', '--academy-surface-muted': '#26374c',
	'--academy-text': '#f4ebd6', '--academy-muted': '#d3c8b3',
	'--academy-accent': '#e5c46f', '--academy-accent-hover': '#f1d891',
	'--academy-on-accent': '#101827', '--academy-border': '#647289',
	'--academy-focus': '#f1d891', '--academy-heatmap-empty': '#38485e',
	'--academy-heatmap-active': '#e5c46f', '--academy-gold': '#d4af55',
};

export const academyEnvironments = [
	{ id: 'athenian-marble', name: 'Athenian Marble', description: 'Wisdom and philosophy', appearance: 'light', preview: ['#f5f2e9', '#626849'], palette: athenian },
	{ id: 'aegean-academy', name: 'Aegean Academy', description: 'Discovery and clarity', appearance: 'light', preview: ['#eaf3f7', '#2b668b'], palette: aegean },
	{ id: 'attic-bronze', name: 'Attic Bronze', description: 'Reflection and mastery', appearance: 'dark', preview: ['#24201c', '#d7b27c'], palette: attic },
	{ id: 'imperial-rome', name: 'Imperial Rome', description: 'Leadership and excellence', appearance: 'light', preview: ['#f2ebdd', '#8c2929'], palette: imperial },
	{ id: 'spartan-academy', name: 'Spartan Academy', description: 'Discipline and courage', appearance: 'dark', preview: ['#191b1f', '#e69890'], palette: spartan },
	{ id: 'golden-lion', name: 'Golden Lion', description: 'Mastery and growth', appearance: 'dark', preview: ['#101827', '#e5c46f'], palette: golden },
] as const;

export type AcademyEnvironmentId = typeof academyEnvironments[number]['id'];
export const defaultAcademyEnvironment = academyEnvironments[0];

export function getAvailableAcademyEnvironment(value: unknown) {
	return academyEnvironments.find((environment) => environment.id === value);
}
