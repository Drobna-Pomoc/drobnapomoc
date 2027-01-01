import { useState } from 'react';
import * as z from 'zod';
import type { AdminContractorProfile } from '@/api/generated/contractors-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getErrorMessage } from '@/lib/api-client';
import { formatClientName } from '@/utils/format';
import {
	useApproveContractor,
	useRejectContractor,
	useSuspendContractor,
} from '../api/contractors-api';
import type { ContractorActionType } from './contractor-verification-card';

export interface PendingContractorAction {
	type: ContractorActionType;
	profile: AdminContractorProfile;
}

interface ContractorVerificationModalProps {
	action: PendingContractorAction | null;
	onClose: () => void;
	onCompleted: (updated: AdminContractorProfile, message: string) => void;
}

const rejectReasonSchema = z
	.string()
	.refine((v) => v.trim().length > 0, 'Podaj powód odrzucenia wniosku.')
	.refine(
		(v) => v.trim().length <= 1000,
		'Powód odrzucenia może mieć maksymalnie 1000 znaków.'
	);

export function ContractorVerificationModal({
	action,
	onClose,
	onCompleted,
}: ContractorVerificationModalProps) {
	const approveMutation = useApproveContractor();
	const rejectMutation = useRejectContractor();
	const suspendMutation = useSuspendContractor();

	const [rejectReason, setRejectReason] = useState('');
	const [modalError, setModalError] = useState<string | null>(null);

	const isSubmitting =
		approveMutation.isPending || rejectMutation.isPending || suspendMutation.isPending;

	const handleConfirm = async () => {
		if (!action) {
			return;
		}
		const { type, profile } = action;

		if (type === 'reject') {
			const parsed = rejectReasonSchema.safeParse(rejectReason);
			if (!parsed.success) {
				setModalError(parsed.error.issues[0]?.message ?? 'Podaj powód odrzucenia wniosku.');
				return;
			}
		}

		setModalError(null);
		try {
			let updated: AdminContractorProfile;
			let message = '';
			if (type === 'approve') {
				updated = await approveMutation.mutateAsync(profile.account.id);
				message = `Wykonawca ${formatClientName(updated.account)} został zatwierdzony.`;
			} else if (type === 'reject') {
				updated = await rejectMutation.mutateAsync({
					accountId: profile.account.id,
					input: { reason: rejectReason.trim() },
				});
				message = `Wniosek wykonawcy ${formatClientName(updated.account)} został odrzucony.`;
			} else {
				updated = await suspendMutation.mutateAsync(profile.account.id);
				message = `Wykonawca ${formatClientName(updated.account)} został zawieszony.`;
			}
			setRejectReason('');
			setModalError(null);
			onCompleted(updated, message);
		} catch (err) {
			setModalError(getErrorMessage(err));
		}
	};

	const handleCancel = () => {
		if (!isSubmitting) {
			setRejectReason('');
			setModalError(null);
			onClose();
		}
	};

	return (
		<ConfirmModal
			isOpen={action != null}
			title={
				action?.type === 'approve'
					? `Zatwierdzić wykonawcę ${formatClientName(action.profile.account)}?`
					: action?.type === 'reject'
						? `Odrzucić wniosek ${formatClientName(action.profile.account)}?`
						: `Zawiesić wykonawcę ${action ? formatClientName(action.profile.account) : ''}?`
			}
			description={
				action?.type === 'approve'
					? 'Zatwierdzenie przyzna kontu rolę wykonawcy i umożliwi składanie ofert.'
					: action?.type === 'suspend'
						? 'Zawieszony wykonawca nie będzie mógł składać nowych ofert ani edytować swojego profilu.'
						: 'Podaj powód odrzucenia, który zostanie wyświetlony wnioskodawcy.'
			}
			confirmLabel={
				isSubmitting
					? 'Zapisywanie...'
					: action?.type === 'approve'
						? 'Tak, zatwierdź'
						: action?.type === 'reject'
							? 'Odrzuć wniosek'
							: 'Tak, zawieś'
			}
			tone={action?.type === 'approve' ? 'primary' : 'danger'}
			isSubmitting={isSubmitting}
			onConfirm={() => void handleConfirm()}
			onCancel={handleCancel}
		>
			{action?.type === 'reject' && (
				<div className="sr-details-modal-field">
					<label
						className="sr-details-modal-label"
						htmlFor="admin-contractor-reject-reason"
					>
						Powód odrzucenia *
					</label>
					<textarea
						id="admin-contractor-reject-reason"
						className="sr-details-modal-textarea"
						rows={3}
						maxLength={1000}
						placeholder="Np. Brak pełnych informacji o doświadczeniu i uprawnieniach."
						value={rejectReason}
						onChange={(e) => setRejectReason(e.target.value)}
					/>
				</div>
			)}
			{modalError && (
				<p className="sr-details-modal-error" role="alert">
					{modalError}
				</p>
			)}
		</ConfirmModal>
	);
}
