import type { Offer } from '../../api/generated/offers-model';
import {
	DECISION_CHANNEL_LABELS,
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
	formatClientName,
	formatDateTime,
	formatDurationMinutes,
	formatPln,
} from '../../utils/serviceRequests';

interface OfferCardProps {
	offer: Offer;
	canDecideOnRequest: boolean;
	isInspecting?: boolean;
	onInspect?: (offer: Offer) => void;
	onAccept: (offer: Offer) => void;
	onReject: (offer: Offer) => void;
}

function OfferCard({
	offer,
	canDecideOnRequest,
	isInspecting = false,
	onInspect,
	onAccept,
	onReject,
}: OfferCardProps) {
	const contractorName = formatClientName(offer.contractor);
	const statusTone = OFFER_STATUS_TONES[offer.status];
	const statusLabel = OFFER_STATUS_LABELS[offer.status];
	const canAct = canDecideOnRequest && offer.status === 'SUBMITTED';
	const isRejected = offer.status === 'REJECTED';
	const isInactive = offer.status === 'WITHDRAWN' || offer.status === 'CANCELLED';

	return (
		<li
			className={`sr-offer-card${canAct ? ' sr-offer-card-pending' : ''}${offer.status === 'ACCEPTED' ? ' sr-offer-card-accepted' : ''}${isRejected ? ' sr-offer-card-rejected' : ''}${isInactive ? ' sr-offer-card-inactive' : ''}`}
		>
			<div className="sr-offer-card-top">
				<div>
					<span className="client-request-id">Oferta #{offer.id}</span>
					<p className="sr-offer-contractor">{contractorName}</p>
					<p className="sr-offer-price">{formatPln(offer.priceMinor)}</p>
				</div>
				<span className={`sr-offer-badge sr-offer-badge-${statusTone}`}>
					{canAct && (
						<span className="sr-offers-alert-icon" aria-hidden="true">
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
						<dd>{formatDurationMinutes(offer.estimatedDurationMinutes)}</dd>
					</div>
				)}
				<div className="sr-offer-meta-item">
					<dt>Złożono:</dt>
					<dd>{formatDateTime(offer.submittedAt)}</dd>
				</div>
				{offer.decidedAt && (
					<div className="sr-offer-meta-item">
						<dt>Decyzja:</dt>
						<dd>
							{formatDateTime(offer.decidedAt)}
							{offer.decidedVia
								? ` (${DECISION_CHANNEL_LABELS[offer.decidedVia]})`
								: ''}
						</dd>
					</div>
				)}
			</dl>

			{offer.message && (
				<div className="sr-offer-message">
					<p className="sr-offer-message-label">Wiadomość od wykonawcy:</p>
					<p className="sr-offer-message-text">{offer.message}</p>
				</div>
			)}

			{(onInspect || canAct) && (
				<div className="sr-offer-actions">
					{onInspect && (
						<button
							type="button"
							className="cc-btn cc-btn-secondary"
							disabled={isInspecting}
							onClick={() => onInspect(offer)}
						>
							Szczegóły oferty
						</button>
					)}
					{canAct && (
						<>
							<button
								type="button"
								className="sr-offer-reject-btn"
								onClick={() => onReject(offer)}
							>
								Odrzuć
							</button>
							<button
								type="button"
								className="sr-offer-accept-btn"
								onClick={() => onAccept(offer)}
							>
								Zaakceptuj ofertę
							</button>
						</>
					)}
				</div>
			)}
		</li>
	);
}

export default OfferCard;
