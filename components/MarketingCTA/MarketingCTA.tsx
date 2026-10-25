'use client';

import Link from 'next/link';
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
		<Link
			href='/auth/sign-up'
			onClick={() =>
				trackMarketingEvent({
					event: 'primary_cta_click',
					placement,
				})
			}
			className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#efbf73] px-6 py-3 text-sm font-bold text-[#18212b] shadow-lg shadow-black/10 transition hover:bg-[#f5cd8e] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#efbf73] ${className}`}>
			{children}
			<ArrowRight aria-hidden='true' size={17} />
		</Link>
	);
}
