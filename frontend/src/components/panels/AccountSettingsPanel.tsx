import { useState } from 'react';
import type { ConsentType } from '../../api/generated/consents-model';
import { useAuth } from '../../hooks/useAuth';
import { useMyConsents } from '../../hooks/useMyConsents';
import {
	ACCOUNT_ROLE_LABELS,
	CONSENT_TYPES,
	CONSENT_TYPE_LABELS,
} from '../../utils/consents';
import { formatClientName } from '../../utils/serviceRequests';
import ConsentRecordCard from '../cards/ConsentRecordCard';
import './CaregiverClientsPanel.css';
import './AccountSettingsPanel.css';

function AccountSettingsPanel() {
	const { user } = useAuth();
	const [typeFilter, setTypeFilter] = useState<'ALL' | ConsentType>('ALL');
	const { consents, isLoading, error, errorStatus, forceReload } = useMyConsents({
		type: typeFilter === 'ALL' ? undefined : typeFilter,
		enabled: Boolean(user),
	});

	if (!user) {
		return null;
	}

	const isEndpointUnavailable = errorStatus === 404 || errorStatus === 501;
	const filteredConsents =
		typeFilter === 'ALL' ? consents : consents.filter((item) => item.type === typeFilter);

	return (
		<div className="account-settings-panel">
			<div className="account-settings-header">
				<h2 className="dashboard-panel-heading">Ustawienia konta</h2>
				<p className="dashboard-panel-lead client-panel-lead">
					Przegląd danych Twojego konta oraz historii udzielonych zgód RODO.
				</p>
			</div>

			<section className="account-section" aria-labelledby="account-profile-heading">
				<h3 id="account-profile-heading" className="account-section-heading">
					Dane konta
				</h3>
				<div className="account-profile-card">
					<dl className="account-profile-grid">
						<div className="account-profile-item">
							<dt>Imię i nazwisko:</dt>
							<dd>{formatClientName(user)}</dd>
						</div>
						<div className="account-profile-item">
							<dt>Adres e-mail:</dt>
							<dd>{user.email}</dd>
						</div>
						<div className="account-profile-item">
							<dt>Numer telefonu:</dt>
							<dd>{user.phone}</dd>
						</div>
						<div className="account-profile-item">
							<dt>Przypisane role:</dt>
							<dd>
								<ul className="account-roles-list" aria-label="Przypisane role">
									{user.roles.map((role) => (
										<li key={role} className="account-role-badge">
											{ACCOUNT_ROLE_LABELS[role]}
										</li>
									))}
								</ul>
							</dd>
						</div>
					</dl>
				</div>
			</section>

			<section className="account-section" aria-labelledby="account-consents-heading">
				<div className="account-section-header">
					<h3 id="account-consents-heading" className="account-section-heading">
						Historia zgód RODO
					</h3>
					{!isLoading && !isEndpointUnavailable && (
						<button type="button" className="client-refresh-btn" onClick={forceReload}>
							Odśwież
						</button>
					)}
				</div>

				{isLoading && <p className="client-panel-state">Ładowanie historii zgód RODO...</p>}

				{!isLoading && isEndpointUnavailable && (
					<div className="account-consents-info" role="status">
						<p>
							Historia zgód RODO nie jest jeszcze dostępna — funkcja zostanie
							aktywowana po wdrożeniu po stronie serwera.
						</p>
					</div>
				)}

				{!isLoading && error && !isEndpointUnavailable && (
					<div className="client-panel-error" role="alert">
						<p>{error}</p>
						<button type="button" className="client-action-btn" onClick={forceReload}>
							Spróbuj ponownie
						</button>
					</div>
				)}

				{!isLoading && !error && consents.length === 0 && typeFilter === 'ALL' && (
					<div className="client-panel-empty">
						<p>Nie zarejestrowano jeszcze żadnych zgód RODO dla tego konta.</p>
					</div>
				)}

				{!isLoading && !error && (consents.length > 0 || typeFilter !== 'ALL') && (
					<>
						<div className="client-filters" role="region" aria-label="Filtry zgód RODO">
							<div className="client-filter-field">
								<label
									className="client-filter-label"
									htmlFor="account-consent-type-filter"
								>
									Typ zgody:
								</label>
								<select
									id="account-consent-type-filter"
									className="client-filter-select"
									value={typeFilter}
									onChange={(e) =>
										setTypeFilter(e.target.value as 'ALL' | ConsentType)
									}
								>
									<option value="ALL">Wszystkie typy</option>
									{CONSENT_TYPES.map((consentType) => (
										<option key={consentType} value={consentType}>
											{CONSENT_TYPE_LABELS[consentType]}
										</option>
									))}
								</select>
							</div>
						</div>

						{filteredConsents.length === 0 ? (
							<div className="client-panel-empty">
								<p>Brak zgód wybranego typu.</p>
								<button
									type="button"
									className="client-action-btn"
									onClick={() => setTypeFilter('ALL')}
								>
									Pokaż wszystkie
								</button>
							</div>
						) : (
							<ul className="cc-list">
								{filteredConsents.map((consent) => (
									<ConsentRecordCard key={consent.id} consent={consent} />
								))}
							</ul>
						)}
					</>
				)}
			</section>
		</div>
	);
}

export default AccountSettingsPanel;
