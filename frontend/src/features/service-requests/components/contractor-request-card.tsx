import type { Offer } from '@/api/generated/offers-model';
import type { ServiceRequestListing } from '@/api/generated/service-requests-model';
import { formatDateTime, formatPln } from '@/utils/format';
import {
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
	SR_OFFER_STATUS_LABELS,
} from '../utils/constants';

export interface ContractorRequestCardProps {
	listing: ServiceRequestListing;
	categoryName: string;
	location: string;
	activeOffer?: Offer;
	previousOffer?: Offer;
	onOpenProposal: (listing: ServiceRequestListing) => void;
	onRequestWithdraw: (offer: Offer) => void;
}

export function ContractorRequestCard({
	listing,
	categoryName,
	location,
	activeOffer,
	previousOffer,
	onOpenProposal,
	onRequestWithdraw,
}: ContractorRequestCardProps) {
	const hasEstimate =
		listing.estimateMinMinor != null && listing.estimateMaxMinor != null;

	return (
		<li
			className={`client-request-card${activeOffer ? ' client-request-card-attention' : ''}`}
		>
			<div className="client-request-card-top">
				<div className="client-request-title-group">
					<span className="client-request-id">Zlecenie #{listing.id}</span>
					<h3 className="client-request-category">{categoryName}</h3>
				</div>
				<div className="role-card-badge-group">
					{activeOffer && (
						<span className="client-status-badge client-status-badge-warning">
							Twoja oferta: {formatPln(activeOffer.priceMinor)}
						</span>
					)}
					{!activeOffer && previousOffer && (
						<span className="client-status-badge client-status-badge-neutral">
							Poprzednia: {SR_OFFER_STATUS_LABELS[previousOffer.status]}
						</span>
					)}
					<span
						className={`client-status-badge client-status-badge-${SERVICE_REQUEST_STATUS_TONES[listing.status]}`}
					>
						{SERVICE_REQUEST_STATUS_LABELS[listing.status]}
					</span>
				</div>
			</div>

			<p className="client-request-description">{listing.description}</p>

			<dl className="client-request-meta">
				<div className="client-request-meta-item">
					<dt>Lokalizacja:</dt>
					<dd>{location}</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Szacunkowy koszt:</dt>
					<dd>
						{hasEstimate
							? `${formatPln(listing.estimateMinMinor!)} – ${formatPln(listing.estimateMaxMinor!)}`
							: 'Brak wyceny wstępnej'}
					</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Preferowany termin:</dt>
					<dd>
						{listing.preferredFrom || listing.preferredTo
							? `${listing.preferredFrom ? formatDateTime(listing.preferredFrom) : 'dowolny'} – ${listing.preferredTo ? formatDateTime(listing.preferredTo) : 'dowolny'}`
							: 'Elastyczny'}
					</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Wygasa:</dt>
					<dd>{formatDateTime(listing.expiresAt)}</dd>
				</div>
			</dl>

			<div className="role-card-actions">
				{activeOffer ? (
					<>
						<button
							type="button"
							className="cc-btn cc-btn-danger"
							onClick={() => onRequestWithdraw(activeOffer)}
						>
							Wycofaj ofertę
						</button>
						<button
							type="button"
							className="cc-btn cc-btn-primary"
							onClick={() => onOpenProposal(listing)}
						>
							Negocjuj ofertę
						</button>
					</>
				) : (
					<button
						type="button"
						className="cc-btn cc-btn-primary"
						onClick={() => onOpenProposal(listing)}
					>
						{previousOffer ? 'Złóż kontrofertę' : 'Weź zlecenie / Złóż ofertę'}
					</button>
				)}
			</div>
		</li>
	);
}
