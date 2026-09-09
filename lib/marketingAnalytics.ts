import { getAnalyticsConsent, isAnalyticsPage } from '@/lib/analyticsConsent';

export type MarketingEvent =
	| { event: 'primary_cta_click'; placement: string }
	| { event: 'registration_conversion'; outcome: 'confirmation_pending' }
	| { event: 'onboarding_completion' };

declare global {
	interface Window {
		dataLayer?: unknown[];
	}
}

export function trackMarketingEvent(event: MarketingEvent) {
	if (typeof window === 'undefined') return;

	if (!isAnalyticsPage(window.location.pathname)) return;
	if (getAnalyticsConsent() === 'granted' && window.dataLayer) {
		window.dataLayer.push(event);
	}
	window.dispatchEvent(
		new CustomEvent('learningwar:marketing-event', { detail: event }),
	);
}
