'use client';

import { useRef } from 'react';
import { PorchForm } from '@/components/PorchForm/PorchForm';

export function DailyUpdateButton() {
	const dialogRef = useRef<HTMLDialogElement>(null);

	return (
		<>
			<button
				onClick={() => dialogRef.current?.showModal()}
				aria-haspopup='dialog'
				className='academy-update-button fixed right-4 z-40 flex min-h-11 items-center gap-2 rounded-full bg-academy-accent px-5 py-3 text-sm font-semibold text-academy-on-accent shadow-lg transition-transform hover:scale-105 hover:bg-academy-accent-hover'>
				<span className='text-lg leading-none'>+</span>
				Daily Update
			</button>

			<dialog
				ref={dialogRef}
				aria-label='Write a daily update'
				className='fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-xl bg-transparent p-0 backdrop:bg-black/50'>
				<div className='flex justify-end rounded-t-xl bg-academy-surface px-3 pt-2'>
					<button type='button' onClick={() => dialogRef.current?.close()} className='min-h-11 rounded px-3 text-sm text-academy-text'>
						Close
					</button>
				</div>
				<PorchForm onSuccess={() => dialogRef.current?.close()} />
			</dialog>
		</>
	);
}
