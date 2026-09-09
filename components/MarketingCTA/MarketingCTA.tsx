'use client';

import { DocumentLink } from '@/components/DocumentLink/DocumentLink';
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { trackMarketingEvent } from '@/lib/marketingAnalytics';

export function MarketingCTA({
	children,
	placement,
	className = '',
}: {
	children: ReactNode;
	placement: string;
	className?: string;
}) {
	return (
		<DocumentLink
			href='/auth/sign-up'
			onClick={() =>
				trackMarketingEvent({
					event: 'primary_cta_click',
					placement,
				})
			}
			className={`inline-flex items-center justify-center gap-2 rounded-full bg-academy-highlight px-6 py-3 text-sm font-bold text-academy-text shadow-lg shadow-black/10 transition hover:bg-academy-highlight-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-academy-highlight ${className}`}>
			{children}
			<ArrowRight aria-hidden='true' size={17} />
		</DocumentLink>
	);
}
