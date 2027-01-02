import type { Offer } from '@/api/generated/offers-model';
import type { ServiceRequest } from '@/api/generated/service-requests-model';
import {
	formatClientAddress,
	formatClientName,
	formatDateTime,
	formatPln,
} from '@/utils/format';
import {
	NOTIFY_TARGET_LABELS,
	REQUEST_CHANNEL_LABELS,
	isCancellableServiceRequestStatus,
} from '../utils/constants';
import { AdminRequestOfferItem } from './admin-request-offer-item';

export interface AdminRequestDetailBodyProps {
	detail: ServiceRequest;
	isInline: boolean;
	locationByDistrictId: Map<number, string>;
	requestOffers: readonly Offer[];
	onInspectClientConsents?: (clientId: number) => void;
	onOpenCancelModal: () => void;
	onOfferDecision: (type: 'accept' | 'reject', offer: Offer) => void;
}

export function AdminRequestDetailBody({
	detail,
	isInline,
	locationByDistrictId,
	requestOffers,
	onInspectClientConsents,
	onOpenCancelModal,
	onOfferDecision,
}: AdminRequestDetailBodyProps) {
	return (
		<>
			<dl className="sr-details-grid">
				{!isInline && (
					<div className="sr-details-item">
						<dt>Klient</dt>
						<dd>
							{formatClientName(detail.client)} (ID #{detail.clientId})
						</dd>
					</div>
				)}
				<div className="sr-details-item">
					<dt>Telefon klienta</dt>
					<dd>
						<a
							href={`tel:${detail.client.phone}`}
							className="sr-assignment-phone-link"
						>
							{detail.client.phone}
						</a>
					</dd>
				</div>
				{isInline && (
					<div className="sr-details-item">
						<dt>ID profilu klienta</dt>
						<dd>#{detail.clientId}</dd>
					</div>
				)}
				<div className="sr-details-item sr-details-item-full">
					<dt>Adres</dt>
					<dd>
						{formatClientAddress(
							detail.client,
							locationByDistrictId.get(detail.client.districtId)
						)}
					</dd>
				</div>
				<div className="sr-details-item">
					<dt>Kanał / Powiadomienia</dt>
					<dd>
						{REQUEST_CHANNEL_LABELS[detail.channel]} •{' '}
						{NOTIFY_TARGET_LABELS[detail.notifyTarget]}
					</dd>
				</div>
				{!isInline && (
					<div className="sr-details-item">
						<dt>Szacunkowy koszt</dt>
						<dd>
							{detail.estimateMinMinor != null && detail.estimateMaxMinor != null
								? `${formatPln(detail.estimateMinMinor)} – ${formatPln(detail.estimateMaxMinor)}`
								: 'Brak wyceny'}
						</dd>
					</div>
				)}
				<div className="sr-details-item">
					<dt>{isInline ? 'Wygasa' : 'Utworzono / Wygasa'}</dt>
					<dd>
						{isInline
							? formatDateTime(detail.expiresAt)
							: `${formatDateTime(detail.createdAt)} / ${formatDateTime(detail.expiresAt)}`}
					</dd>
				</div>
				{(detail.preferredFrom || detail.preferredTo) && (
					<div className="sr-details-item">
						<dt>Preferowany termin</dt>
						<dd>
							{detail.preferredFrom ? formatDateTime(detail.preferredFrom) : 'od zaraz'}{' '}
							– {detail.preferredTo ? formatDateTime(detail.preferredTo) : 'bez limitu'}
						</dd>
					</div>
				)}
				{detail.cancelReason && (
					<div className="sr-details-item sr-details-item-full">
						<dt>Powód anulowania</dt>
						<dd>{detail.cancelReason}</dd>
					</div>
				)}
			</dl>

			{onInspectClientConsents && (
				<div className="role-card-actions">
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => onInspectClientConsents(detail.clientId)}
					>
						Zgody RODO klienta #{detail.clientId}
					</button>
				</div>
			)}

			{isCancellableServiceRequestStatus(detail.status) && (
				<div className="sr-details-danger-zone">
					<div>
						<p className="sr-details-danger-title">
							Anulowanie zgłoszenia w imieniu klienta
						</p>
						<p className="sr-details-danger-text">
							Otwarte zgłoszenie może zostać anulowane przez administratora lub
							konsultanta.
						</p>
					</div>
					<button
						type="button"
						className="sr-details-cancel-btn"
						onClick={onOpenCancelModal}
					>
						Anuluj zgłoszenie
					</button>
				</div>
			)}

			<div className="sr-offers-section">
				<h4 className="sr-offers-heading">
					Oferty dla zgłoszenia #{detail.id} ({requestOffers.length})
				</h4>
				{requestOffers.length === 0 ? (
					<p className="sr-offers-empty">Brak ofert dla tego zgłoszenia.</p>
				) : (
					<ul className="sr-offers-list">
						{requestOffers.map((offer) => (
							<AdminRequestOfferItem
								key={offer.id}
								offer={offer}
								canDecideOnRequest={isCancellableServiceRequestStatus(detail.status)}
								onAccept={(selected) => onOfferDecision('accept', selected)}
								onReject={(selected) => onOfferDecision('reject', selected)}
							/>
						))}
					</ul>
				)}
			</div>
		</>
	);
}
