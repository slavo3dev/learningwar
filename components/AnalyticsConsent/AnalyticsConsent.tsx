'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
	ANALYTICS_CONSENT_EVENT,
	ANALYTICS_CONSENT_KEY,
	getAnalyticsConsent,
	saveAnalyticsConsent,
} from '@/lib/analyticsConsent';

const containerId = 'GTM-5KB5K7VN';

function subscribe(callback: () => void) {
	function onStorage(event: StorageEvent) {
		if (event.key === ANALYTICS_CONSENT_KEY || event.key === null) {
			// A loaded third-party script cannot be unloaded safely in place.
			window.location.reload();
		}
	}
	window.addEventListener('storage', onStorage);
	window.addEventListener(ANALYTICS_CONSENT_EVENT, callback);
	return () => {
		window.removeEventListener('storage', onStorage);
		window.removeEventListener(ANALYTICS_CONSENT_EVENT, callback);
	};
}

export function AnalyticsConsent() {
	const consent = useSyncExternalStore(subscribe, getAnalyticsConsent, () => 'unset');
	const [editing, setEditing] = useState(false);
	const [saveError, setSaveError] = useState(false);

	useEffect(() => {
		if (consent !== 'granted') return;
		if (document.getElementById('learningwar-gtm')) return;

		window.dataLayer ??= [];
		const gtag: (...args: [string, string, Record<string, string>]) => void = function () {
			// Google expects the gtag arguments object, not an array.
			// eslint-disable-next-line prefer-rest-params
			window.dataLayer?.push(arguments);
		};
		gtag('consent', 'default', {
			analytics_storage: 'denied',
			ad_storage: 'denied',
			ad_user_data: 'denied',
			ad_personalization: 'denied',
		});
		gtag('consent', 'update', { analytics_storage: 'granted' });
		window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
		const script = document.createElement('script');
		script.id = 'learningwar-gtm';
		script.async = true;
		script.src = `https://www.googletagmanager.com/gtm.js?id=${containerId}`;
		script.onerror = () => console.error('Unable to load Google Tag Manager.');
		document.head.appendChild(script);
	}, [consent]);

	function choose(choice: 'granted' | 'denied') {
		if (!saveAnalyticsConsent(choice)) {
			setSaveError(true);
			return;
		}
		if (consent === 'granted' && choice === 'denied') {
			window.location.reload();
			return;
		}
		setSaveError(false);
		setEditing(false);
	}

	const showChoices = editing || consent === 'unset' || consent === 'unavailable';

	return (
		<aside aria-label='Analytics privacy' className='fixed bottom-3 right-3 z-50 max-w-[calc(100vw-1.5rem)]'>
			{showChoices ? (
				<div className='w-96 max-w-full rounded-xl border border-academy-border bg-academy-surface p-4 text-academy-text shadow-xl'>
					<h2 className='text-base font-bold'>Analytics preferences</h2>
					<p className='mt-2 text-sm'>
						With your permission, Google Analytics helps us understand visits and signups on our public pages.
						Analytics is off unless you accept. You can change your choice later.
						Analytics on signed-in pages is not enabled; we will ask again before enabling it.
					</p>
					{(saveError || consent === 'unavailable') && (
						<p role='alert' className='mt-2 text-sm'>
							Your preference could not be saved. Check your browser storage settings.
						</p>
					)}
					<div className='mt-4 flex flex-wrap gap-2'>
						<button type='button' onClick={() => choose('granted')} className='min-h-11 rounded-lg bg-academy-accent px-4 text-sm font-semibold text-academy-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-academy-accent'>Accept analytics</button>
						<button type='button' onClick={() => choose('denied')} className='min-h-11 rounded-lg border border-academy-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-academy-accent'>Reject analytics</button>
					</div>
				</div>
			) : (
				<button type='button' onClick={() => setEditing(true)} className='min-h-11 rounded-lg border border-academy-border bg-academy-surface px-4 text-sm font-semibold text-academy-text shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-academy-accent'>
					Analytics preferences
				</button>
			)}
		</aside>
	);
}
