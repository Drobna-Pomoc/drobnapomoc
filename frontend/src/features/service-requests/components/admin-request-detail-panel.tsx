import type { Offer } from '@/api/generated/offers-model';
import type { ServiceRequest } from '@/api/generated/service-requests-model';
import {
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
} from '../utils/constants';
import { AdminRequestDetailBody } from './admin-request-detail-body';

export interface AdminRequestDetailPanelProps {
	request: ServiceRequest;
	categoryName: string;
	locationByDistrictId: Map<number, string>;
	requestOffers: Offer[];
	onClose: () => void;
	onInspectClientConsents?: (clientId: number) => void;
	onOpenCancelModal: () => void;
	onOfferDecision: (type: 'accept' | 'reject', offer: Offer) => void;
}

export function AdminRequestDetailPanel({
	request,
	categoryName,
	locationByDistrictId,
	requestOffers,
	onClose,
	onInspectClientConsents,
	onOpenCancelModal,
	onOfferDecision,
}: AdminRequestDetailPanelProps) {
	return (
		<section className="role-detail-panel" aria-label={`Szczegóły zgłoszenia #${request.id}`}>
			<div className="role-detail-header">
				<div>
					<span className="client-request-id">Zlecenie #{request.id}</span>
					<h3 className="client-request-category">{categoryName}</h3>
				</div>
				<div className="role-card-badge-group">
					<span
						className={`client-status-badge client-status-badge-${SERVICE_REQUEST_STATUS_TONES[request.status]}`}
					>
						{SERVICE_REQUEST_STATUS_LABELS[request.status]}
					</span>
					<button type="button" className="cc-btn cc-btn-secondary" onClick={onClose}>
						Zamknij szczegóły
					</button>
				</div>
			</div>

			<p className="sr-details-description">{request.description}</p>

			<AdminRequestDetailBody
				detail={request}
				isInline={false}
				locationByDistrictId={locationByDistrictId}
				requestOffers={requestOffers}
				onInspectClientConsents={onInspectClientConsents}
				onOpenCancelModal={onOpenCancelModal}
				onOfferDecision={onOfferDecision}
			/>
		</section>
	);
}
