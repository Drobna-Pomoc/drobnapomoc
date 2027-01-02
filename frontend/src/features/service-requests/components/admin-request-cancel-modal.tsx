import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getErrorMessage } from '@/lib/api-client';

const cancelRequestSchema = z.object({
	reason: z
		.string()
		.trim()
		.min(1, 'Podaj powód anulowania zgłoszenia.')
		.max(1000, 'Powód anulowania może mieć maksymalnie 1000 znaków.'),
});

type CancelRequestFormValues = z.infer<typeof cancelRequestSchema>;

export interface AdminRequestCancelModalProps {
	isOpen: boolean;
	requestId: number | null;
	onConfirm: (reason: string) => Promise<void>;
	onCancel: () => void;
}

export function AdminRequestCancelModal({
	isOpen,
	requestId,
	onConfirm,
	onCancel,
}: AdminRequestCancelModalProps) {
	const {
		register,
		handleSubmit,
		reset,
		setError,
		clearErrors,
		formState: { errors, isSubmitting },
	} = useForm<CancelRequestFormValues>({
		resolver: zodResolver(cancelRequestSchema),
		defaultValues: { reason: '' },
	});

	useEffect(() => {
		if (isOpen) {
			reset({ reason: '' });
		}
	}, [isOpen, reset]);

	const submitCancel = handleSubmit(async (values) => {
		clearErrors('root');
		try {
			await onConfirm(values.reason);
		} catch (err) {
			setError('root', { message: getErrorMessage(err) });
		}
	});

	const errorMessage = errors.reason?.message ?? errors.root?.message ?? null;

	return (
		<ConfirmModal
			isOpen={isOpen}
			title="Anulować zgłoszenie?"
			description={
				requestId != null
					? `Anulowanie zgłoszenia #${requestId} oznaczy wszystkie złożone oferty jako anulowane.`
					: undefined
			}
			confirmLabel={isSubmitting ? 'Anulowanie...' : 'Potwierdź anulowanie'}
			tone="danger"
			isSubmitting={isSubmitting}
			onConfirm={() => void submitCancel()}
			onCancel={() => {
				if (!isSubmitting) {
					onCancel();
				}
			}}
		>
			<div className="sr-details-modal-field">
				<label className="sr-details-modal-label" htmlFor="admin-sr-cancel-reason">
					Powód anulowania *
				</label>
				<textarea
					id="admin-sr-cancel-reason"
					className="sr-details-modal-textarea"
					rows={3}
					maxLength={1000}
					placeholder="Podaj powód anulowania zgłoszenia..."
					{...register('reason')}
				/>
				{errorMessage && (
					<p className="sr-details-modal-error" role="alert">
						{errorMessage}
					</p>
				)}
			</div>
		</ConfirmModal>
	);
}
