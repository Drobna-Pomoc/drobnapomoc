import type { Complaint } from '@/api/generated/complaints-model';
import { formatDateTime } from '@/utils/format';
import {
	COMPLAINT_DECISION_LABELS,
	COMPLAINT_STATUS_LABELS,
	COMPLAINT_STATUS_TONES,
} from '../utils/constants';

export interface ComplaintDetailPanelProps {
	complaint: Complaint;
	onClose: () => void;
	onInspectServiceRequest?: (serviceRequestId: number) => void;
}

export function ComplaintDetailPanel({
	complaint,
	onClose,
	onInspectServiceRequest,
}: ComplaintDetailPanelProps) {
	return (
		<section
			className="role-detail-panel"
			aria-label={`Szczegóły reklamacji #${complaint.id}`}
		>
			<div className="role-detail-header">
				<div>
					<span className="client-request-id">
						Reklamacja #{complaint.id} • Realizacja #{complaint.assignmentId}
					</span>
					<h3 className="client-request-category">
						Zlecenie #{complaint.serviceRequestId} • Wykonawca #{complaint.contractorId}
					</h3>
				</div>
				<div className="role-card-badge-group">
					<span
						className={`sr-assignment-badge sr-assignment-badge-${COMPLAINT_STATUS_TONES[complaint.status]}`}
					>
						{COMPLAINT_STATUS_LABELS[complaint.status]}
					</span>
					<button type="button" className="cc-btn cc-btn-secondary" onClick={onClose}>
						Zamknij szczegóły
					</button>
				</div>
			</div>

			<p className="sr-complaint-description">{complaint.description}</p>

			<dl className="sr-assignment-grid">
				<div className="sr-assignment-item">
					<dt>Data otwarcia</dt>
					<dd>{formatDateTime(complaint.openedAt)}</dd>
				</div>
				{complaint.handledBy != null && (
					<div className="sr-assignment-item">
						<dt>Prowadzący (ID)</dt>
						<dd>#{complaint.handledBy}</dd>
					</div>
				)}
				{complaint.decision && (
					<div className="sr-assignment-item">
						<dt>Decyzja</dt>
						<dd className="sr-complaint-decision">
							{COMPLAINT_DECISION_LABELS[complaint.decision]}
						</dd>
					</div>
				)}
				{complaint.closedAt && (
					<div className="sr-assignment-item">
						<dt>Data zamknięcia</dt>
						<dd>{formatDateTime(complaint.closedAt)}</dd>
					</div>
				)}
				{complaint.decisionNote && (
					<div className="sr-assignment-item sr-assignment-item-full">
						<dt>Uzasadnienie decyzji</dt>
						<dd>{complaint.decisionNote}</dd>
					</div>
				)}
			</dl>

			{onInspectServiceRequest && (
				<div className="role-card-actions">
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => onInspectServiceRequest(complaint.serviceRequestId)}
					>
						Zobacz zlecenie #{complaint.serviceRequestId}
					</button>
				</div>
			)}
		</section>
	);
}
