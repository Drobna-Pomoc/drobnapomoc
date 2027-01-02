import type { Offer } from '@/api/generated/offers-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { formatClientName, formatPln } from '@/utils/format';

export interface AdminRequestOfferDecisionModalProps {
	pendingDecision: {
		type: 'accept' | 'reject';
		offer: Offer;
	} | null;
	isSubmitting: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}

export function AdminRequestOfferDecisionModal({
	pendingDecision,
	isSubmitting,
	onConfirm,
	onCancel,
}: AdminRequestOfferDecisionModalProps) {
	return (
		<ConfirmModal
			isOpen={pendingDecision != null}
			title={
				pendingDecision?.type === 'accept'
					? `Zaakceptować ofertę #${pendingDecision.offer.id} w imieniu klienta?`
					: `Odrzucić ofertę #${pendingDecision?.offer.id} w imieniu klienta?`
			}
			description={
				pendingDecision?.type === 'accept'
					? `Wykonawca: ${formatClientName(pendingDecision.offer.contractor)}, cena: ${formatPln(pendingDecision.offer.priceMinor)}.`
					: 'Odrzucenie oferty pozostawi zgłoszenie otwarte dla innych wykonawców.'
			}
			confirmLabel={
				isSubmitting
					? 'Zapisywanie...'
					: pendingDecision?.type === 'accept'
						? 'Zaakceptuj ofertę'
						: 'Odrzuć ofertę'
			}
			tone={pendingDecision?.type === 'reject' ? 'danger' : 'primary'}
			isSubmitting={isSubmitting}
			onConfirm={onConfirm}
			onCancel={() => {
				if (!isSubmitting) {
					onCancel();
				}
			}}
		/>
	);
}
