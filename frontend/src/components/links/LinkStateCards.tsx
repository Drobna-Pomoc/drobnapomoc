import type { LinkAssignment } from '../../api/generated/assignments-model';
import { formatDateTime, formatPln } from '../../utils/serviceRequests';

interface LinkLoadingCardProps {
	message: string;
}

export function LinkLoadingCard({ message }: LinkLoadingCardProps) {
	return (
		<section className="al-card">
			<p className="al-loading">{message}</p>
		</section>
	);
}

interface LinkErrorCardProps {
	title: string;
	message: string;
	onRetry: () => void;
}

export function LinkErrorCard({ title, message, onRetry }: LinkErrorCardProps) {
	return (
		<section className="al-card al-card-error" role="alert">
			<h1 className="al-title">{title}</h1>
			<p className="al-subtitle">{message}</p>
			<div className="al-actions">
				<button type="button" className="al-btn al-btn-secondary" onClick={onRetry}>
					Spróbuj ponownie
				</button>
			</div>
		</section>
	);
}

interface LinkAssignmentSummaryProps {
	assignment: LinkAssignment;
	showFinishedAt?: boolean;
	finishedLabel?: string;
}

export function LinkAssignmentSummary({
	assignment,
	showFinishedAt = false,
	finishedLabel = 'Zgłoszone zakończenie',
}: LinkAssignmentSummaryProps) {
	return (
		<dl className="al-meta-grid">
			<div className="al-meta-item">
				<dt>Wykonawca</dt>
				<dd>{assignment.contractor.firstName}</dd>
			</div>
			<div className="al-meta-item">
				<dt>Ustalona cena</dt>
				<dd>{formatPln(assignment.priceMinor)}</dd>
			</div>
			<div className="al-meta-item">
				<dt>Termin wizyty</dt>
				<dd>{formatDateTime(assignment.scheduledStart)}</dd>
			</div>
			{showFinishedAt && assignment.finishedAt && (
				<div className="al-meta-item">
					<dt>{finishedLabel}</dt>
					<dd>{formatDateTime(assignment.finishedAt)}</dd>
				</div>
			)}
		</dl>
	);
}
