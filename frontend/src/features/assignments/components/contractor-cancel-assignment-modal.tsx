import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { Assignment } from '@/api/generated/assignments-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getErrorMessage } from '@/lib/api-client';

const cancelReasonSchema = z.object({
	reason: z
		.string()
		.trim()
		.min(1, 'Podaj powód rezygnacji z realizacji.')
		.max(1000, 'Powód rezygnacji może mieć maksymalnie 1000 znaków.'),
});

type CancelReasonFormValues = z.infer<typeof cancelReasonSchema>;

export interface ContractorCancelAssignmentModalProps {
	assignment: Assignment | null;
	isSubmitting: boolean;
	onConfirm: (reason: string) => Promise<void>;
	onCancel: () => void;
}

export function ContractorCancelAssignmentModal({
	assignment,
	isSubmitting,
	onConfirm,
	onCancel,
}: ContractorCancelAssignmentModalProps) {
	const {
		register,
		handleSubmit,
		reset,
		setError,
		clearErrors,
		formState: { errors },
	} = useForm<CancelReasonFormValues>({
		resolver: zodResolver(cancelReasonSchema),
		defaultValues: { reason: '' },
	});

	useEffect(() => {
		if (assignment) {
			reset({ reason: '' });
		}
	}, [assignment, reset]);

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
			isOpen={assignment != null}
			title="Zrezygnować z realizacji?"
			description={
				assignment
					? `Czy na pewno chcesz anulować realizację #${assignment.id}? Zlecenie wróci na giełdę otwartych zgłoszeń.`
					: undefined
			}
			confirmLabel={isSubmitting ? 'Anulowanie...' : 'Potwierdź rezygnację'}
			tone="danger"
			isSubmitting={isSubmitting}
			onConfirm={() => void submitCancel()}
			onCancel={() => {
				if (!isSubmitting) {
					onCancel();
				}
			}}
		>
			<div className="sr-assignment-modal-field">
				<label className="sr-assignment-modal-label" htmlFor="contractor-cancel-reason">
					Powód rezygnacji *
				</label>
				<textarea
					id="contractor-cancel-reason"
					className="sr-assignment-modal-textarea"
					rows={3}
					maxLength={1000}
					placeholder="Opisz krótko powód rezygnacji..."
					{...register('reason')}
				/>
				{errorMessage && (
					<p className="sr-assignment-modal-error" role="alert">
						{errorMessage}
					</p>
				)}
			</div>
		</ConfirmModal>
	);
}
