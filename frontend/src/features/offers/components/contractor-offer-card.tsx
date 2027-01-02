import type { Offer } from '@/api/generated/offers-model';
import type { ServiceRequestListing } from '@/api/generated/service-requests-model';
import { formatDateTime, formatDurationMinutes, formatPln } from '@/utils/format';
import {
	DECISION_CHANNEL_LABELS,
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
} from '../utils/constants';

export interface ContractorOfferDetail {
	offer: Offer;
	listing: ServiceRequestListing | null;
	requestClosedNote?: string;
}

export interface ContractorOfferCardProps {
	offer: Offer;
	isExpanded: boolean;
	detail: ContractorOfferDetail | null;
	isLoadingDetail: boolean;
	categoryNameById: ReadonlyMap<number, string>;
	locationByDistrictId: ReadonlyMap<number, string>;
	onToggleDetails: (offerId: number) => void;
	onRequestWithdraw: (offer: Offer) => void;
	onOpenNegotiation: (offer: Offer) => void;
	onOpenAssignments: () => void;
}

export function ContractorOfferCard({
	offer,
	isExpanded,
	detail,
	isLoadingDetail,
	categoryNameById,
	locationByDistrictId,
	onToggleDetails,
	onRequestWithdraw,
	onOpenNegotiation,
	onOpenAssignments,
}: ContractorOfferCardProps) {
	const isSubmitted = offer.status === 'SUBMITTED';
	const isAccepted = offer.status === 'ACCEPTED';
	const canRenegotiate =
		offer.status === 'SUBMITTED' ||
		offer.status === 'REJECTED' ||
		offer.status === 'WITHDRAWN';

	return (
		<li
			className={`sr-offer-card${isSubmitted ? ' sr-offer-card-pending' : ''}${isAccepted ? ' sr-offer-card-accepted' : ''}${offer.status === 'REJECTED' ? ' sr-offer-card-rejected' : ''}${offer.status === 'WITHDRAWN' || offer.status === 'CANCELLED' ? ' sr-offer-card-inactive' : ''}${isExpanded ? ' role-card-expanded' : ''}`}
		>
			<div className="sr-offer-card-top">
				<div>
					<span className="client-request-id">
						Oferta #{offer.id} • Zlecenie #{offer.serviceRequestId}
					</span>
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
					<p className="sr-offer-message-label">Twoja wiadomość:</p>
					<p className="sr-offer-message-text">{offer.message}</p>
				</div>
			)}

			{isExpanded && detail && (
				<section className="role-card-expanded-body" aria-label="Szczegóły wybranej oferty">
					{detail.listing ? (
						<div className="role-highlight-box">
							<p>
								<strong>Zgłoszenie:</strong>{' '}
								{categoryNameById.get(detail.listing.categoryId) ??
									`Kategoria #${detail.listing.categoryId}`}{' '}
								•{' '}
								{locationByDistrictId.get(detail.listing.districtId) ??
									`Dzielnica #${detail.listing.districtId}`}
							</p>
							<p>{detail.listing.description}</p>
							{detail.listing.estimateMinMinor != null &&
								detail.listing.estimateMaxMinor != null && (
									<p>
										<strong>Wycena wstępna:</strong>{' '}
										{formatPln(detail.listing.estimateMinMinor)} –{' '}
										{formatPln(detail.listing.estimateMaxMinor)}
									</p>
								)}
						</div>
					) : (
						detail.requestClosedNote && (
							<p className="sr-assignment-info-note">{detail.requestClosedNote}</p>
						)
					)}
				</section>
			)}

			<div className="role-card-actions">
				<button
					type="button"
					className="cc-btn cc-btn-secondary"
					disabled={!isExpanded && isLoadingDetail}
					onClick={() => onToggleDetails(offer.id)}
				>
					{isExpanded ? 'Zamknij podgląd' : 'Szczegóły zlecenia'}
				</button>
				{isSubmitted && (
					<button
						type="button"
						className="cc-btn cc-btn-danger"
						onClick={() => onRequestWithdraw(offer)}
					>
						Wycofaj ofertę
					</button>
				)}
				{canRenegotiate && (
					<button
						type="button"
						className="cc-btn cc-btn-primary"
						onClick={() => onOpenNegotiation(offer)}
					>
						{isSubmitted ? 'Negocjuj ofertę' : 'Złóż kontrofertę'}
					</button>
				)}
				{isAccepted && (
					<button
						type="button"
						className="cc-btn cc-btn-primary"
						onClick={onOpenAssignments}
					>
						Przejdź do realizacji →
					</button>
				)}
			</div>
		</li>
	);
}
