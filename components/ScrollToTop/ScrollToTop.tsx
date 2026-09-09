'use client';

import { useEffect, useState } from 'react';

export function ScrollToTop() {
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		function handleScroll() {
			setVisible(window.scrollY > 400);
		}
		window.addEventListener('scroll', handleScroll);
		return () => window.removeEventListener('scroll', handleScroll);
	}, []);

	if (!visible) return null;

	return (
		<button
			onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
			className='fixed bottom-24 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-academy-border bg-academy-surface text-academy-muted shadow-lg transition-colors hover:bg-academy-surface-muted'
			aria-label='Scroll to top'>
			↑
		</button>
	);
}
