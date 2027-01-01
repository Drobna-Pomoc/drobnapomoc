import type { Assignment } from '@/api/generated/assignments-model';
import {
	formatClientAddress,
	formatClientName,
	formatDateTime,
	formatPln,
} from '@/utils/format';
import type { AssignmentActionType } from '../api/assignments-api';
import { ASSIGNMENT_STATUS_LABELS, ASSIGNMENT_STATUS_TONES } from '../utils/constants';
import { AssignmentSummaryCard } from './assignment-summary-card';

export interface AdminAssignmentCardProps {
	assignment: Assignment;
	categoryName: string;
	locationByDistrictId: Map<number, string>;
	isExpanded: boolean;
	onToggleInspect: (assignmentId: number) => void;
	onInspectServiceRequest?: (serviceRequestId: number) => void;
	onOpenAction: (assignment: Assignment, action: AssignmentActionType) => void;
}

export function AdminAssignmentCard({
	assignment,
	categoryName,
	locationByDistrictId,
	isExpanded,
	onToggleInspect,
	onInspectServiceRequest,
	onOpenAction,
}: AdminAssignmentCardProps) {
	const canConfirmWork = assignment.status === 'ASSIGNED' || assignment.status === 'IN_PROGRESS';
	const canConfirmQuality = assignment.status === 'WORK_CONFIRMED';
	const canCancel =
		assignment.status === 'ASSIGNED' ||
		assignment.status === 'IN_PROGRESS' ||
		assignment.status === 'UNDER_REVIEW';

	return (
		<li className={`client-request-card${isExpanded ? ' role-card-expanded' : ''}`}>
			<div className="client-request-card-top">
				<div className="client-request-title-group">
					<span className="client-request-id">
						Realizacja #{assignment.id} • Zlecenie #{assignment.serviceRequestId}
					</span>
					<h3 className="client-request-category">{categoryName}</h3>
				</div>
				<span
					className={`sr-assignment-badge sr-assignment-badge-${ASSIGNMENT_STATUS_TONES[assignment.status]}`}
				>
					{ASSIGNMENT_STATUS_LABELS[assignment.status]}
				</span>
			</div>

			<p className="client-request-description">{assignment.description}</p>

			{isExpanded ? (
				<section
					className="role-card-expanded-body"
					aria-label={`Szczegóły realizacji #${assignment.id}`}
				>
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
				</section>
			) : (
				<dl className="client-request-meta">
					<div className="client-request-meta-item">
						<dt>Wykonawca:</dt>
						<dd>
							{formatClientName(assignment.contractor)} ({assignment.contractor.phone}
							)
						</dd>
					</div>
					{assignment.client && (
						<div className="client-request-meta-item">
							<dt>Klient:</dt>
							<dd>
								{formatClientName(assignment.client)} ({assignment.client.phone})
							</dd>
						</div>
					)}
					<div className="client-request-meta-item">
						<dt>Termin wizyty:</dt>
						<dd>{formatDateTime(assignment.scheduledStart)}</dd>
					</div>
					<div className="client-request-meta-item">
						<dt>Cena:</dt>
						<dd>{formatPln(assignment.priceMinor)}</dd>
					</div>
				</dl>
			)}

			<div className="role-card-actions">
				<button
					type="button"
					className="cc-btn cc-btn-secondary"
					onClick={() => onToggleInspect(assignment.id)}
				>
					{isExpanded ? 'Zamknij szczegóły' : 'Szczegóły'}
				</button>
				{isExpanded && onInspectServiceRequest && (
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => onInspectServiceRequest(assignment.serviceRequestId)}
					>
						Zobacz zlecenie #{assignment.serviceRequestId}
					</button>
				)}
				{canConfirmWork &&
					(isExpanded ? (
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
					) : (
						<button
							type="button"
							className="cc-btn cc-btn-primary"
							onClick={() => onOpenAction(assignment, 'work-yes')}
						>
							P1: Praca wykonana
						</button>
					))}
				{canConfirmQuality &&
					(isExpanded ? (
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
					) : (
						<button
							type="button"
							className="cc-btn cc-btn-primary"
							onClick={() => onOpenAction(assignment, 'quality-ok')}
						>
							P2: Jakość OK
						</button>
					))}
				{canCancel && (
					<button
						type="button"
						className={
							isExpanded ? 'sr-assignment-cancel-btn' : 'cc-btn cc-btn-danger'
						}
						onClick={() => onOpenAction(assignment, 'cancel')}
					>
						{isExpanded ? 'Anuluj realizację' : 'Anuluj'}
					</button>
				)}
			</div>
		</li>
	);
}
