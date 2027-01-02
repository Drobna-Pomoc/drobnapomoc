import type { AdminContractorProfile } from '@/api/generated/contractors-model';
import { formatClientName, formatDateTime } from '@/utils/format';
import {
	CONTRACTOR_VERIFICATION_STATUS_LABELS,
	CONTRACTOR_VERIFICATION_STATUS_TONES,
} from '../utils/constants';

export interface ContractorVerificationDetailsProps {
	profile: AdminContractorProfile;
	categoryNameById: ReadonlyMap<number, string>;
	locationByDistrictId: ReadonlyMap<number, string>;
	onClose: () => void;
}

export function ContractorVerificationDetails({
	profile,
	categoryNameById,
	locationByDistrictId,
	onClose,
}: ContractorVerificationDetailsProps) {
	return (
		<section
			className="role-detail-panel"
			aria-label={`Szczegóły wykonawcy ${formatClientName(profile.account)}`}
		>
			<div className="role-detail-header">
				<div>
					<span className="client-request-id">Konto #{profile.account.id}</span>
					<h3 className="client-request-category">
						{formatClientName(profile.account)}
					</h3>
				</div>
				<div className="role-card-badge-group">
					<span
						className={`client-status-badge client-status-badge-${CONTRACTOR_VERIFICATION_STATUS_TONES[profile.verificationStatus]}`}
					>
						{CONTRACTOR_VERIFICATION_STATUS_LABELS[profile.verificationStatus]}
					</span>
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={onClose}
					>
						Zamknij szczegóły
					</button>
				</div>
			</div>

			<dl className="sr-details-grid">
				<div className="sr-details-item">
					<dt>E-mail</dt>
					<dd>{profile.account.email}</dd>
				</div>
				<div className="sr-details-item">
					<dt>Telefon</dt>
					<dd>
						<a
							href={`tel:${profile.account.phone}`}
							className="sr-assignment-phone-link"
						>
							{profile.account.phone}
						</a>
					</dd>
				</div>
				<div className="sr-details-item">
					<dt>Data złożenia wniosku</dt>
					<dd>{formatDateTime(profile.submittedAt)}</dd>
				</div>
				{profile.verifiedAt && (
					<div className="sr-details-item">
						<dt>Ostatnia decyzja</dt>
						<dd>
							{formatDateTime(profile.verifiedAt)}
							{profile.verifiedBy != null
								? ` (ID pracownika: #${profile.verifiedBy})`
								: ''}
						</dd>
					</div>
				)}
				{profile.bio && (
					<div className="sr-details-item sr-details-item-full">
						<dt>Opis usług (Bio)</dt>
						<dd>{profile.bio}</dd>
					</div>
				)}
				{profile.applicationNote && (
					<div className="sr-details-item sr-details-item-full">
						<dt>Notatka do wniosku</dt>
						<dd>{profile.applicationNote}</dd>
					</div>
				)}
				{profile.rejectionReason && (
					<div className="sr-details-item sr-details-item-full">
						<dt>Powód odrzucenia</dt>
						<dd>{profile.rejectionReason}</dd>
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
	);
}
