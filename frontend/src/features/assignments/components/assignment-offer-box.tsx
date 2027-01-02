import type { AssignmentStatus } from '@/api/generated/assignments-model';
import type { Offer } from '@/api/generated/offers-model';
import { formatDateTime, formatDurationMinutes, formatPln } from '@/utils/format';
import {
	ASSIGNMENT_DECISION_CHANNEL_LABELS,
	ASSIGNMENT_OFFER_STATUS_LABELS,
	ASSIGNMENT_OFFER_STATUS_TONES,
} from '../utils/constants';

export interface AssignmentOfferBoxProps {
	offerId: number;
	offer: Offer | null;
	isLoading: boolean;
	error: string | null;
	onRetry: () => void;
	variant?: 'client' | 'contractor';
	assignmentStatus?: AssignmentStatus;
}

export function AssignmentOfferBox({
	offerId,
	offer,
	isLoading,
	error,
	onRetry,
	variant = 'client',
	assignmentStatus,
}: AssignmentOfferBoxProps) {
	const isContractor = variant === 'contractor';

	return (
		<div className="role-highlight-box" aria-label="Powiązana oferta">
			<div className="role-detail-header">
				<h4 className="sr-offers-heading">Zaakceptowana oferta #{offerId}</h4>
				{offer && (
					<div className="role-card-badge-group">
						<span
							className={`sr-offer-badge sr-offer-badge-${ASSIGNMENT_OFFER_STATUS_TONES[offer.status]}`}
						>
							{ASSIGNMENT_OFFER_STATUS_LABELS[offer.status]}
						</span>
						{isContractor && assignmentStatus === 'COMPLETED' && (
							<span className="sr-assignment-badge sr-assignment-badge-success">
								Realizacja zakończona
							</span>
						)}
						{isContractor && assignmentStatus === 'CANCELLED' && (
							<span className="sr-assignment-badge sr-assignment-badge-neutral">
								Realizacja anulowana
							</span>
						)}
					</div>
				)}
			</div>

			{isLoading && (
				<p className="sr-assignment-info-note">
					{isContractor
						? 'Ładowanie szczegółów oferty...'
						: 'Ładowanie szczegółów zaakceptowanej oferty...'}
				</p>
			)}

			{!isLoading && error && (
				<div className="role-quick-pills" role="alert">
					<span>{error}</span>
					<button
						type="button"
						className={isContractor ? 'client-action-btn' : 'sr-assignment-retry-btn'}
						onClick={onRetry}
					>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && offer && (
				<>
					<dl className="sr-offer-meta">
						<div className="sr-offer-meta-item">
							<dt>Cena z oferty:</dt>
							<dd>{formatPln(offer.priceMinor)}</dd>
						</div>
						<div className="sr-offer-meta-item">
							<dt>{isContractor ? 'Zaproponowany termin:' : 'Proponowany termin:'}</dt>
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
								<dt>Zaakceptowano:</dt>
								<dd>
									{formatDateTime(offer.decidedAt)}
									{offer.decidedVia
										? ` (${ASSIGNMENT_DECISION_CHANNEL_LABELS[offer.decidedVia]})`
										: ''}
								</dd>
							</div>
						)}
					</dl>
					{offer.message && (
						<div className="sr-offer-message">
							<p className="sr-offer-message-label">
								{isContractor
									? 'Twoja wiadomość z oferty:'
									: 'Wiadomość od wykonawcy:'}
							</p>
							<p className="sr-offer-message-text">{offer.message}</p>
						</div>
					)}
				</>
			)}
		</div>
	);
}
