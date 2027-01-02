import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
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

const rejectContractorSchema = z.object({
	reason: z
		.string()
		.trim()
		.min(1, 'Podaj powód odrzucenia wniosku.')
		.max(1000, 'Powód odrzucenia może mieć maksymalnie 1000 znaków.'),
});

type RejectContractorFormValues = z.infer<typeof rejectContractorSchema>;

export function ContractorVerificationModal({
	action,
	onClose,
	onCompleted,
}: ContractorVerificationModalProps) {
	const approveMutation = useApproveContractor();
	const rejectMutation = useRejectContractor();
	const suspendMutation = useSuspendContractor();

	const {
		register,
		handleSubmit,
		reset,
		setError,
		clearErrors,
		formState: { errors },
	} = useForm<RejectContractorFormValues>({
		resolver: zodResolver(rejectContractorSchema),
		defaultValues: { reason: '' },
	});

	useEffect(() => {
		if (action) {
			reset({ reason: '' });
		}
	}, [action, reset]);

	const isSubmitting =
		approveMutation.isPending || rejectMutation.isPending || suspendMutation.isPending;

	const runApproveOrSuspend = async () => {
		if (!action || action.type === 'reject') {
			return;
		}
		clearErrors('root');
		try {
			const updated =
				action.type === 'approve'
					? await approveMutation.mutateAsync(action.profile.account.id)
					: await suspendMutation.mutateAsync(action.profile.account.id);
			const message =
				action.type === 'approve'
					? `Wykonawca ${formatClientName(updated.account)} został zatwierdzony.`
					: `Wykonawca ${formatClientName(updated.account)} został zawieszony.`;
			onCompleted(updated, message);
		} catch (err) {
			setError('root', { message: getErrorMessage(err) });
		}
	};

	const submitReject = handleSubmit(async (values) => {
		if (!action || action.type !== 'reject') {
			return;
		}
		clearErrors('root');
		try {
			const updated = await rejectMutation.mutateAsync({
				accountId: action.profile.account.id,
				input: { reason: values.reason },
			});
			onCompleted(
				updated,
				`Wniosek wykonawcy ${formatClientName(updated.account)} został odrzucony.`
			);
		} catch (err) {
			setError('root', { message: getErrorMessage(err) });
		}
	});

	const handleConfirm = () => {
		if (action?.type === 'reject') {
			void submitReject();
		} else {
			void runApproveOrSuspend();
		}
	};

	const handleCancel = () => {
		if (!isSubmitting) {
			onClose();
		}
	};

	const modalError =
		(action?.type === 'reject' ? errors.reason?.message : undefined) ??
		errors.root?.message ??
		null;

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
			onConfirm={handleConfirm}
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
						{...register('reason')}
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
