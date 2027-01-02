import type { AdminContractorProfile } from '@/api/generated/contractors-model';
import { formatClientName, formatDateTime } from '@/utils/format';
import {
	CONTRACTOR_VERIFICATION_STATUS_LABELS,
	CONTRACTOR_VERIFICATION_STATUS_TONES,
} from '../utils/constants';

export type ContractorActionType = 'approve' | 'reject' | 'suspend';

export interface ContractorVerificationCardProps {
	profile: AdminContractorProfile;
	isExpanded: boolean;
	categoryNameById: ReadonlyMap<number, string>;
	locationByDistrictId: ReadonlyMap<number, string>;
	onToggleDetails: (accountId: number) => void;
	onSelectAction: (type: ContractorActionType, profile: AdminContractorProfile) => void;
}

export function ContractorVerificationCard({
	profile,
	isExpanded,
	categoryNameById,
	locationByDistrictId,
	onToggleDetails,
	onSelectAction,
}: ContractorVerificationCardProps) {
	const canApprove =
		profile.verificationStatus === 'PENDING' || profile.verificationStatus === 'SUSPENDED';
	const canReject = profile.verificationStatus === 'PENDING';
	const canSuspend = profile.verificationStatus === 'APPROVED';

	return (
		<li
			className={`cc-card${profile.verificationStatus === 'PENDING' ? ' cc-card-pending' : ''}${profile.verificationStatus === 'APPROVED' ? ' cc-card-active' : ''}${profile.verificationStatus === 'REJECTED' ? ' cc-card-rejected' : ''}${isExpanded ? ' cc-card-expanded' : ''}`}
		>
			<div className="cc-card-top">
				<div className="cc-card-title-group">
					<span className="client-request-id">Konto #{profile.account.id}</span>
					<h3 className="cc-card-name">{formatClientName(profile.account)}</h3>
					<a href={`tel:${profile.account.phone}`} className="cc-card-phone">
						{profile.account.phone}
					</a>
				</div>
				<span
					className={`client-status-badge client-status-badge-${CONTRACTOR_VERIFICATION_STATUS_TONES[profile.verificationStatus]}`}
				>
					{CONTRACTOR_VERIFICATION_STATUS_LABELS[profile.verificationStatus]}
				</span>
			</div>

			{profile.bio && <p className="client-request-description">{profile.bio}</p>}

			<dl className="client-request-meta">
				<div className="client-request-meta-item">
					<dt>E-mail:</dt>
					<dd>{profile.account.email}</dd>
				</div>
				<div className="client-request-meta-item">
					<dt>Złożono wniosek:</dt>
					<dd>{formatDateTime(profile.submittedAt)}</dd>
				</div>
				{profile.applicationNote && (
					<div className="client-request-meta-item cc-meta-full">
						<dt>Notatka:</dt>
						<dd>{profile.applicationNote}</dd>
					</div>
				)}
				{profile.rejectionReason && (
					<div className="client-request-meta-item cc-meta-full">
						<dt>Powód odrzucenia:</dt>
						<dd>{profile.rejectionReason}</dd>
					</div>
				)}
			</dl>

			{isExpanded && (
				<section
					className="role-card-expanded-body"
					aria-label={`Szczegóły wykonawcy ${formatClientName(profile.account)}`}
				>
					<dl className="sr-details-grid">
						{profile.verifiedAt && (
							<div className="sr-details-item sr-details-item-full">
								<dt>Ostatnia decyzja</dt>
								<dd>
									{formatDateTime(profile.verifiedAt)}
									{profile.verifiedBy != null
										? ` (ID pracownika: #${profile.verifiedBy})`
										: ''}
								</dd>
							</div>
						)}
						<div className="sr-details-item sr-details-item-full">
							<dt>Wybrane kategorie</dt>
							<dd>
								{profile.categoryIds.length === 0 ? (
									'Brak wybranych kategorii'
								) : (
									<ul className="role-tag-list">
										{profile.categoryIds.map((catId) => (
											<li key={catId} className="role-tag">
												{categoryNameById.get(catId) ?? `Kategoria #${catId}`}
											</li>
										))}
									</ul>
								)}
							</dd>
						</div>
						<div className="sr-details-item sr-details-item-full">
							<dt>Obsługiwane dzielnice</dt>
							<dd>
								{profile.districtIds.length === 0 ? (
									'Brak wybranych dzielnic'
								) : (
									<ul className="role-tag-list">
										{profile.districtIds.map((districtId) => (
											<li key={districtId} className="role-tag">
												{locationByDistrictId.get(districtId) ??
													`Dzielnica #${districtId}`}
											</li>
										))}
									</ul>
								)}
							</dd>
						</div>
					</dl>
				</section>
			)}

			<div className="role-card-actions">
				<button
					type="button"
					className="cc-btn cc-btn-secondary"
					onClick={() => onToggleDetails(profile.account.id)}
				>
					{isExpanded ? 'Zamknij szczegóły' : 'Szczegóły'}
				</button>
				{canReject && (
					<button
						type="button"
						className="cc-btn cc-btn-danger"
						onClick={() => onSelectAction('reject', profile)}
					>
						Odrzuć
					</button>
				)}
				{canSuspend && (
					<button
						type="button"
						className="cc-btn cc-btn-danger"
						onClick={() => onSelectAction('suspend', profile)}
					>
						Zawieś
					</button>
				)}
				{canApprove && (
					<button
						type="button"
						className="cc-btn cc-btn-primary"
						onClick={() => onSelectAction('approve', profile)}
					>
						{profile.verificationStatus === 'SUSPENDED'
							? 'Przywróć wykonawcę'
							: 'Zatwierdź wykonawcę'}
					</button>
				)}
			</div>
		</li>
	);
}
