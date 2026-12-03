import type { Complaint } from '../../api/generated/complaints-model';
import {
	COMPLAINT_DECISION_LABELS,
	COMPLAINT_STATUS_LABELS,
	COMPLAINT_STATUS_TONES,
	formatDateTime,
} from '../../utils/serviceRequests';

interface AssignmentComplaintCardProps {
	complaint: Complaint | null;
	isLoading: boolean;
	error: string | null;
	onRetry: () => void;
}

function AssignmentComplaintCard({
	complaint,
	isLoading,
	error,
	onRetry,
}: AssignmentComplaintCardProps) {
	return (
		<div className="sr-complaint-card" aria-labelledby="sr-complaint-heading">
			<div className="sr-complaint-header">
				<h4 id="sr-complaint-heading" className="sr-complaint-heading">
					{complaint ? `Reklamacja #${complaint.id}` : 'Reklamacja'}
				</h4>
				{complaint && (
					<span
						className={`sr-assignment-badge sr-assignment-badge-${COMPLAINT_STATUS_TONES[complaint.status]}`}
					>
						{COMPLAINT_STATUS_LABELS[complaint.status]}
					</span>
				)}
			</div>

			{isLoading && <p className="sr-assignment-state">Ładowanie reklamacji...</p>}

			{!isLoading && error && (
				<div className="sr-assignment-error" role="alert">
					<p>{error}</p>
					<button type="button" className="sr-assignment-retry-btn" onClick={onRetry}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && complaint && (
				<>
					<p className="sr-complaint-description">{complaint.description}</p>
					<dl className="sr-assignment-grid">
						<div className="sr-assignment-item">
							<dt>Data zgłoszenia</dt>
							<dd>{formatDateTime(complaint.openedAt)}</dd>
						</div>
						{complaint.decision && (
							<div className="sr-assignment-item">
								<dt>Decyzja konsultanta</dt>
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
				</>
			)}
		</div>
	);
}

export default AssignmentComplaintCard;
