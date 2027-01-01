import type { Offer } from '@/api/generated/offers-model';
import type { ServiceRequest } from '@/api/generated/service-requests-model';
import { formatClientName, formatDateTime, formatPln } from '@/utils/format';
import {
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
} from '../utils/constants';
import { AdminRequestDetailBody } from './admin-request-detail-body';

export interface AdminRequestCardProps {
	detail: ServiceRequest;
	categoryName: string;
	location: string;
	locationByDistrictId: Map<number, string>;
	isExpanded: boolean;
	isLoadingDetail: boolean;
	requestOffers: readonly Offer[];
	onToggleDetails: (requestId: number) => void;
	onInspectClientConsents?: (clientId: number) => void;
	onOpenCancelModal: () => void;
	onOfferDecision: (type: 'accept' | 'reject', offer: Offer) => void;
}

export function AdminRequestCard({
	detail,
	categoryName,
	location,
	locationByDistrictId,
	isExpanded,
	isLoadingDetail,
	requestOffers,
	onToggleDetails,
	onInspectClientConsents,
	onOpenCancelModal,
	onOfferDecision,
}: AdminRequestCardProps) {
	return (
		<li className={`client-request-card${isExpanded ? ' role-card-expanded' : ''}`}>
			<div className="client-request-card-top">
				<div className="client-request-title-group">
					<span className="client-request-id">Zlecenie #{detail.id}</span>
					<h3 className="client-request-category">{categoryName}</h3>
				</div>
				<span
					className={`client-status-badge client-status-badge-${SERVICE_REQUEST_STATUS_TONES[detail.status]}`}
				>
					{SERVICE_REQUEST_STATUS_LABELS[detail.status]}
				</span>
			</div>

			<p className="client-request-description">{detail.description}</p>

			<dl className="client-request-meta">
				<div className="client-request-meta-item">
					<dt>Klient:</dt>
					<dd>
						{formatClientName(detail.client)} ({detail.client.phone})
					</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Lokalizacja:</dt>
					<dd>{location}</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Szacunkowy koszt:</dt>
					<dd>
						{detail.estimateMinMinor != null && detail.estimateMaxMinor != null
							? `${formatPln(detail.estimateMinMinor)} – ${formatPln(detail.estimateMaxMinor)}`
							: 'Brak wyceny'}
					</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Data zgłoszenia:</dt>
					<dd>{formatDateTime(detail.createdAt)}</dd>
				</div>
			</dl>

			{isExpanded && (
				<section
					className="role-card-expanded-body"
					aria-label={`Szczegóły zgłoszenia #${detail.id}`}
				>
					<AdminRequestDetailBody
						detail={detail}
						isInline
						locationByDistrictId={locationByDistrictId}
						requestOffers={requestOffers}
						onInspectClientConsents={onInspectClientConsents}
						onOpenCancelModal={onOpenCancelModal}
						onOfferDecision={onOfferDecision}
					/>
				</section>
			)}

			<div className="role-card-actions">
				<button
					type="button"
					className={isExpanded ? 'cc-btn cc-btn-secondary' : 'cc-btn cc-btn-primary'}
					disabled={!isExpanded && isLoadingDetail}
					onClick={() => onToggleDetails(detail.id)}
				>
					{isExpanded ? 'Zamknij szczegóły' : 'Szczegóły i oferty'}
				</button>
			</div>
		</li>
	);
}
