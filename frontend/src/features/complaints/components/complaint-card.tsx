import type { Complaint } from '@/api/generated/complaints-model';
import { formatDateTime } from '@/utils/format';
import {
	COMPLAINT_DECISION_LABELS,
	COMPLAINT_STATUS_LABELS,
	COMPLAINT_STATUS_TONES,
} from '../utils/constants';

export interface ComplaintCardProps {
	complaint: Complaint;
	isExpanded: boolean;
	isSubmitting: boolean;
	onToggleDetails: (complaintId: number) => void;
	onStartReview: (complaint: Complaint) => void;
	onOpenCloseModal: (complaint: Complaint) => void;
	onInspectServiceRequest?: (serviceRequestId: number) => void;
}

export function ComplaintCard({
	complaint,
	isExpanded,
	isSubmitting,
	onToggleDetails,
	onStartReview,
	onOpenCloseModal,
	onInspectServiceRequest,
}: ComplaintCardProps) {
	return (
		<li className={`sr-complaint-card${isExpanded ? ' role-card-expanded' : ''}`}>
			<div className="sr-complaint-header">
				<div>
					<span className="client-request-id">
						Reklamacja #{complaint.id} • Realizacja #{complaint.assignmentId} • Zlecenie
						#{complaint.serviceRequestId}
					</span>
					<h3 className="sr-complaint-heading">Wykonawca #{complaint.contractorId}</h3>
				</div>
				<span
					className={`sr-assignment-badge sr-assignment-badge-${COMPLAINT_STATUS_TONES[complaint.status]}`}
				>
					{COMPLAINT_STATUS_LABELS[complaint.status]}
				</span>
			</div>

			<p className="sr-complaint-description">{complaint.description}</p>

			<dl className="client-request-meta">
				<div className="client-request-meta-item">
					<dt>Otwarto:</dt>
					<dd>{formatDateTime(complaint.openedAt)}</dd>
				</div>
				{complaint.decision && (
					<div className="client-request-meta-item">
						<dt>Decyzja:</dt>
						<dd>{COMPLAINT_DECISION_LABELS[complaint.decision]}</dd>
					</div>
				)}
				{complaint.decisionNote && (
					<div className="client-request-meta-item cc-meta-full">
						<dt>Uzasadnienie:</dt>
						<dd>{complaint.decisionNote}</dd>
					</div>
				)}
			</dl>

			{isExpanded && (
				<section
					className="role-card-expanded-body"
					aria-label={`Szczegóły reklamacji #${complaint.id}`}
				>
					<dl className="sr-assignment-grid">
						<div className="sr-assignment-item">
							<dt>Prowadzący (ID)</dt>
							<dd>
								{complaint.handledBy != null
									? `#${complaint.handledBy}`
									: 'Nieprzypisany'}
							</dd>
						</div>
						{complaint.closedAt && (
							<div className="sr-assignment-item">
								<dt>Data zamknięcia</dt>
								<dd>{formatDateTime(complaint.closedAt)}</dd>
							</div>
						)}
					</dl>
				</section>
			)}

			<div className="role-card-actions">
				<button
					type="button"
					className="cc-btn cc-btn-secondary"
					onClick={() => onToggleDetails(complaint.id)}
				>
					{isExpanded ? 'Zamknij szczegóły' : 'Szczegóły'}
				</button>
				{isExpanded && onInspectServiceRequest && (
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => onInspectServiceRequest(complaint.serviceRequestId)}
					>
						Zobacz zlecenie #{complaint.serviceRequestId}
					</button>
				)}
				{complaint.status === 'OPEN' && (
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						disabled={isSubmitting}
						onClick={() => onStartReview(complaint)}
					>
						Rozpocznij rozpatrywanie
					</button>
				)}
				{complaint.status !== 'CLOSED' && (
					<button
						type="button"
						className="cc-btn cc-btn-primary"
						onClick={() => onOpenCloseModal(complaint)}
					>
						Zamknij reklamację
					</button>
				)}
			</div>
		</li>
	);
}
