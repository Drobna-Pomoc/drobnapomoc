import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { ContractorProfile } from '@/api/generated/contractors-model';
import { useRefreshUser } from '@/lib/auth';
import { ROLES, useAuthorization } from '@/lib/authorization';
import { useDictionaries } from '@/lib/dictionaries';
import { formatDateTime } from '@/utils/format';
import { contractorsKeys, useMyContractorProfile } from '../api/contractors-api';
import {
	CONTRACTOR_VERIFICATION_STATUS_LABELS,
	CONTRACTOR_VERIFICATION_STATUS_TONES,
} from '../utils/constants';
import { ContractorApplicationForm } from './contractor-application-form';
import { ContractorSettingsForm } from './contractor-settings-form';

export interface ContractorProfileViewProps {
	onNavigateToAdminContractors?: () => void;
}

export function ContractorProfileView({
	onNavigateToAdminContractors,
}: ContractorProfileViewProps) {
	const queryClient = useQueryClient();
	const { checkAccess } = useAuthorization();
	const hasContractorRole = checkAccess({ allowedRoles: [ROLES.CONTRACTOR] });
	const refreshUser = useRefreshUser();
	const { cities, categories } = useDictionaries();
	const { profile, isLoading, error, reload } = useMyContractorProfile();
	const [isRefreshingRole, setIsRefreshingRole] = useState(false);

	const handleProfileUpdated = (updated: ContractorProfile) => {
		queryClient.setQueryData(contractorsKeys.myProfile(), updated);
	};

	const handleRefreshRole = async () => {
		setIsRefreshingRole(true);
		try {
			await refreshUser();
		} finally {
			setIsRefreshingRole(false);
		}
	};

	return (
		<div className="role-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">
						{hasContractorRole ? 'Profil wykonawcy' : 'Panel wykonawcy'}
					</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						{hasContractorRole
							? 'Zarządzaj statusem weryfikacji, opisem swoich usług oraz obsługiwanymi kategoriami i dzielnicami.'
							: 'Twoje konto nie posiada jeszcze roli wykonawcy. Złóż wniosek o dołączenie do grona naszych specjalistów.'}
					</p>
				</div>
				<div className="client-panel-header-actions">
					{onNavigateToAdminContractors && (
						<button
							type="button"
							className="client-action-btn"
							onClick={onNavigateToAdminContractors}
						>
							Weryfikuj wnioski (Admin)
						</button>
					)}
					{!isLoading && (
						<button type="button" className="client-refresh-btn" onClick={reload}>
							Odśwież
						</button>
					)}
				</div>
			</div>

			{isLoading && <p className="client-panel-state">Ładowanie profilu wykonawcy...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button type="button" className="client-action-btn" onClick={reload}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && !profile && (
				<ContractorApplicationForm isResubmit={false} onSubmitted={handleProfileUpdated} />
			)}

			{!isLoading && !error && profile && (
				<>
					<div className="account-profile-card">
						<div className="role-detail-header">
							<div>
								<h3 className="account-section-heading">Status weryfikacji</h3>
								<p style={{ fontSize: '16px', color: '#475569', marginTop: '4px' }}>
									Złożono: {formatDateTime(profile.submittedAt)}
									{profile.verifiedAt
										? ` • Zweryfikowano: ${formatDateTime(profile.verifiedAt)}`
										: ''}
								</p>
							</div>
							<span
								className={`client-status-badge client-status-badge-${CONTRACTOR_VERIFICATION_STATUS_TONES[profile.verificationStatus]}`}
							>
								{CONTRACTOR_VERIFICATION_STATUS_LABELS[profile.verificationStatus]}
							</span>
						</div>

						{profile.applicationNote && (
							<p style={{ marginTop: '12px', fontSize: '16px', color: '#334155' }}>
								<strong>Notatka do wniosku:</strong> {profile.applicationNote}
							</p>
						)}
					</div>

					{profile.verificationStatus === 'PENDING' && (
						<div className="role-warning-box" role="status">
							<p>
								<strong>Twój wniosek oczekuje na weryfikację.</strong>
							</p>
							<p>
								Konsultant lub administrator sprawdzi Twoje zgłoszenie. Po
								zatwierdzeniu uzyskasz dostęp do giełdy zleceń, składania ofert i
								konfiguracji profilu.
							</p>
						</div>
					)}

					{profile.verificationStatus === 'REJECTED' && (
						<>
							<div className="role-danger-box" role="alert">
								<p>
									<strong>Wniosek został odrzucony.</strong>
								</p>
								{profile.rejectionReason && (
									<p>
										<strong>Powód odrzucenia:</strong> {profile.rejectionReason}
									</p>
								)}
							</div>
							<ContractorApplicationForm
								key={profile.submittedAt}
								initialBio={profile.bio}
								initialNote={profile.applicationNote}
								isResubmit
								onSubmitted={handleProfileUpdated}
							/>
						</>
					)}

					{profile.verificationStatus === 'SUSPENDED' && (
						<div className="role-danger-box" role="alert">
							<p>
								<strong>Profil wykonawcy jest zawieszony.</strong>
							</p>
							<p>
								W trakcie zawieszenia nie możesz składać nowych ofert ani edytować
								ustawień profilu. Nadal możesz przeglądać swoje dotychczasowe oferty
								i realizacje.
							</p>
						</div>
					)}

					{profile.verificationStatus === 'APPROVED' && (
						<>
							{!hasContractorRole && (
								<div className="role-highlight-box" role="status">
									<p>
										Twój profil wykonawcy został zatwierdzony! Odśwież sesję
										konta, aby odblokować wszystkie widoki wykonawcy.
									</p>
									<div>
										<button
											type="button"
											className="cc-btn cc-btn-primary"
											disabled={isRefreshingRole}
											onClick={() => void handleRefreshRole()}
										>
											{isRefreshingRole
												? 'Odświeżanie...'
												: 'Aktywuj widok wykonawcy'}
										</button>
									</div>
								</div>
							)}
							<ContractorSettingsForm
								key={profile.accountId}
								profile={profile}
								categories={categories}
								cities={cities}
								onSaved={handleProfileUpdated}
							/>
						</>
					)}
				</>
			)}
		</div>
	);
}
