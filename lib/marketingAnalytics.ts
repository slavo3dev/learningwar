import { getAnalyticsConsent, isAnalyticsPage } from '@/lib/analyticsConsent';

export type MarketingEvent =
	| { event: 'primary_cta_click'; placement: string }
	| { event: 'registration_conversion'; outcome: 'confirmation_pending' }
	| { event: 'onboarding_completion' };

export type ApplicationEvent =
	| { event: 'application_page_view'; page_path: string }
	| { event: 'navigation_click'; destination: string }
	| { event: 'challenge_created' }
	| { event: 'challenge_task_completed' }
	| { event: 'knowledge_check_started' | 'knowledge_check_completed' }
	| { event: 'prep_session_started' | 'prep_session_completed' }
	| { event: 'porch_post_saved' };

const knownRoutes = new Set([
	'/', '/auth/sign-in', '/auth/sign-up', '/auth/forgot-password',
	'/dashboard', '/dashboard/challenges', '/dashboard/challenges/new',
	'/dashboard/calendar', '/dashboard/sessions', '/dashboard/prep',
	'/dashboard/porch', '/dashboard/inbox', '/dashboard/profile', '/dashboard/settings',
	'/dashboard/admin',
]);

export function sanitizeAnalyticsPath(pathname: string): string | null {
	const path = pathname.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
	if (knownRoutes.has(path)) return path;
	if (/^\/dashboard\/challenges\/[^/]+$/.test(path)) return '/dashboard/challenges/[id]';
	if (/^\/dashboard\/inbox\/[^/]+$/.test(path)) return '/dashboard/inbox/[studentId]';
	return null;
}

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

export function trackApplicationEvent(event: ApplicationEvent) {
	if (typeof window === 'undefined') return;
	// Private-page GTM remains blocked until its remotely configured tags are reviewed.
	if (!isAnalyticsPage(window.location.pathname)) return;
	if (getAnalyticsConsent() === 'granted' && window.dataLayer) {
		window.dataLayer.push(event);
	}
}
