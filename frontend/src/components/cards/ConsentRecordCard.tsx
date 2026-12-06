import type { Consent } from '../../api/generated/consents-model';
import { CONSENT_SOURCE_LABELS, CONSENT_TYPE_LABELS } from '../../utils/consents';
import { formatDateTime } from '../../utils/serviceRequests';

interface ConsentRecordCardProps {
	consent: Consent;
}

function ConsentRecordCard({ consent }: ConsentRecordCardProps) {
	const isWithdrawn = Boolean(consent.withdrawnAt);

	return (
		<li className={`cc-card${isWithdrawn ? ' cc-card-muted' : ' cc-card-active'}`}>
			<div className="cc-card-top">
				<h4 className="account-consent-title">{CONSENT_TYPE_LABELS[consent.type]}</h4>
				<span
					className={`client-status-badge ${isWithdrawn ? 'client-status-badge-neutral' : 'client-status-badge-success'}`}
				>
					{isWithdrawn ? 'Wycofana' : 'Aktywna'}
				</span>
			</div>

			<dl className="client-request-meta">
				<div className="client-request-meta-item">
					<dt>Kanał udzielenia:</dt>
					<dd>{CONSENT_SOURCE_LABELS[consent.source]}</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Wersja polityki:</dt>
					<dd>{consent.policyVersion}</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Data udzielenia:</dt>
					<dd>{formatDateTime(consent.givenAt)}</dd>
				</div>
				{consent.withdrawnAt && (
					<div className="client-request-meta-item">
						<dt>Data wycofania:</dt>
						<dd>{formatDateTime(consent.withdrawnAt)}</dd>
					</div>
				)}
			</dl>
		</li>
	);
}

export default ConsentRecordCard;
