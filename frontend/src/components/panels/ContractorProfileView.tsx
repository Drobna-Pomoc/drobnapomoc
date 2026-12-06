import { useState } from 'react';
import type { FormEvent } from 'react';
import type {
	ContractorApplicationInput,
	ContractorProfile,
	UpdateContractorProfileInput,
} from '../../api/generated/contractors-model';
import type { City, ServiceCategory } from '../../api/generated/dictionaries-model';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	submitMyContractorApplication,
	updateMyContractorSettings,
} from '../../services/contractorsService';
import {
	CONTRACTOR_VERIFICATION_STATUS_LABELS,
	CONTRACTOR_VERIFICATION_STATUS_TONES,
	formatDateTime,
} from '../../utils/serviceRequests';
import { validateContractorApplicationInput } from '../../utils/validators';

interface ContractorProfileViewProps {
	profile: ContractorProfile | null;
	isLoading: boolean;
	error: string | null;
	categories: ServiceCategory[];
	cities: City[];
	hasContractorRole: boolean;
	onReload: () => void;
	onProfileUpdated: (profile: ContractorProfile) => void;
	onRefreshUser?: () => Promise<void>;
	onNavigateToAdminContractors?: () => void;
}

function ContractorSettingsForm({
	profile,
	categories,
	cities,
	onSaved,
}: {
	profile: ContractorProfile;
	categories: ServiceCategory[];
	cities: City[];
	onSaved: (updated: ContractorProfile) => void;
}) {
	const [bio, setBio] = useState(profile.bio ?? '');
	const [selectedCategories, setSelectedCategories] = useState<number[]>(profile.categoryIds);
	const [selectedDistricts, setSelectedDistricts] = useState<number[]>(profile.districtIds);
	const [isSaving, setIsSaving] = useState(false);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);

	const toggleId = (list: number[], id: number) =>
		list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		const trimmedBio = bio.trim();
		if (trimmedBio.length > 2000) {
			setFeedback({
				tone: 'error',
				message: 'Opis usług może mieć maksymalnie 2000 znaków.',
			});
			return;
		}

		const payload: UpdateContractorProfileInput = {
			...(trimmedBio ? { bio: trimmedBio } : {}),
			categoryIds: selectedCategories,
			districtIds: selectedDistricts,
		};

		setIsSaving(true);
		setFeedback(null);
		try {
			const updated = await updateMyContractorSettings(payload);
			onSaved(updated);
			setFeedback({
				tone: 'success',
				message: 'Ustawienia profilu wykonawcy zostały zapisane.',
			});
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<form className="sr-form" onSubmit={(e) => void handleSubmit(e)}>
			{feedback && (
				<div
					className={`cc-feedback cc-feedback-${feedback.tone}`}
					role={feedback.tone === 'error' ? 'alert' : 'status'}
				>
					{feedback.message}
				</div>
			)}

			<div className="sr-form-section">
				<h3 className="sr-details-section-heading">Opis usług</h3>
				<div className="sr-field">
					<label className="sr-label" htmlFor="contractor-profile-bio">
						Twój opis widoczny dla systemu i obsługi
					</label>
					<textarea
						id="contractor-profile-bio"
						className="sr-input sr-textarea"
						maxLength={2000}
						placeholder="Opisz swoje doświadczenie, uprawnienia i zakres wykonywanych prac..."
						value={bio}
						onChange={(e) => setBio(e.target.value)}
					/>
				</div>
			</div>

			<div className="sr-form-section">
				<h3 className="sr-details-section-heading">Obsługiwane kategorie usług</h3>
				{categories.length === 0 ? (
					<p className="client-panel-state">Brak dostępnych kategorii.</p>
				) : (
					<div className="role-checkbox-grid">
						{categories.map((cat) => (
							<label key={cat.id} className="role-checkbox-item">
								<input
									type="checkbox"
									checked={selectedCategories.includes(cat.id)}
									onChange={() =>
										setSelectedCategories((prev) => toggleId(prev, cat.id))
									}
								/>
								<span>{cat.name}</span>
							</label>
						))}
					</div>
				)}
			</div>

			<div className="sr-form-section">
				<h3 className="sr-details-section-heading">Obsługiwane dzielnice</h3>
				{cities.length === 0 ? (
					<p className="client-panel-state">Brak dostępnych lokalizacji.</p>
				) : (
					cities.map((city) => (
						<div key={city.id} className="role-city-group">
							<h4 className="role-city-title">{city.name}</h4>
							<div className="role-checkbox-grid">
								{city.districts.map((district) => (
									<label key={district.id} className="role-checkbox-item">
										<input
											type="checkbox"
											checked={selectedDistricts.includes(district.id)}
											onChange={() =>
												setSelectedDistricts((prev) =>
													toggleId(prev, district.id)
												)
											}
										/>
										<span>{district.name}</span>
									</label>
								))}
							</div>
						</div>
					))
				)}
			</div>

			<button type="submit" className="sr-submit-btn" disabled={isSaving}>
				{isSaving ? 'Zapisywanie...' : 'Zapisz ustawienia profilu'}
			</button>
		</form>
	);
}

function ContractorApplicationForm({
	initialBio,
	initialNote,
	isResubmit,
	onSubmitted,
}: {
	initialBio?: string;
	initialNote?: string;
	isResubmit: boolean;
	onSubmitted: (profile: ContractorProfile) => void;
}) {
	const [bio, setBio] = useState(initialBio ?? '');
	const [applicationNote, setApplicationNote] = useState(initialNote ?? '');
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		const validationError = validateContractorApplicationInput({ bio, applicationNote });
		if (validationError) {
			setError(validationError);
			return;
		}

		const trimmedBio = bio.trim();
		const trimmedNote = applicationNote.trim();
		const payload: ContractorApplicationInput = {
			...(trimmedBio ? { bio: trimmedBio } : {}),
			...(trimmedNote ? { applicationNote: trimmedNote } : {}),
		};

		setError(null);
		setIsSubmitting(true);
		try {
			const created = await submitMyContractorApplication(payload);
			onSubmitted(created);
		} catch (err) {
			setError(getErrorMessage(err));
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<form className="sr-form" onSubmit={(e) => void handleSubmit(e)}>
			{error && (
				<p className="sr-form-error" role="alert">
					{error}
				</p>
			)}

			<div className="sr-form-section">
				<h3 className="sr-details-section-heading">
					{isResubmit ? 'Ponowne złożenie wniosku wykonawcy' : 'Wniosek o konto wykonawcy'}
				</h3>
				<div className="sr-field">
					<label className="sr-label" htmlFor="contractor-app-bio">
						Opis doświadczenia i usług (opcjonalnie)
					</label>
					<textarea
						id="contractor-app-bio"
						className="sr-input sr-textarea"
						maxLength={2000}
						placeholder="Np. Doświadczony hydraulik i elektryk, 10 lat praktyki w naprawach domowych."
						value={bio}
						onChange={(e) => setBio(e.target.value)}
					/>
				</div>

				<div className="sr-field">
					<label className="sr-label" htmlFor="contractor-app-note">
						Notatka dla konsultanta / administratora (opcjonalnie)
					</label>
					<textarea
						id="contractor-app-note"
						className="sr-input sr-textarea"
						maxLength={2000}
						placeholder="Np. Uprawnienia SEP, dyspozycyjność, referencje..."
						value={applicationNote}
						onChange={(e) => setApplicationNote(e.target.value)}
					/>
				</div>

				<button type="submit" className="sr-submit-btn" disabled={isSubmitting}>
					{isSubmitting
						? 'Wysyłanie wniosku...'
						: isResubmit
							? 'Wyślij wniosek ponownie'
							: 'Złóż wniosek o status wykonawcy'}
				</button>
			</div>
		</form>
	);
}

function ContractorProfileView({
	profile,
	isLoading,
	error,
	categories,
	cities,
	hasContractorRole,
	onReload,
	onProfileUpdated,
	onRefreshUser,
	onNavigateToAdminContractors,
}: ContractorProfileViewProps) {
	const [isRefreshingRole, setIsRefreshingRole] = useState(false);

	const handleRefreshRole = async () => {
		if (!onRefreshUser) {
			return;
		}
		setIsRefreshingRole(true);
		try {
			await onRefreshUser();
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
						<button type="button" className="client-refresh-btn" onClick={onReload}>
							Odśwież
						</button>
					)}
				</div>
			</div>

			{isLoading && <p className="client-panel-state">Ładowanie profilu wykonawcy...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button type="button" className="client-action-btn" onClick={onReload}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && !profile && (
				<ContractorApplicationForm isResubmit={false} onSubmitted={onProfileUpdated} />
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
								onSubmitted={onProfileUpdated}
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
								ustawień profilu. Nadal możesz przeglądać swoje dotychczasowe oferty i
								realizacje.
							</p>
						</div>
					)}

					{profile.verificationStatus === 'APPROVED' && (
						<>
							{!hasContractorRole && onRefreshUser && (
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
								onSaved={onProfileUpdated}
							/>
						</>
					)}
				</>
			)}
		</div>
	);
}

export default ContractorProfileView;
