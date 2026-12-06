import type { ClientCaregiverLink } from '../../api/generated/caregivers-model';
import {
	CAREGIVER_LINK_STATUS_LABELS,
	CAREGIVER_LINK_STATUS_TONES,
	formatClientName,
	formatDateTime,
} from '../../utils/serviceRequests';

export type ClientCaregiverAction = 'accept' | 'reject' | 'revoke';

interface ClientCaregiverCardProps {
	link: ClientCaregiverLink;
	onSelectAction: (action: ClientCaregiverAction, link: ClientCaregiverLink) => void;
}

function ClientCaregiverCard({ link, onSelectAction }: ClientCaregiverCardProps) {
	const caregiverName = formatClientName(link.caregiver);
	const statusLabel = CAREGIVER_LINK_STATUS_LABELS[link.status];
	const statusTone = CAREGIVER_LINK_STATUS_TONES[link.status];
	const isHistorical = link.status === 'REJECTED' || link.status === 'REVOKED';

	return (
		<li
			className={`cc-card cc-card-${link.status.toLowerCase()}${isHistorical ? ' cc-card-muted' : ''}`}
		>
			<div className="cc-card-top">
				<div className="cc-card-title-group">
					<h3 className="cc-card-name">{caregiverName}</h3>
					<a href={`tel:${link.caregiver.phone}`} className="cc-card-phone">
						{link.caregiver.phone}
					</a>
				</div>
				<span className={`client-status-badge client-status-badge-${statusTone}`}>
					{statusLabel}
				</span>
			</div>

			<dl className="client-request-meta">
				<div className="client-request-meta-item">
					<dt>Data zaproszenia:</dt>
					<dd>{formatDateTime(link.createdAt)}</dd>
				</div>
				{link.decidedAt && (
					<div className="client-request-meta-item">
						<dt>
							{link.status === 'REJECTED'
								? 'Data odrzucenia:'
								: 'Data potwierdzenia:'}
						</dt>
						<dd>{formatDateTime(link.decidedAt)}</dd>
					</div>
				)}
				{link.revokedAt && (
					<div className="client-request-meta-item">
						<dt>Data odwołania:</dt>
						<dd>{formatDateTime(link.revokedAt)}</dd>
					</div>
				)}
			</dl>

			{link.status === 'PENDING' && (
				<p className="cc-pending-note">
					{caregiverName} chce zostać Twoim opiekunem, aby pomagać Ci w składaniu i
					obsłudze zleceń. Zgodę możesz w każdej chwili wycofać.
				</p>
			)}

			{(link.status === 'PENDING' || link.status === 'ACTIVE') && (
				<div className="cc-card-actions">
					{link.status === 'PENDING' && (
						<>
							<button
								type="button"
								className="cc-btn cc-btn-primary"
								onClick={() => onSelectAction('accept', link)}
							>
								Potwierdź opiekuna
							</button>
							<button
								type="button"
								className="cc-btn cc-btn-danger"
								onClick={() => onSelectAction('reject', link)}
							>
								Odrzuć zaproszenie
							</button>
						</>
					)}
					{link.status === 'ACTIVE' && (
						<button
							type="button"
							className="cc-btn cc-btn-danger"
							onClick={() => onSelectAction('revoke', link)}
						>
							Odbierz dostęp
						</button>
					)}
				</div>
			)}
		</li>
	);
}

export default ClientCaregiverCard;
