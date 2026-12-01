import { useState, useEffect, useRef } from 'react';
import { getCsrfToken } from '../../api/csrf';
import {
	acceptOffer,
	listOffersForMyServiceRequest,
	rejectOffer,
} from '../../api/generated/offers';
import type { Offer } from '../../api/generated/offers-model';
import type { ServiceRequestStatus } from '../../api/generated/service-requests-model';
import {
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
	formatClientName,
	formatDateTime,
	formatDurationMinutes,
	formatPln,
	isCancellableServiceRequestStatus,
} from '../../utils/serviceRequests';
import ConfirmModal from '../common/ConfirmModal';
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

const SERVER_CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';
const LOAD_OFFERS_ERROR = 'Nie udało się pobrać ofert wykonawców. Spróbuj ponownie.';

function getOfferSortRank(status: Offer['status']): number {
	if (status === 'ACCEPTED') {
		return 0;
	}
	if (status === 'SUBMITTED') {
		return 1;
	}
	return 2;
}

function ServiceRequestOffers({
	serviceRequestId,
	serviceRequestStatus,
	reloadKey,
	onOfferAccepted,
	onPendingCountChange,
}: ServiceRequestOffersProps) {
	const [offers, setOffers] = useState<Offer[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [localReloadKey, setLocalReloadKey] = useState(0);

	const [pendingDecision, setPendingDecision] = useState<PendingOfferDecision | null>(null);
	const [decisionError, setDecisionError] = useState<string | null>(null);
	const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);
	const [statusMessage, setStatusMessage] = useState<string | null>(null);

	const onPendingCountChangeRef = useRef(onPendingCountChange);
	useEffect(() => {
		onPendingCountChangeRef.current = onPendingCountChange;
	}, [onPendingCountChange]);

	useEffect(() => {
		let cancelled = false;

		void listOffersForMyServiceRequest(serviceRequestId)
			.then((response) => {
				if (cancelled) {
					return;
				}
				if (response.status === 200) {
					const loadedOffers = response.data.data;
					setOffers(loadedOffers);
					setError(null);
					const pendingCount = loadedOffers.filter(
						(item) => item.status === 'SUBMITTED'
					).length;
					onPendingCountChangeRef.current?.(serviceRequestId, pendingCount);
				} else {
					setError(LOAD_OFFERS_ERROR);
				}
			})
			.catch(() => {
				if (!cancelled) {
					setError(SERVER_CONNECTION_ERROR);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setIsLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [serviceRequestId, reloadKey, localReloadKey]);

	const handleRetryLoad = () => {
		setIsLoading(true);
		setError(null);
		setLocalReloadKey((prev) => prev + 1);
	};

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

	const handleConfirmDecision = async () => {
		if (!pendingDecision) {
			return;
		}
		const { type, offer } = pendingDecision;
		setDecisionError(null);
		setIsSubmittingDecision(true);

		const csrfToken = getCsrfToken();
		const headers: Record<string, string> = csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};

		try {
			const response =
				type === 'accept'
					? await acceptOffer(serviceRequestId, offer.id, { headers })
					: await rejectOffer(serviceRequestId, offer.id, { headers });

			if (response.status === 200) {
				const updatedOffer = response.data;
				const nextOffers = offers.map((item) => {
					if (item.id === updatedOffer.id) {
						return updatedOffer;
					}
					if (type === 'accept' && item.status === 'SUBMITTED') {
						return { ...item, status: 'REJECTED' as const };
					}
					return item;
				});
				setOffers(nextOffers);
				const nextPendingCount = nextOffers.filter(
					(item) => item.status === 'SUBMITTED'
				).length;
				onPendingCountChangeRef.current?.(serviceRequestId, nextPendingCount);
				setPendingDecision(null);
				if (type === 'accept') {
					setStatusMessage(
						'Oferta została zaakceptowana! Zlecenie przeszło do etapu realizacji.'
					);
					onOfferAccepted();
				} else {
					setStatusMessage('Oferta została odrzucona.');
				}
			} else if (response.status >= 500) {
				setDecisionError(SERVER_CONNECTION_ERROR);
			} else {
				const fallbackMessage =
					type === 'accept'
						? 'Nie udało się zaakceptować oferty.'
						: 'Nie udało się odrzucić oferty.';
				setDecisionError(response.data.message || fallbackMessage);
			}
		} catch {
			setDecisionError(SERVER_CONNECTION_ERROR);
		} finally {
			setIsSubmittingDecision(false);
		}
	};

	const canDecideOnRequest = isCancellableServiceRequestStatus(serviceRequestStatus);
	const sortedOffers = [...offers].sort(
		(a, b) => getOfferSortRank(a.status) - getOfferSortRank(b.status)
	);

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
					<button
						type="button"
						className="sr-offers-retry-btn"
						onClick={handleRetryLoad}
					>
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

			{!isLoading && !error && sortedOffers.length > 0 && (
				<ul className="sr-offers-list">
					{sortedOffers.map((offer) => {
						const contractorName = formatClientName(offer.contractor);
						const statusTone = OFFER_STATUS_TONES[offer.status];
						const statusLabel = OFFER_STATUS_LABELS[offer.status];
						const canAct = canDecideOnRequest && offer.status === 'SUBMITTED';
						const isRejected = offer.status === 'REJECTED';
						const isInactive =
							offer.status === 'WITHDRAWN' || offer.status === 'CANCELLED';

						return (
							<li
								key={offer.id}
								className={`sr-offer-card${canAct ? ' sr-offer-card-pending' : ''}${offer.status === 'ACCEPTED' ? ' sr-offer-card-accepted' : ''}${isRejected ? ' sr-offer-card-rejected' : ''}${isInactive ? ' sr-offer-card-inactive' : ''}`}
							>
								<div className="sr-offer-card-top">
									<div>
										<p className="sr-offer-contractor">{contractorName}</p>
										<p className="sr-offer-price">
											{formatPln(offer.priceMinor)}
										</p>
									</div>
									<span
										className={`sr-offer-badge sr-offer-badge-${statusTone}`}
									>
										{canAct && (
											<span
												className="sr-offers-alert-icon"
												aria-hidden="true"
											>
												!
											</span>
										)}
										{statusLabel}
									</span>
								</div>

								<dl className="sr-offer-meta">
									<div className="sr-offer-meta-item">
										<dt>Proponowany termin:</dt>
										<dd>{formatDateTime(offer.proposedStart)}</dd>
									</div>
									{offer.estimatedDurationMinutes != null && (
										<div className="sr-offer-meta-item">
											<dt>Przewidywany czas:</dt>
											<dd>
												{formatDurationMinutes(
													offer.estimatedDurationMinutes
												)}
											</dd>
										</div>
									)}
									<div className="sr-offer-meta-item">
										<dt>Złożono:</dt>
										<dd>{formatDateTime(offer.submittedAt)}</dd>
									</div>
								</dl>

								{offer.message && (
									<div className="sr-offer-message">
										<p className="sr-offer-message-label">
											Wiadomość od wykonawcy:
										</p>
										<p className="sr-offer-message-text">{offer.message}</p>
									</div>
								)}

								{canAct && (
									<div className="sr-offer-actions">
										<button
											type="button"
											className="sr-offer-reject-btn"
											onClick={() => openDecisionModal('reject', offer)}
										>
											Odrzuć
										</button>
										<button
											type="button"
											className="sr-offer-accept-btn"
											onClick={() => openDecisionModal('accept', offer)}
										>
											Zaakceptuj ofertę
										</button>
									</div>
								)}
							</li>
						);
					})}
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
