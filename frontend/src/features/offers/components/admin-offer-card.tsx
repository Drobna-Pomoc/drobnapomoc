import type { Offer } from '@/api/generated/offers-model';
import {
	formatClientName,
	formatDateTime,
	formatDurationMinutes,
	formatPln,
} from '@/utils/format';
import {
	DECISION_CHANNEL_LABELS,
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
} from '../utils/constants';

export interface AdminOfferCardProps {
	offer: Offer;
	onInspectServiceRequest: (serviceRequestId: number) => void;
	onDecision: (type: 'accept' | 'reject', offer: Offer) => void;
	inspectLabel?: string;
	acceptLabel?: string;
}

export function AdminOfferCard({
	offer,
	onInspectServiceRequest,
	onDecision,
	inspectLabel = `Zobacz zlecenie #${offer.serviceRequestId}`,
	acceptLabel = 'Zaakceptuj ofertę',
}: AdminOfferCardProps) {
	const isSubmitted = offer.status === 'SUBMITTED';

	return (
		<li
			className={`sr-offer-card${isSubmitted ? ' sr-offer-card-pending' : ''}${offer.status === 'ACCEPTED' ? ' sr-offer-card-accepted' : ''}${offer.status === 'REJECTED' ? ' sr-offer-card-rejected' : ''}`}
		>
			<div className="sr-offer-card-top">
				<div>
					<span className="client-request-id">
						Oferta #{offer.id} • Zlecenie #{offer.serviceRequestId}
					</span>
					<p className="sr-offer-contractor">{formatClientName(offer.contractor)}</p>
					<p className="sr-offer-price">{formatPln(offer.priceMinor)}</p>
				</div>
				<span className={`sr-offer-badge sr-offer-badge-${OFFER_STATUS_TONES[offer.status]}`}>
					{OFFER_STATUS_LABELS[offer.status]}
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
					<p className="sr-offer-message-label">Wiadomość wykonawcy:</p>
					<p className="sr-offer-message-text">{offer.message}</p>
				</div>
			)}

			<div className="role-card-actions">
				<button
					type="button"
					className="cc-btn cc-btn-secondary"
					onClick={() => onInspectServiceRequest(offer.serviceRequestId)}
				>
					{inspectLabel}
				</button>
				{isSubmitted && (
					<>
						<button
							type="button"
							className="cc-btn cc-btn-danger"
							onClick={() => onDecision('reject', offer)}
						>
							Odrzuć
						</button>
						<button
							type="button"
							className="cc-btn cc-btn-primary"
							onClick={() => onDecision('accept', offer)}
						>
							{acceptLabel}
						</button>
					</>
				)}
			</div>
		</li>
	);
}
