import type { Assignment } from '@/api/generated/assignments-model';
import { formatClientAddress, formatClientName } from '@/utils/format';
import type { AssignmentActionType } from '../api/assignments-api';
import { ASSIGNMENT_STATUS_LABELS, ASSIGNMENT_STATUS_TONES } from '../utils/constants';
import { AssignmentSummaryCard } from './assignment-summary-card';

export interface AdminAssignmentDetailPanelProps {
	assignment: Assignment;
	categoryName: string;
	locationByDistrictId: Map<number, string>;
	onClose: () => void;
	onInspectServiceRequest?: (serviceRequestId: number) => void;
	onOpenAction: (assignment: Assignment, action: AssignmentActionType) => void;
}

export function AdminAssignmentDetailPanel({
	assignment,
	categoryName,
	locationByDistrictId,
	onClose,
	onInspectServiceRequest,
	onOpenAction,
}: AdminAssignmentDetailPanelProps) {
	const canConfirmWork = assignment.status === 'ASSIGNED' || assignment.status === 'IN_PROGRESS';
	const canConfirmQuality = assignment.status === 'WORK_CONFIRMED';
	const canCancel =
		assignment.status === 'ASSIGNED' ||
		assignment.status === 'IN_PROGRESS' ||
		assignment.status === 'UNDER_REVIEW';

	return (
		<section
			className="role-detail-panel"
			aria-label={`Szczegóły realizacji #${assignment.id}`}
		>
			<div className="role-detail-header">
				<div>
					<span className="client-request-id">
						Realizacja #{assignment.id} • Zlecenie #{assignment.serviceRequestId}
					</span>
					<h3 className="client-request-category">{categoryName}</h3>
				</div>
				<div className="role-card-badge-group">
					<span
						className={`sr-assignment-badge sr-assignment-badge-${ASSIGNMENT_STATUS_TONES[assignment.status]}`}
					>
						{ASSIGNMENT_STATUS_LABELS[assignment.status]}
					</span>
					<button type="button" className="cc-btn cc-btn-secondary" onClick={onClose}>
						Zamknij szczegóły
					</button>
				</div>
			</div>

			<p className="sr-details-description">{assignment.description}</p>

			<AssignmentSummaryCard assignment={assignment} />

			{assignment.client && (
				<dl className="sr-details-grid">
					<div className="sr-details-item">
						<dt>Klient</dt>
						<dd>{formatClientName(assignment.client)}</dd>
					</div>
					<div className="sr-details-item">
						<dt>Telefon klienta</dt>
						<dd>
							<a
								href={`tel:${assignment.client.phone}`}
								className="sr-assignment-phone-link"
							>
								{assignment.client.phone}
							</a>
						</dd>
					</div>
					<div className="sr-details-item sr-details-item-full">
						<dt>Adres klienta</dt>
						<dd>
							{formatClientAddress(
								assignment.client,
								locationByDistrictId.get(assignment.client.districtId)
							)}
						</dd>
					</div>
					{assignment.cancelReason && (
						<div className="sr-details-item sr-details-item-full">
							<dt>Powód anulowania</dt>
							<dd>{assignment.cancelReason}</dd>
						</div>
					)}
				</dl>
			)}

			<div className="role-card-actions">
				{onInspectServiceRequest && (
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => onInspectServiceRequest(assignment.serviceRequestId)}
					>
						Zobacz zlecenie #{assignment.serviceRequestId}
					</button>
				)}
				{canConfirmWork && (
					<>
						<button
							type="button"
							className="sr-assignment-btn-danger-secondary"
							onClick={() => onOpenAction(assignment, 'work-no')}
						>
							P1: Praca niewykonana
						</button>
						<button
							type="button"
							className="sr-assignment-btn-confirm"
							onClick={() => onOpenAction(assignment, 'work-yes')}
						>
							P1: Potwierdź wykonanie
						</button>
					</>
				)}
				{canConfirmQuality && (
					<>
						<button
							type="button"
							className="sr-assignment-btn-danger-secondary"
							onClick={() => onOpenAction(assignment, 'quality-dispute')}
						>
							P2: Otwórz reklamację
						</button>
						<button
							type="button"
							className="sr-assignment-btn-confirm"
							onClick={() => onOpenAction(assignment, 'quality-ok')}
						>
							P2: Jakość OK (zakończ)
						</button>
					</>
				)}
				{canCancel && (
					<button
						type="button"
						className="sr-assignment-cancel-btn"
						onClick={() => onOpenAction(assignment, 'cancel')}
					>
						Anuluj realizację
					</button>
				)}
			</div>
		</section>
	);
}
