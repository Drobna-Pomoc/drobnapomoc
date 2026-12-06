import type { Assignment } from '../../api/generated/assignments-model';
import {
	DECISION_CHANNEL_LABELS,
	formatClientName,
	formatDateTime,
	formatPln,
} from '../../utils/serviceRequests';

interface AssignmentSummaryCardProps {
	assignment: Assignment;
}

function formatVisitCode(code: string): string {
	return code.split('').join(' ');
}

function AssignmentSummaryCard({ assignment }: AssignmentSummaryCardProps) {
	const showVisitCode =
		assignment.visitCode != null &&
		(assignment.status === 'ASSIGNED' || assignment.status === 'IN_PROGRESS');

	return (
		<>
			{showVisitCode && assignment.visitCode && (
				<div className="sr-visit-code-box" aria-label="Kod wizyty">
					<p className="sr-visit-code-label">Kod wizyty</p>
					<p className="sr-visit-code-value">{formatVisitCode(assignment.visitCode)}</p>
					<p className="sr-visit-code-help">
						Poproś wykonawcę o podanie tego kodu przy drzwiach, aby potwierdzić jego
						tożsamość.
					</p>
				</div>
			)}

			<dl className="sr-assignment-grid">
				<div className="sr-assignment-item">
					<dt>Wykonawca</dt>
					<dd>{formatClientName(assignment.contractor)}</dd>
				</div>
				<div className="sr-assignment-item">
					<dt>Telefon do wykonawcy</dt>
					<dd>
						<a
							href={`tel:${assignment.contractor.phone}`}
							className="sr-assignment-phone-link"
						>
							{assignment.contractor.phone}
						</a>
					</dd>
				</div>
				<div className="sr-assignment-item">
					<dt>Zaplanowany termin</dt>
					<dd>{formatDateTime(assignment.scheduledStart)}</dd>
				</div>
				<div className="sr-assignment-item">
					<dt>Uzgodniona cena</dt>
					<dd className="sr-assignment-price">{formatPln(assignment.priceMinor)}</dd>
				</div>
				{assignment.startedAt && (
					<div className="sr-assignment-item">
						<dt>Rozpoczęto wizytę</dt>
						<dd>{formatDateTime(assignment.startedAt)}</dd>
					</div>
				)}
				{assignment.finishedAt && (
					<div className="sr-assignment-item">
						<dt>Wykonawca zgłosił zakończenie</dt>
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
							({formatDateTime(assignment.workDoneAt)}
							{assignment.workDoneVia
								? `, ${DECISION_CHANNEL_LABELS[assignment.workDoneVia]}`
								: ''}
							)
						</dd>
					</div>
				)}
				{assignment.qualityOk != null && assignment.qualityAt && (
					<div className="sr-assignment-item">
						<dt>Ocena jakości (P2)</dt>
						<dd>
							{assignment.qualityOk ? 'Bez uwag' : 'Zgłoszono reklamację'} (
							{formatDateTime(assignment.qualityAt)}
							{assignment.qualityVia
								? `, ${DECISION_CHANNEL_LABELS[assignment.qualityVia]}`
								: ''}
							)
						</dd>
					</div>
				)}
			</dl>
		</>
	);
}

export default AssignmentSummaryCard;
