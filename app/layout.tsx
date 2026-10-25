import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import { RegisterServiceWorker } from '@/components';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
	metadataBase: new URL(
		process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
	),
	title: {
		default: 'LearningWar — Knowledge. Discipline. Mastery.',
		template: '%s | LearningWar',
	},
	description:
		'An AI-powered personal learning and mastery platform built around knowledge, discipline, deliberate practice, consistency, and continuous improvement.',
	manifest: '/manifest.json',
	appleWebApp: {
		capable: true,
		statusBarStyle: 'default',
		title: 'LearningWar',
	},
};

export const viewport: Viewport = {
	themeColor: '#1a6fca',
	width: 'device-width',
	initialScale: 1,
	maximumScale: 5,
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang='en' className={cn('h-full', 'font-sans', geist.variable)}>
			<body className='min-h-full bg-background text-foreground antialiased'>
				<RegisterServiceWorker />
				{children}
			</body>
		</html>
	);
}
