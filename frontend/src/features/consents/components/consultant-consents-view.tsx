import { useEffect, useMemo, useState } from 'react';
import type {
	ConsentSource,
	ConsentType,
	ListAllConsentsParams,
} from '@/api/generated/consents-model';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { formatDateTime } from '@/utils/format';
import { useAdminConsents } from '../api/get-admin-consents';
import {
	CONSENT_SOURCES,
	CONSENT_SOURCE_LABELS,
	CONSENT_TYPES,
	CONSENT_TYPE_LABELS,
} from '../utils/constants';

export interface ConsultantConsentsViewProps {
	initialClientId?: number | null;
	onClearInitialClientId?: () => void;
}

const PAGE_SIZE = 10;

function parsePositiveId(
	value: string,
	fieldLabel: string
): { value?: number; error?: string } {
	const trimmed = value.trim();
	if (!trimmed) {
		return {};
	}
	const parsed = Number(trimmed);
	if (!Number.isInteger(parsed) || parsed < 1) {
		return {
			error: `Podaj poprawny ${fieldLabel} (liczba całkowita większa od 0).`,
		};
	}
	return { value: parsed };
}

export function ConsultantConsentsView({
	initialClientId,
	onClearInitialClientId,
}: ConsultantConsentsViewProps) {
	const [typeFilter, setTypeFilter] = useState<'ALL' | ConsentType>('ALL');
	const [sourceFilter, setSourceFilter] = useState<'ALL' | ConsentSource>('ALL');
	const [accountIdFilter, setAccountIdFilter] = useState('');
	const [clientIdFilter, setClientIdFilter] = useState(
		initialClientId != null ? String(initialClientId) : ''
	);
	const [page, setPage] = useState(0);

	useEffect(() => {
		if (initialClientId != null) {
			onClearInitialClientId?.();
		}
	}, [initialClientId, onClearInitialClientId]);

	const { params, validationError } = useMemo(() => {
		const accountParsed = parsePositiveId(accountIdFilter, 'identyfikator konta');
		if (accountParsed.error) {
			return { params: undefined, validationError: accountParsed.error };
		}
		const clientParsed = parsePositiveId(clientIdFilter, 'identyfikator klienta');
		if (clientParsed.error) {
			return { params: undefined, validationError: clientParsed.error };
		}

		const nextParams: ListAllConsentsParams = {
			page,
			size: PAGE_SIZE,
		};
		if (typeFilter !== 'ALL') {
			nextParams.type = typeFilter;
		}
		if (sourceFilter !== 'ALL') {
			nextParams.source = sourceFilter;
		}
		if (accountParsed.value != null) {
			nextParams.accountId = accountParsed.value;
		}
		if (clientParsed.value != null) {
			nextParams.clientId = clientParsed.value;
		}
		return { params: nextParams, validationError: null };
	}, [accountIdFilter, clientIdFilter, page, sourceFilter, typeFilter]);

	const {
		data: consentList,
		isLoading,
		error: queryError,
		errorStatus,
		reload: reloadConsents,
	} = useAdminConsents(params, { enabled: !validationError });

	const error = validationError ?? queryError;
	const consents = consentList?.data ?? [];
	const pageInfo = consentList?.page ?? null;
	const isEndpointUnavailable = !validationError && (errorStatus === 404 || errorStatus === 501);

	const hasActiveFilters = Boolean(
		typeFilter !== 'ALL' ||
			sourceFilter !== 'ALL' ||
			accountIdFilter.trim() ||
			clientIdFilter.trim()
	);

	const clearFilters = () => {
		setTypeFilter('ALL');
		setSourceFilter('ALL');
		setAccountIdFilter('');
		setClientIdFilter('');
		setPage(0);
	};

	return (
		<div className="role-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">Rejestr zgód RODO</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						Przeglądaj zarejestrowane zgody klientów i opiekunów, w tym zgody przyjęte
						telefonicznie przez konsultantów.
					</p>
				</div>
				<div className="client-panel-header-actions">
					{!isLoading && !isEndpointUnavailable && (
						<button
							type="button"
							className="client-refresh-btn"
							onClick={reloadConsents}
						>
							Odśwież
						</button>
					)}
				</div>
			</div>

			<div className="client-filters" role="region" aria-label="Filtry zgód RODO">
				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="consultant-consents-type">
						Typ zgody:
					</label>
					<select
						id="consultant-consents-type"
						className="client-filter-select"
						value={typeFilter}
						onChange={(e) => {
							setTypeFilter(e.target.value as 'ALL' | ConsentType);
							setPage(0);
						}}
					>
						<option value="ALL">Wszystkie typy</option>
						{CONSENT_TYPES.map((consentType) => (
							<option key={consentType} value={consentType}>
								{CONSENT_TYPE_LABELS[consentType]}
							</option>
						))}
					</select>
				</div>

				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="consultant-consents-source">
						Kanał udzielenia:
					</label>
					<select
						id="consultant-consents-source"
						className="client-filter-select"
						value={sourceFilter}
						onChange={(e) => {
							setSourceFilter(e.target.value as 'ALL' | ConsentSource);
							setPage(0);
						}}
					>
						<option value="ALL">Wszystkie kanały</option>
						{CONSENT_SOURCES.map((source) => (
							<option key={source} value={source}>
								{CONSENT_SOURCE_LABELS[source]}
							</option>
						))}
					</select>
				</div>

				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="consultant-consents-account">
						ID konta:
					</label>
					<input
						id="consultant-consents-account"
						type="number"
						min={1}
						className="role-filter-input"
						placeholder="np. 12"
						value={accountIdFilter}
						onChange={(e) => {
							setAccountIdFilter(e.target.value);
							setPage(0);
						}}
					/>
				</div>

				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="consultant-consents-client">
						ID klienta:
					</label>
					<input
						id="consultant-consents-client"
						type="number"
						min={1}
						className="role-filter-input"
						placeholder="np. 15"
						value={clientIdFilter}
						onChange={(e) => {
							setClientIdFilter(e.target.value);
							setPage(0);
						}}
					/>
				</div>

				{hasActiveFilters && (
					<div className="role-filter-actions">
						<button
							type="button"
							className="cc-btn cc-btn-secondary"
							onClick={clearFilters}
						>
							Wyczyść filtry
						</button>
					</div>
				)}
			</div>

			{isLoading && <p className="client-panel-state">Ładowanie rejestru zgód RODO...</p>}

			{!isLoading && isEndpointUnavailable && (
				<div className="account-consents-info" role="status">
					<p>
						Rejestr zgód RODO nie jest jeszcze dostępny — funkcja zostanie aktywowana po
						wdrożeniu punktu końcowego po stronie serwera.
					</p>
				</div>
			)}

			{!isLoading && error && !isEndpointUnavailable && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button type="button" className="client-action-btn" onClick={reloadConsents}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && consents.length === 0 && (
				<div className="client-panel-empty">
					<p>Brak zgód RODO spełniających wybrane kryteria.</p>
					{hasActiveFilters && (
						<button
							type="button"
							className="client-action-btn"
							onClick={clearFilters}
						>
							Wyczyść filtry
						</button>
					)}
				</div>
			)}

			{!isLoading && !error && consents.length > 0 && (
				<>
					<ul className="cc-list">
						{consents.map((consent) => {
							const isWithdrawn = Boolean(consent.withdrawnAt);
							return (
								<li
									key={consent.id}
									className={`cc-card${isWithdrawn ? ' cc-card-muted' : ' cc-card-active'}`}
								>
									<div className="cc-card-top">
										<div className="cc-card-title-group">
											<span className="client-request-id">
												Zgoda #{consent.id}
											</span>
											<h3 className="account-consent-title">
												{CONSENT_TYPE_LABELS[consent.type]}
											</h3>
										</div>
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
										{consent.accountId != null && (
											<div className="client-request-meta-item">
												<dt>ID konta:</dt>
												<dd>#{consent.accountId}</dd>
											</div>
										)}
										{consent.clientId != null && (
											<div className="client-request-meta-item">
												<dt>ID klienta:</dt>
												<dd>#{consent.clientId}</dd>
											</div>
										)}
										{consent.recordedBy != null && (
											<div className="client-request-meta-item">
												<dt>Zarejestrował konsultant:</dt>
												<dd>#{consent.recordedBy}</dd>
											</div>
										)}
									</dl>
								</li>
							);
						})}
					</ul>

					<PaginationBar
						page={pageInfo}
						onPageChange={setPage}
						isDisabled={isLoading}
						itemLabel="zgód"
					/>
				</>
			)}
		</div>
	);
}
