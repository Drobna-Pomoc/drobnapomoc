import { useState } from 'react';
import type { Offer } from '@/api/generated/offers-model';
import type { ServiceRequestStatus } from '@/api/generated/service-requests-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getErrorMessage } from '@/lib/api-client';
import { formatClientName, formatDateTime, formatPln } from '@/utils/format';
import { useRequestOffers } from '../api/offers-api';
import { OfferCard } from './offer-card';

export interface ServiceRequestOffersProps {
	serviceRequestId: number;
	serviceRequestStatus: ServiceRequestStatus;
	reloadKey: number;
	onOfferAccepted: () => void;
	onPendingCountChange?: (requestId: number, pendingCount: number) => void;
}

type PendingOfferDecision = {
	type: 'accept' | 'reject';
	offer: Offer;
};

export function ServiceRequestOffers({
	serviceRequestId,
	serviceRequestStatus,
	reloadKey,
	onOfferAccepted,
	onPendingCountChange,
}: ServiceRequestOffersProps) {
	const { offers, isLoading, error, retryLoad, decideOnOffer, isDeciding } = useRequestOffers({
		serviceRequestId,
		reloadKey,
		onPendingCountChange,
	});

	const [pendingDecision, setPendingDecision] = useState<PendingOfferDecision | null>(null);
	const [decisionError, setDecisionError] = useState<string | null>(null);
	const [statusMessage, setStatusMessage] = useState<string | null>(null);

	const openDecisionModal = (type: 'accept' | 'reject', offer: Offer) => {
		setDecisionError(null);
		setPendingDecision({ type, offer });
	};

	const closeDecisionModal = () => {
		if (isDeciding) {
			return;
		}
		setPendingDecision(null);
		setDecisionError(null);
	};

	const handleConfirmDecision = async () => {
		if (!pendingDecision) {
			return;
		}
		const { type, offer } = pendingDecision;
		setDecisionError(null);

		try {
			await decideOnOffer(type, offer.id);
			setPendingDecision(null);
			if (type === 'accept') {
				setStatusMessage(
					'Oferta została zaakceptowana! Zlecenie przeszło do etapu realizacji.'
				);
				onOfferAccepted();
			} else {
				setStatusMessage('Oferta została odrzucona.');
			}
		} catch (err) {
			setDecisionError(getErrorMessage(err));
		}
	};

	const canDecideOnRequest =
		serviceRequestStatus === 'NEW' || serviceRequestStatus === 'PRICED';

	return (
		<section className="sr-offers-section" aria-labelledby="sr-offers-heading">
			<div className="sr-offers-header">
				<h3 id="sr-offers-heading" className="sr-offers-heading">
					Oferty wykonawców
					{!isLoading && !error && offers.length > 0 && (
						<span className="sr-offers-count"> ({offers.length})</span>
					)}
				</h3>
			</div>

			{statusMessage && (
				<div className="sr-offers-success" role="status">
					{statusMessage}
				</div>
			)}

			{isLoading && <p className="sr-offers-state">Ładowanie ofert wykonawców...</p>}

			{!isLoading && error && (
				<div className="sr-offers-error" role="alert">
					<p>{error}</p>
					<button type="button" className="sr-offers-retry-btn" onClick={retryLoad}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && offers.length === 0 && (
				<p className="sr-offers-empty">
					{canDecideOnRequest
						? 'Brak jeszcze ofert wykonawców. Gdy tylko pojawią się propozycje, zobaczysz je tutaj.'
						: 'Brak ofert dla tego zlecenia.'}
				</p>
			)}

			{!isLoading && !error && offers.length > 0 && (
				<ul className="sr-offers-list">
					{offers.map((offer) => (
						<OfferCard
							key={offer.id}
							offer={offer}
							canDecideOnRequest={canDecideOnRequest}
							onAccept={(selected) => openDecisionModal('accept', selected)}
							onReject={(selected) => openDecisionModal('reject', selected)}
						/>
					))}
				</ul>
			)}

			<ConfirmModal
				isOpen={pendingDecision !== null}
				title={
					pendingDecision
						? pendingDecision.type === 'accept'
							? `Zaakceptować ofertę od ${formatClientName(pendingDecision.offer.contractor)}?`
							: `Odrzucić ofertę od ${formatClientName(pendingDecision.offer.contractor)}?`
						: ''
				}
				description={
					pendingDecision
						? pendingDecision.type === 'accept'
							? `Cena: ${formatPln(pendingDecision.offer.priceMinor)}, proponowany termin: ${formatDateTime(pendingDecision.offer.proposedStart)}. Zaakceptowanie tej oferty automatycznie odrzuci pozostałe oferty dla tego zlecenia.`
							: 'Odrzucenie oferty jest nieodwracalne. Zlecenie pozostanie otwarte dla innych wykonawców.'
						: undefined
				}
				confirmLabel={
					pendingDecision?.type === 'accept'
						? isDeciding
							? 'Akceptowanie...'
							: 'Potwierdź wybór oferty'
						: isDeciding
							? 'Odrzucanie...'
							: 'Potwierdź odrzucenie'
				}
				cancelLabel="Wróć"
				tone={pendingDecision?.type === 'reject' ? 'danger' : 'primary'}
				isSubmitting={isDeciding}
				onConfirm={() => void handleConfirmDecision()}
				onCancel={closeDecisionModal}
			>
				{decisionError && (
					<p className="sr-offers-modal-error" role="alert">
						{decisionError}
					</p>
				)}
			</ConfirmModal>
		</section>
	);
}
