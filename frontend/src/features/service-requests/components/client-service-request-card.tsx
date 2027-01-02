import { Link } from 'react-router-dom';
import type { ServiceRequest } from '@/api/generated/service-requests-model';
import { paths } from '@/config/paths';
import { formatClientName, formatDateTime, formatPln } from '@/utils/format';
import {
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
	formatPendingOffersBadgeLabel,
} from '../utils/constants';

export interface ClientServiceRequestCardProps {
	request: ServiceRequest;
	categoryName: string;
	location: string;
	pendingOffersCount: number;
}

export function ClientServiceRequestCard({
	request,
	categoryName,
	location,
	pendingOffersCount,
}: ClientServiceRequestCardProps) {
	const statusLabel = SERVICE_REQUEST_STATUS_LABELS[request.status];
	const statusTone = SERVICE_REQUEST_STATUS_TONES[request.status];
	const hasEstimate =
		request.estimateMinMinor != null && request.estimateMaxMinor != null;
	const detailHref = paths.app.requestDetails.getHref(request.id);

	return (
		<li
			className={`client-request-card${pendingOffersCount > 0 ? ' client-request-card-attention' : ''}`}
		>
			<div className="client-request-card-top">
				<div className="client-request-title-group">
					<span className="client-request-id">Zlecenie #{request.id}</span>
					<h3 className="client-request-category">{categoryName}</h3>
				</div>
				{pendingOffersCount > 0 ? (
					<Link to={detailHref} className="client-status-badge client-status-badge-offer">
						<span className="client-offer-alert-icon" aria-hidden="true">
							!
						</span>
						{formatPendingOffersBadgeLabel(pendingOffersCount)}
					</Link>
				) : (
					<span className={`client-status-badge client-status-badge-${statusTone}`}>
						{statusLabel}
					</span>
				)}
			</div>

			<p className="client-request-description">{request.description}</p>

			<dl className="client-request-meta">
				<div className="client-request-meta-item">
					<dt>Dla:</dt>
					<dd>{formatClientName(request.client)}</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Lokalizacja:</dt>
					<dd>{location}</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Szacunkowy koszt:</dt>
					<dd>
						{hasEstimate
							? `${formatPln(request.estimateMinMinor!)} – ${formatPln(request.estimateMaxMinor!)}`
							: 'Oczekuje na wycenę'}
					</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Data zgłoszenia:</dt>
					<dd>{formatDateTime(request.createdAt)}</dd>
				</div>
			</dl>

			<div className="client-request-card-footer">
				<Link to={detailHref} className="client-details-link">
					Zobacz szczegóły →
				</Link>
			</div>
		</li>
	);
}
