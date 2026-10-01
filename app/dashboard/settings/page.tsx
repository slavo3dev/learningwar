import { AcademyEnvironmentPicker } from '@/components/AcademyEnvironment/AcademyEnvironment';

export default function SettingsPage() {
	return (
		<div className='academy-page'>
			<header className='academy-welcome'>
				<p className='academy-eyebrow'>Your academy</p>
				<h1>Appearance</h1>
				<p>Choose the environment that helps you focus.</p>
			</header>
			<section className='academy-section academy-form' aria-label='Appearance settings'>
				<AcademyEnvironmentPicker />
			</section>
		</div>
	);
}
