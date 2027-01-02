import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import type { Complaint } from '@/api/generated/complaints-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getErrorMessage } from '@/lib/api-client';
import { useCloseComplaint } from '../api/complaints-api';
import { COMPLAINT_DECISION_LABELS } from '../utils/constants';

interface CloseComplaintModalProps {
	complaint: Complaint | null;
	onClose: () => void;
	onClosed: (updated: Complaint) => void;
}

const closeComplaintSchema = z.object({
	decision: z.enum(['UPHELD', 'REJECTED']),
	decisionNote: z
		.string()
		.trim()
		.min(1, 'Podaj uzasadnienie decyzji.')
		.max(2000, 'Uzasadnienie może mieć maksymalnie 2000 znaków.'),
});

type CloseComplaintFormValues = z.infer<typeof closeComplaintSchema>;

export function CloseComplaintModal({
	complaint,
	onClose,
	onClosed,
}: CloseComplaintModalProps) {
	const closeMutation = useCloseComplaint();

	const {
		register,
		handleSubmit,
		reset,
		setError,
		clearErrors,
		formState: { errors },
	} = useForm<CloseComplaintFormValues>({
		resolver: zodResolver(closeComplaintSchema),
		defaultValues: { decision: 'UPHELD', decisionNote: '' },
	});

	useEffect(() => {
		if (complaint) {
			reset({ decision: 'UPHELD', decisionNote: '' });
		}
	}, [complaint, reset]);

	const onSubmit = handleSubmit(async (values) => {
		if (!complaint) {
			return;
		}
		clearErrors('root');
		try {
			const updated = await closeMutation.mutateAsync({
				complaintId: complaint.id,
				input: {
					decision: values.decision,
					decisionNote: values.decisionNote,
				},
			});
			onClosed(updated);
		} catch (err) {
			setError('root', { message: getErrorMessage(err) });
		}
	});

	const handleCancel = () => {
		if (!closeMutation.isPending) {
			onClose();
		}
	};

	const modalError = errors.decisionNote?.message ?? errors.root?.message ?? null;

	return (
		<ConfirmModal
			isOpen={complaint != null}
			title={complaint ? `Zamknąć reklamację #${complaint.id}?` : 'Zamknąć reklamację?'}
			description="Wybierz ostateczną decyzję oraz wpisz uzasadnienie dla klienta i wykonawcy."
			confirmLabel={closeMutation.isPending ? 'Zamykanie...' : 'Zapisz decyzję i zamknij'}
			tone="primary"
			isSubmitting={closeMutation.isPending}
			onConfirm={() => void onSubmit()}
			onCancel={handleCancel}
		>
			<div className="role-modal-form">
				<div className="sr-field">
					<label className="sr-label" htmlFor="admin-complaint-decision">
						Decyzja *
					</label>
					<select
						id="admin-complaint-decision"
						className="client-filter-select"
						{...register('decision')}
					>
						<option value="UPHELD">
							{COMPLAINT_DECISION_LABELS.UPHELD} (na korzyść klienta)
						</option>
						<option value="REJECTED">
							{COMPLAINT_DECISION_LABELS.REJECTED} (na korzyść wykonawcy)
						</option>
					</select>
				</div>

				<div className="sr-details-modal-field">
					<label
						className="sr-details-modal-label"
						htmlFor="admin-complaint-decision-note"
					>
						Uzasadnienie decyzji *
					</label>
					<textarea
						id="admin-complaint-decision-note"
						className="sr-details-modal-textarea"
						rows={3}
						maxLength={2000}
						placeholder="Np. Po rozmowie z obiema stronami reklamacja została uznana..."
						{...register('decisionNote')}
					/>
				</div>

				{modalError && (
					<p className="sr-details-modal-error" role="alert">
						{modalError}
					</p>
				)}
			</div>
		</ConfirmModal>
	);
}
