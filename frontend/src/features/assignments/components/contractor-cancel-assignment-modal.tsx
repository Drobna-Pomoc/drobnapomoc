import type { Assignment } from '@/api/generated/assignments-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';

export interface ContractorCancelAssignmentModalProps {
	assignment: Assignment | null;
	reason: string;
	onReasonChange: (value: string) => void;
	error: string | null;
	isSubmitting: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}

export function ContractorCancelAssignmentModal({
	assignment,
	reason,
	onReasonChange,
	error,
	isSubmitting,
	onConfirm,
	onCancel,
}: ContractorCancelAssignmentModalProps) {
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
			onConfirm={onConfirm}
			onCancel={onCancel}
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
					value={reason}
					onChange={(e) => onReasonChange(e.target.value)}
				/>
				{error && (
					<p className="sr-assignment-modal-error" role="alert">
						{error}
					</p>
				)}
			</div>
		</ConfirmModal>
	);
}
