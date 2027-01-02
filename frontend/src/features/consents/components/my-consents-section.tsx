import { useState } from 'react';
import type { ConsentType } from '@/api/generated/consents-model';
import { useMyConsents } from '../api/get-my-consents';
import { CONSENT_TYPES, CONSENT_TYPE_LABELS } from '../utils/constants';
import { ConsentRecordCard } from './consent-record-card';

interface MyConsentsSectionProps {
	enabled?: boolean;
}

export function MyConsentsSection({ enabled = true }: MyConsentsSectionProps) {
	const [typeFilter, setTypeFilter] = useState<'ALL' | ConsentType>('ALL');
	const { consents, isLoading, error, errorStatus, forceReload } = useMyConsents({
		type: typeFilter === 'ALL' ? undefined : typeFilter,
		enabled,
	});

	const isEndpointUnavailable = errorStatus === 404 || errorStatus === 501;
	const filteredConsents =
		typeFilter === 'ALL' ? consents : consents.filter((item) => item.type === typeFilter);

	return (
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
						Historia zgód RODO nie jest jeszcze dostępna — funkcja zostanie aktywowana
						po wdrożeniu po stronie serwera.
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
	);
}
