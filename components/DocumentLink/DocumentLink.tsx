import type { ComponentProps } from 'react';

// Analytics must not survive client-side navigation across the public boundary.
export function DocumentLink(props: ComponentProps<'a'>) {
	return <a {...props} />;
}
