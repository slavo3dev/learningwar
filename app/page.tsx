import type { Metadata } from 'next';
import { MarketingHome } from '@/components';
import { AnalyticsConsent } from '@/components/AnalyticsConsent/AnalyticsConsent';

export const metadata: Metadata = {
	title: 'Master Your Mind. Build Your Future.',
	description:
		'LearningWar is an AI-powered personal learning and mastery platform built around knowledge, discipline, deliberate practice, consistency, and continuous improvement.',
	alternates: {
		canonical: '/',
	},
	openGraph: {
		title: 'LearningWar — Knowledge. Discipline. Mastery.',
		description:
			'Learn deliberately, practice what matters, and build a learning habit that lasts.',
		url: '/',
		siteName: 'LearningWar',
		type: 'website',
		images: [
			{
				url: '/images/auth-signin-warrior.webp',
				width: 1672,
				height: 942,
				alt: 'A warrior looking toward a sunlit city',
			},
		],
	},
	twitter: {
		card: 'summary_large_image',
		title: 'LearningWar — Knowledge. Discipline. Mastery.',
		description:
			'Learn deliberately, practice what matters, and build a learning habit that lasts.',
		images: ['/images/auth-signin-warrior.webp'],
	},
};

export default function HomePage() {
	return <><MarketingHome /><AnalyticsConsent /></>;
}