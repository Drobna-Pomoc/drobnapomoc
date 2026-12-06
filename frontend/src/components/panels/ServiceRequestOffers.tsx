import { useState } from 'react';
import type { Offer } from '../../api/generated/offers-model';
import type { ServiceRequestStatus } from '../../api/generated/service-requests-model';
import { useServiceRequestOffers } from '../../hooks/useServiceRequestOffers';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	DECISION_CHANNEL_LABELS,
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
	formatClientName,
	formatDateTime,
	formatDurationMinutes,
	formatPln,
	isCancellableServiceRequestStatus,
} from '../../utils/serviceRequests';
import OfferCard from '../cards/OfferCard';
import ConfirmModal from '../common/ConfirmModal';
import './CaregiverClientsPanel.css';
import './RolePanel.css';
import './ServiceRequestOffers.css';

interface ServiceRequestOffersProps {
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

function ServiceRequestOffers({
	serviceRequestId,
	serviceRequestStatus,
	reloadKey,
	onOfferAccepted,
	onPendingCountChange,
}: ServiceRequestOffersProps) {
	const { offers, isLoading, error, retryLoad, inspectOffer, decideOnOffer } =
		useServiceRequestOffers({
			serviceRequestId,
			reloadKey,
			onPendingCountChange,
		});

	const [pendingDecision, setPendingDecision] = useState<PendingOfferDecision | null>(null);
	const [decisionError, setDecisionError] = useState<string | null>(null);
	const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);
	const [statusMessage, setStatusMessage] = useState<string | null>(null);

	const [inspectedOffer, setInspectedOffer] = useState<Offer | null>(null);
	const [isLoadingOfferDetail, setIsLoadingOfferDetail] = useState(false);
	const [offerDetailError, setOfferDetailError] = useState<string | null>(null);

	const openDecisionModal = (type: 'accept' | 'reject', offer: Offer) => {
		setDecisionError(null);
		setPendingDecision({ type, offer });
	};

	const closeDecisionModal = () => {
		if (isSubmittingDecision) {
			return;
		}
		setPendingDecision(null);
		setDecisionError(null);
	};

	const handleInspectOffer = async (offer: Offer) => {
		setOfferDetailError(null);
		setIsLoadingOfferDetail(true);
		try {
			const freshOffer = await inspectOffer(offer.id);
			setInspectedOffer(freshOffer);
		} catch (err) {
			setOfferDetailError(getErrorMessage(err));
		} finally {
			setIsLoadingOfferDetail(false);
		}
	};

	const handleConfirmDecision = async () => {
		if (!pendingDecision) {
			return;
		}
		const { type, offer } = pendingDecision;
		setDecisionError(null);
		setIsSubmittingDecision(true);

		try {
			const updatedOffer = await decideOnOffer(type, offer.id);
			if (inspectedOffer?.id === updatedOffer.id) {
				setInspectedOffer(updatedOffer);
			}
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
		} finally {
			setIsSubmittingDecision(false);
		}
	};

	const canDecideOnRequest = isCancellableServiceRequestStatus(serviceRequestStatus);
	const canActOnInspectedOffer =
		canDecideOnRequest && inspectedOffer?.status === 'SUBMITTED';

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

			{offerDetailError && (
				<div className="sr-offers-error" role="alert">
					<p>{offerDetailError}</p>
				</div>
			)}

			{inspectedOffer && (
				<div
					className="role-detail-panel"
					role="region"
					aria-label={`Szczegóły oferty #${inspectedOffer.id}`}
				>
					<div className="role-detail-header">
						<div>
							<span className="client-request-id">
								Oferta #{inspectedOffer.id} • Zlecenie #
								{inspectedOffer.serviceRequestId}
							</span>
							<p className="sr-offer-contractor">
								{formatClientName(inspectedOffer.contractor)}
							</p>
							<p className="sr-offer-price">
								{formatPln(inspectedOffer.priceMinor)}
							</p>
						</div>
						<div className="role-card-badge-group">
							<span
								className={`sr-offer-badge sr-offer-badge-${OFFER_STATUS_TONES[inspectedOffer.status]}`}
							>
								{OFFER_STATUS_LABELS[inspectedOffer.status]}
							</span>
							<button
								type="button"
								className="cc-btn cc-btn-secondary"
								onClick={() => setInspectedOffer(null)}
							>
								Zamknij podgląd
							</button>
						</div>
					</div>

					<dl className="sr-offer-meta">
						<div className="sr-offer-meta-item">
							<dt>Wykonawca (ID):</dt>
							<dd>#{inspectedOffer.contractor.id}</dd>
						</div>
						<div className="sr-offer-meta-item">
							<dt>Proponowany termin:</dt>
							<dd>{formatDateTime(inspectedOffer.proposedStart)}</dd>
						</div>
						<div className="sr-offer-meta-item">
							<dt>Przewidywany czas:</dt>
							<dd>
								{inspectedOffer.estimatedDurationMinutes != null
									? formatDurationMinutes(inspectedOffer.estimatedDurationMinutes)
									: 'Nie określono'}
							</dd>
						</div>
						<div className="sr-offer-meta-item">
							<dt>Data złożenia:</dt>
							<dd>{formatDateTime(inspectedOffer.submittedAt)}</dd>
						</div>
						{inspectedOffer.decidedAt && (
							<div className="sr-offer-meta-item">
								<dt>Data decyzji:</dt>
								<dd>
									{formatDateTime(inspectedOffer.decidedAt)}
									{inspectedOffer.decidedVia
										? ` (${DECISION_CHANNEL_LABELS[inspectedOffer.decidedVia]})`
										: ''}
								</dd>
							</div>
						)}
					</dl>

					{inspectedOffer.message && (
						<div className="sr-offer-message">
							<p className="sr-offer-message-label">Wiadomość od wykonawcy:</p>
							<p className="sr-offer-message-text">{inspectedOffer.message}</p>
						</div>
					)}

					<div className="role-card-actions">
						<button
							type="button"
							className="cc-btn cc-btn-secondary"
							disabled={isLoadingOfferDetail}
							onClick={() => void handleInspectOffer(inspectedOffer)}
						>
							{isLoadingOfferDetail ? 'Odświeżanie...' : 'Odśwież ofertę'}
						</button>
						{canActOnInspectedOffer && (
							<>
								<button
									type="button"
									className="sr-offer-reject-btn"
									onClick={() => openDecisionModal('reject', inspectedOffer)}
								>
									Odrzuć
								</button>
								<button
									type="button"
									className="sr-offer-accept-btn"
									onClick={() => openDecisionModal('accept', inspectedOffer)}
								>
									Zaakceptuj ofertę
								</button>
							</>
						)}
					</div>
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
							isInspecting={isLoadingOfferDetail}
							onInspect={(selected) => void handleInspectOffer(selected)}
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
						? isSubmittingDecision
							? 'Akceptowanie...'
							: 'Potwierdź wybór oferty'
						: isSubmittingDecision
							? 'Odrzucanie...'
							: 'Potwierdź odrzucenie'
				}
				cancelLabel="Wróć"
				tone={pendingDecision?.type === 'reject' ? 'danger' : 'primary'}
				isSubmitting={isSubmittingDecision}
				onConfirm={handleConfirmDecision}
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

export default ServiceRequestOffers;
