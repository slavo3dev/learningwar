export type AnalyticsConsent = 'granted' | 'denied' | 'unset' | 'unavailable';

export const ANALYTICS_CONSENT_KEY = 'learningwar:analytics-consent';
export const ANALYTICS_CONSENT_EVENT = 'learningwar:analytics-consent-change';

export function getAnalyticsConsent(): AnalyticsConsent {
	if (typeof window === 'undefined') return 'unset';

	try {
		const choice = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
		return choice === 'granted' || choice === 'denied' ? choice : 'unset';
	} catch (error) {
		console.error('Unable to read analytics consent:', error);
		return 'unavailable';
	}
}

export function saveAnalyticsConsent(choice: 'granted' | 'denied'): boolean {
	try {
		window.localStorage.setItem(ANALYTICS_CONSENT_KEY, choice);
		window.dispatchEvent(new Event(ANALYTICS_CONSENT_EVENT));
		return true;
	} catch (error) {
		console.error('Unable to save analytics consent:', error);
		return false;
	}
}

export function isAnalyticsPage(pathname: string): boolean {
	return pathname === '/' || pathname === '/auth/sign-up';
}
