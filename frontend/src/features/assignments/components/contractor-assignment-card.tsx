import type { Assignment } from '@/api/generated/assignments-model';
import type { Complaint } from '@/api/generated/complaints-model';
import type { Offer } from '@/api/generated/offers-model';
import {
	formatClientAddress,
	formatClientName,
	formatDateTime,
	formatPln,
} from '@/utils/format';
import {
	ASSIGNMENT_STATUS_LABELS,
	ASSIGNMENT_STATUS_TONES,
	formatVisitCode,
} from '../utils/constants';
import { AssignmentComplaintBox } from './assignment-complaint-box';
import { AssignmentOfferBox } from './assignment-offer-box';

export interface ContractorAssignmentCardProps {
	assignment: Assignment;
	categoryName: string;
	locationByDistrictId: Map<number, string>;
	isExpanded: boolean;
	isSubmittingAction: boolean;
	selectedOffer: Offer | null;
	isLoadingOffer: boolean;
	offerError: string | null;
	complaint: Complaint | null;
	isLoadingComplaint: boolean;
	complaintError: string | null;
	onSelect: (assignment: Assignment) => void;
	onClose: () => void;
	onRetryOffer: (offerId: number) => void;
	onRetryComplaint: (assignmentId: number) => void;
	onStartVisit: (assignment: Assignment) => void;
	onFinishVisit: (assignment: Assignment) => void;
	onRequestCancel: (assignment: Assignment) => void;
}

export function ContractorAssignmentCard({
	assignment,
	categoryName,
	locationByDistrictId,
	isExpanded,
	isSubmittingAction,
	selectedOffer,
	isLoadingOffer,
	offerError,
	complaint,
	isLoadingComplaint,
	complaintError,
	onSelect,
	onClose,
	onRetryOffer,
	onRetryComplaint,
	onStartVisit,
	onFinishVisit,
	onRequestCancel,
}: ContractorAssignmentCardProps) {
	const canStart = assignment.status === 'ASSIGNED';
	const canFinish =
		(assignment.status === 'ASSIGNED' || assignment.status === 'IN_PROGRESS') &&
		assignment.finishedAt == null;
	const canCancel = assignment.status === 'ASSIGNED' || assignment.status === 'IN_PROGRESS';
	const showVisitCode =
		assignment.visitCode != null &&
		(assignment.status === 'ASSIGNED' || assignment.status === 'IN_PROGRESS');

	return (
		<li
			className={
				isExpanded ? 'client-request-card role-detail-panel' : 'client-request-card'
			}
			aria-label={isExpanded ? `Szczegóły realizacji #${assignment.id}` : undefined}
		>
			<div className="client-request-card-top">
				<div className="client-request-title-group">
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
					{isExpanded && (
						<button type="button" className="cc-btn cc-btn-secondary" onClick={onClose}>
							Zamknij szczegóły
						</button>
					)}
				</div>
			</div>

			{isExpanded ? (
				<>
					{showVisitCode && assignment.visitCode && (
						<div className="sr-visit-code-box" aria-label="Kod wizyty">
							<p className="sr-visit-code-label">Twój kod wizyty</p>
							<p className="sr-visit-code-value">
								{formatVisitCode(assignment.visitCode)}
							</p>
							<p className="sr-visit-code-help">
								Podaj ten kod klientowi przy drzwiach, aby potwierdzić swoją
								tożsamość przed rozpoczęciem pracy.
							</p>
						</div>
					)}

					<p className="sr-details-description">{assignment.description}</p>

					<dl className="sr-assignment-grid">
						<div className="sr-assignment-item">
							<dt>Zaplanowany termin</dt>
							<dd>{formatDateTime(assignment.scheduledStart)}</dd>
						</div>
						<div className="sr-assignment-item">
							<dt>Uzgodniona cena</dt>
							<dd className="sr-assignment-price">
								{formatPln(assignment.priceMinor)}
							</dd>
						</div>
						{assignment.client && (
							<>
								<div className="sr-assignment-item">
									<dt>Klient</dt>
									<dd>{formatClientName(assignment.client)}</dd>
								</div>
								<div className="sr-assignment-item">
									<dt>Telefon do klienta</dt>
									<dd>
										<a
											href={`tel:${assignment.client.phone}`}
											className="sr-assignment-phone-link"
										>
											{assignment.client.phone}
										</a>
									</dd>
								</div>
								<div className="sr-assignment-item sr-assignment-item-full">
									<dt>Adres wizyty</dt>
									<dd>
										{formatClientAddress(
											assignment.client,
											locationByDistrictId.get(assignment.client.districtId)
										)}
									</dd>
								</div>
							</>
						)}
						{assignment.startedAt && (
							<div className="sr-assignment-item">
								<dt>Rozpoczęto wizytę</dt>
								<dd>{formatDateTime(assignment.startedAt)}</dd>
							</div>
						)}
						{assignment.finishedAt && (
							<div className="sr-assignment-item">
								<dt>Zgłoszono zakończenie</dt>
								<dd>{formatDateTime(assignment.finishedAt)}</dd>
							</div>
						)}
						{assignment.workDone != null && assignment.workDoneAt && (
							<div className="sr-assignment-item">
								<dt>Potwierdzenie wykonania (P1)</dt>
								<dd>
									{assignment.workDone
										? 'Tak, praca wykonana'
										: 'Nie, zgłoszono do weryfikacji'}{' '}
									({formatDateTime(assignment.workDoneAt)})
								</dd>
							</div>
						)}
						{assignment.qualityOk != null && assignment.qualityAt && (
							<div className="sr-assignment-item">
								<dt>Ocena jakości (P2)</dt>
								<dd>
									{assignment.qualityOk
										? 'Bez uwag'
										: 'Zgłoszono reklamację'}{' '}
									({formatDateTime(assignment.qualityAt)})
								</dd>
							</div>
						)}
						{assignment.cancelledAt && (
							<div className="sr-assignment-item">
								<dt>Anulowano</dt>
								<dd>{formatDateTime(assignment.cancelledAt)}</dd>
							</div>
						)}
						{assignment.cancelReason && (
							<div className="sr-assignment-item sr-assignment-item-full">
								<dt>Powód anulowania</dt>
								<dd>{assignment.cancelReason}</dd>
							</div>
						)}
					</dl>

					<AssignmentOfferBox
						offerId={assignment.offerId}
						offer={selectedOffer}
						isLoading={isLoadingOffer}
						error={offerError}
						onRetry={() => onRetryOffer(assignment.offerId)}
						variant="contractor"
						assignmentStatus={assignment.status}
					/>

					{(assignment.status === 'DISPUTED' || complaint || complaintError) && (
						<AssignmentComplaintBox
							complaint={complaint}
							isLoading={isLoadingComplaint}
							error={complaintError}
							onRetry={() => onRetryComplaint(assignment.id)}
						/>
					)}
				</>
			) : (
				<>
					<p className="client-request-description">{assignment.description}</p>

					<dl className="client-request-meta">
						<div className="client-request-meta-item">
							<dt>Termin wizyty:</dt>
							<dd>{formatDateTime(assignment.scheduledStart)}</dd>
						</div>
						<div className="client-request-meta-item">
							<dt>Cena:</dt>
							<dd>{formatPln(assignment.priceMinor)}</dd>
						</div>
						{assignment.client && (
							<>
								<div className="client-request-meta-item">
									<dt>Klient:</dt>
									<dd>
										{formatClientName(assignment.client)} (
										{assignment.client.phone})
									</dd>
								</div>
								<div className="client-request-meta-item">
									<dt>Adres:</dt>
									<dd>
										{formatClientAddress(
											assignment.client,
											locationByDistrictId.get(assignment.client.districtId)
										)}
									</dd>
								</div>
							</>
						)}
						{showVisitCode && assignment.visitCode && (
							<div className="client-request-meta-item">
								<dt>Kod wizyty:</dt>
								<dd>
									<strong>{assignment.visitCode}</strong>
								</dd>
							</div>
						)}
						{assignment.qualityOk != null && assignment.qualityAt && (
							<div className="client-request-meta-item">
								<dt>Ocena jakości (P2):</dt>
								<dd>
									{assignment.qualityOk ? 'Bez uwag' : 'Zgłoszono reklamację'}
								</dd>
							</div>
						)}
						{assignment.cancelledAt && (
							<div className="client-request-meta-item">
								<dt>Anulowano:</dt>
								<dd>{formatDateTime(assignment.cancelledAt)}</dd>
							</div>
						)}
						{assignment.cancelReason && (
							<div className="client-request-meta-item">
								<dt>Powód anulowania:</dt>
								<dd>{assignment.cancelReason}</dd>
							</div>
						)}
					</dl>
				</>
			)}

			<div className="role-card-actions">
				{!isExpanded && (
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => onSelect(assignment)}
					>
						Szczegóły
					</button>
				)}
				{canStart && (
					<button
						type="button"
						className="cc-btn cc-btn-primary"
						disabled={isSubmittingAction}
						onClick={() => onStartVisit(assignment)}
					>
						Rozpocznij wizytę
					</button>
				)}
				{canFinish && (
					<button
						type="button"
						className="cc-btn cc-btn-primary"
						disabled={isSubmittingAction}
						onClick={() => onFinishVisit(assignment)}
					>
						Zakończ wizytę
					</button>
				)}
				{canCancel && (
					<button
						type="button"
						className="cc-btn cc-btn-danger"
						disabled={isSubmittingAction}
						onClick={() => onRequestCancel(assignment)}
					>
						Anuluj realizację
					</button>
				)}
			</div>
		</li>
	);
}
