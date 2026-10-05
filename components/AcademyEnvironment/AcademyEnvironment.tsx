'use client';

import { createContext, useContext, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
	academyEnvironments,
	defaultAcademyEnvironment,
	getAvailableAcademyEnvironment,
	type AcademyEnvironmentId,
} from '@/lib/academyEnvironments';
import { saveAcademyEnvironment } from '@/app/dashboard/settings/actions';

const EnvironmentContext = createContext<{
	selected: AcademyEnvironmentId;
	select: (id: AcademyEnvironmentId) => void;
	pending: boolean;
	error: string;
	portalRoot: HTMLDivElement | null;
} | null>(null);

export function useAcademyPortal() {
	return useContext(EnvironmentContext)?.portalRoot;
}

export function AcademyEnvironment({ initial, children }: {
	initial: AcademyEnvironmentId;
	children: React.ReactNode;
}) {
	const [selected, setSelected] = useState(initial);
	const [error, setError] = useState('');
	const [portalRoot, setPortalRoot] = useState<HTMLDivElement | null>(null);
	const [pending, startTransition] = useTransition();
	const router = useRouter();
	const environment = getAvailableAcademyEnvironment(selected) ?? defaultAcademyEnvironment;

	function select(id: AcademyEnvironmentId) {
		if (pending || id === selected || !getAvailableAcademyEnvironment(id)) return;
		const previous = selected;
		setSelected(id);
		setError('');
		startTransition(async () => {
			try {
				const result = await saveAcademyEnvironment(id);
				if (result.error) {
					setSelected(previous);
					setError(result.error);
					return;
				}
				router.refresh();
			} catch (error) {
				console.error('Unable to save Academy appearance:', error);
				setSelected(previous);
				setError('Unable to save your appearance. Please try again.');
			}
		});
	}

	return (
		<EnvironmentContext.Provider value={{ selected, select, pending, error, portalRoot }}>
			<div className='academy-shell' style={environment.palette} data-academy-environment={environment.id} data-academy-mode={environment.appearance}>
				{children}
				<div ref={setPortalRoot} />
			</div>
		</EnvironmentContext.Provider>
	);
}

export function AcademyEnvironmentPicker() {
	const context = useContext(EnvironmentContext);
	if (!context) throw new Error('AcademyEnvironmentPicker requires an AcademyEnvironment.');

	return (
		<fieldset disabled={context.pending} className='academy-environments'>
			<legend className='font-semibold'>Choose your environment</legend>
			<p className='text-sm text-academy-muted'>Your choice is saved to your account.</p>
			<div className='academy-environment-grid'>
				{academyEnvironments.map((environment) => (
					<label key={environment.id} className='academy-environment-option'>
						<input
							type='radio'
							name='academy-environment'
							value={environment.id}
							checked={context.selected === environment.id}
							onChange={() => context.select(environment.id)}
						/>
						<span aria-hidden='true' className='academy-environment-preview' style={{ backgroundColor: environment.preview[0], color: environment.preview[1] }}>
							<span />
						</span>
						<span className='academy-environment-description'>
							<strong>{environment.name}</strong>
							<span>{environment.description}</span>
						</span>
					</label>
				))}
			</div>
			{context.pending && <p role='status'>Saving appearance…</p>}
			{context.error && <p role='alert' className='academy-form-error'>{context.error}</p>}
		</fieldset>
	);
}

export function AcademyEnvironmentSelector() {
	const context = useContext(EnvironmentContext);
	if (!context) throw new Error('AcademyEnvironmentSelector requires an AcademyEnvironment.');

	return (
		<div className='academy-header-selector'>
			<label htmlFor='academy-header-environment'>Academy</label>
			<select
				id='academy-header-environment'
				value={context.selected}
				disabled={context.pending}
				onChange={(event) => {
					const environment = getAvailableAcademyEnvironment(event.target.value);
					if (environment) context.select(environment.id);
				}}>
				{academyEnvironments.map((environment) => (
					<option key={environment.id} value={environment.id}>{environment.name}</option>
				))}
			</select>
			{context.error && <span role='alert' className='academy-form-error'>{context.error}</span>}
		</div>
	);
}
