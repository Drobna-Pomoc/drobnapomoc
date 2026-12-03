import { useEffect, useRef, useState } from 'react';
import type { Offer } from '../../api/generated/offers-model';
import type { ServiceRequestStatus } from '../../api/generated/service-requests-model';
import { ApiError, SERVER_CONNECTION_ERROR, getErrorMessage } from '../../services/apiHelpers';
import {
	acceptClientOffer,
	fetchOffersForMyRequest,
	rejectClientOffer,
} from '../../services/offersService';
import {
	formatClientName,
	formatDateTime,
	formatPln,
	isCancellableServiceRequestStatus,
} from '../../utils/serviceRequests';
import OfferCard from '../cards/OfferCard';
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

		async function loadOffers() {
			try {
				const loadedOffers = await fetchOffersForMyRequest(serviceRequestId);
				if (cancelled) {
					return;
				}
				setOffers(loadedOffers);
				setError(null);
				const pendingCount = loadedOffers.filter(
					(item) => item.status === 'SUBMITTED'
				).length;
				onPendingCountChangeRef.current?.(serviceRequestId, pendingCount);
			} catch (err) {
				if (!cancelled) {
					setError(
						err instanceof ApiError && err.status === 0
							? SERVER_CONNECTION_ERROR
							: LOAD_OFFERS_ERROR
					);
				}
			} finally {
				if (!cancelled) {
					setIsLoading(false);
				}
			}
		}

		void loadOffers();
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

		try {
			const updatedOffer =
				type === 'accept'
					? await acceptClientOffer(serviceRequestId, offer.id)
					: await rejectClientOffer(serviceRequestId, offer.id);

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
		} catch (err) {
			setDecisionError(getErrorMessage(err));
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
					{sortedOffers.map((offer) => (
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
