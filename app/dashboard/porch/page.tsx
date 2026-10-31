import { PorchFeed } from '@/components/PorchFeed/PorchFeed';

export default function PorchPage() {
	return (
		<div className='academy-page'>
			<header className='academy-welcome'>
				<p className='academy-eyebrow'>Reflect and connect</p>
				<h1>Daily Porch</h1>
				<p>Your place to reflect on learning and share the journey with your community.</p>
				<p>New updates are private by default. Select My updates to see your reflections.</p>
			</header>
			<section aria-label='Porch updates' className='academy-section'>
				<PorchFeed />
			</section>
		</div>
	);
}
