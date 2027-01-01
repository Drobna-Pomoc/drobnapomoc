import { useState } from 'react';
import * as z from 'zod';
import type { Complaint, ComplaintDecision } from '@/api/generated/complaints-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getErrorMessage } from '@/lib/api-client';
import { useCloseComplaint } from '../api/complaints-api';
import { COMPLAINT_DECISION_LABELS } from '../utils/constants';

interface CloseComplaintModalProps {
	complaint: Complaint | null;
	onClose: () => void;
	onClosed: (updated: Complaint) => void;
}

const decisionNoteSchema = z
	.string()
	.refine((v) => v.trim().length > 0, 'Podaj uzasadnienie decyzji.')
	.refine(
		(v) => v.trim().length <= 2000,
		'Uzasadnienie może mieć maksymalnie 2000 znaków.'
	);

export function CloseComplaintModal({
	complaint,
	onClose,
	onClosed,
}: CloseComplaintModalProps) {
	const closeMutation = useCloseComplaint();
	const [decision, setDecision] = useState<ComplaintDecision>('UPHELD');
	const [decisionNote, setDecisionNote] = useState('');
	const [modalError, setModalError] = useState<string | null>(null);

	const handleConfirmClose = async () => {
		if (!complaint) {
			return;
		}
		const parsed = decisionNoteSchema.safeParse(decisionNote);
		if (!parsed.success) {
			setModalError(parsed.error.issues[0]?.message ?? 'Podaj uzasadnienie decyzji.');
			return;
		}

		setModalError(null);
		try {
			const updated = await closeMutation.mutateAsync({
				complaintId: complaint.id,
				input: {
					decision,
					decisionNote: decisionNote.trim(),
				},
			});
			setDecisionNote('');
			setDecision('UPHELD');
			onClosed(updated);
		} catch (err) {
			setModalError(getErrorMessage(err));
		}
	};

	const handleCancel = () => {
		if (!closeMutation.isPending) {
			setDecision('UPHELD');
			setDecisionNote('');
			setModalError(null);
			onClose();
		}
	};

	return (
		<ConfirmModal
			isOpen={complaint != null}
			title={complaint ? `Zamknąć reklamację #${complaint.id}?` : 'Zamknąć reklamację?'}
			description="Wybierz ostateczną decyzję oraz wpisz uzasadnienie dla klienta i wykonawcy."
			confirmLabel={closeMutation.isPending ? 'Zamykanie...' : 'Zapisz decyzję i zamknij'}
			tone="primary"
			isSubmitting={closeMutation.isPending}
			onConfirm={() => void handleConfirmClose()}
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
						value={decision}
						onChange={(e) => setDecision(e.target.value as ComplaintDecision)}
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
						value={decisionNote}
						onChange={(e) => setDecisionNote(e.target.value)}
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
