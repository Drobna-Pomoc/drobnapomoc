import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { listCities, listServiceCategories } from '../../api/generated/dictionaries';
import type { City, ServiceCategory } from '../../api/generated/dictionaries-model';
import { listOffersForMyServiceRequest } from '../../api/generated/offers';
import { listMyServiceRequests } from '../../api/generated/service-requests';
import type {
	ServiceRequest,
	ServiceRequestStatus,
} from '../../api/generated/service-requests-model';
import {
	ACTIVE_SERVICE_REQUEST_STATUSES,
	HISTORICAL_SERVICE_REQUEST_STATUSES,
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
	formatClientName,
	formatDateTime,
	formatPendingOffersBadgeLabel,
	formatPln,
	isActiveServiceRequestStatus,
	isCancellableServiceRequestStatus,
} from '../../utils/serviceRequests';
import ServiceRequestForm from '../forms/ServiceRequestForm';
import CaregiverClientsPanel from './CaregiverClientsPanel';
import ServiceRequestDetails from './ServiceRequestDetails';
import './ClientPanel.css';

export type ClientSubView = 'active' | 'history' | 'new' | 'clients';

interface ClientPanelProps {
	activeView: ClientSubView;
	onViewChange: (view: ClientSubView) => void;
	requestIdParam?: string;
	onBackFromRequestDetails?: (targetView?: ClientSubView) => void;
}

const LOAD_ERROR_MESSAGE = 'Nie udało się pobrać listy zleceń. Spróbuj ponownie.';

function getPersonKey(client: ServiceRequest['client']): string {
	return `${formatClientName(client).toLowerCase()}|${client.phone.trim()}`;
}

function ClientPanel({
	activeView,
	onViewChange,
	requestIdParam,
	onBackFromRequestDetails,
}: ClientPanelProps) {
	const [requests, setRequests] = useState<ServiceRequest[]>([]);
	const [pendingOffersByRequestId, setPendingOffersByRequestId] = useState<
		Record<number, number>
	>({});
	const [categories, setCategories] = useState<ServiceCategory[]>([]);
	const [cities, setCities] = useState<City[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [reloadKey, setReloadKey] = useState(0);

	const [statusFilter, setStatusFilter] = useState<'ALL' | ServiceRequestStatus>('ALL');
	const [clientFilter, setClientFilter] = useState<string>('ALL');
	const [preselectedClientId, setPreselectedClientId] = useState<number | null>(null);

	useEffect(() => {
		if (activeView !== 'new') {
			return;
		}
		return () => {
			setPreselectedClientId(null);
		};
	}, [activeView]);

	useEffect(() => {
		let cancelled = false;

		void Promise.all([listMyServiceRequests(), listServiceCategories(), listCities()])
			.then(async ([requestsRes, categoriesRes, citiesRes]) => {
				if (cancelled) {
					return;
				}
				if (requestsRes.status === 200) {
					const loadedRequests = requestsRes.data.data;
					setRequests(loadedRequests);
					if (categoriesRes.status === 200) {
						setCategories(categoriesRes.data.data);
					}
					if (citiesRes.status === 200) {
						setCities(citiesRes.data.data);
					}

					const openRequests = loadedRequests.filter((req) =>
						isCancellableServiceRequestStatus(req.status)
					);
					const offerResults = await Promise.all(
						openRequests.map(async (req) => {
							try {
								const offerRes = await listOffersForMyServiceRequest(req.id);
								if (offerRes.status === 200) {
									const count = offerRes.data.data.filter(
										(offer) => offer.status === 'SUBMITTED'
									).length;
									return [req.id, count] as const;
								}
							} catch {
								// Keep list usable even if offers count fails for one request
							}
							return [req.id, 0] as const;
						})
					);
					if (!cancelled) {
						setPendingOffersByRequestId(Object.fromEntries(offerResults));
					}
				} else {
					setError(LOAD_ERROR_MESSAGE);
				}
			})
			.catch(() => {
				if (!cancelled) {
					setError(LOAD_ERROR_MESSAGE);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setIsLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [reloadKey]);

	const categoryNameById = useMemo(
		() => new Map(categories.map((category) => [category.id, category.name])),
		[categories]
	);

	const locationByDistrictId = useMemo(() => {
		const map = new Map<number, string>();
		for (const city of cities) {
			for (const district of city.districts) {
				map.set(district.id, `${city.name}, ${district.name}`);
			}
		}
		return map;
	}, [cities]);

	const handleReload = () => {
		setIsLoading(true);
		setError(null);
		setReloadKey((prev) => prev + 1);
	};

	const handleRequestCreated = (created: ServiceRequest) => {
		setRequests((prev) => [created, ...prev]);
		setPreselectedClientId(null);
	};

	const handleCreateRequestForClient = (clientId: number) => {
		setPreselectedClientId(clientId);
		onViewChange('new');
	};

	const handleRequestUpdated = useCallback((updated: ServiceRequest) => {
		setRequests((prev) => {
			const exists = prev.some((item) => item.id === updated.id);
			return exists
				? prev.map((item) => (item.id === updated.id ? updated : item))
				: [updated, ...prev];
		});
	}, []);

	const handlePendingOffersCountChange = useCallback(
		(requestId: number, pendingCount: number) => {
			setPendingOffersByRequestId((prev) => ({
				...prev,
				[requestId]: pendingCount,
			}));
		},
		[]
	);

	if (requestIdParam) {
		const initialRequest = requests.find((item) => String(item.id) === requestIdParam);
		return (
			<ServiceRequestDetails
				key={requestIdParam}
				requestIdParam={requestIdParam}
				initialRequest={initialRequest}
				initialCategories={categories.length > 0 ? categories : undefined}
				initialCities={cities.length > 0 ? cities : undefined}
				onRequestUpdated={handleRequestUpdated}
				onPendingOffersCountChange={handlePendingOffersCountChange}
				onBack={onBackFromRequestDetails ?? ((targetView) => onViewChange(targetView ?? 'active'))}
			/>
		);
	}

	if (activeView === 'clients') {
		return (
			<CaregiverClientsPanel
				initialCities={cities.length > 0 ? cities : undefined}
				onCreateRequestForClient={handleCreateRequestForClient}
			/>
		);
	}

	if (activeView === 'new') {
		return (
			<div className="client-panel">
				<h2 className="dashboard-panel-heading">Nowe zlecenie pomocy</h2>
				<p className="dashboard-panel-lead">
					Wypełnij poniższy formularz, aby zgłosić potrzebną pomoc.
				</p>
				<ServiceRequestForm
					initialSelectedClientId={preselectedClientId ?? undefined}
					onNavigateToClients={() => onViewChange('clients')}
					onCreated={handleRequestCreated}
				/>
			</div>
		);
	}

	const isHistoryView = activeView === 'history';
	const allowedStatuses = isHistoryView
		? HISTORICAL_SERVICE_REQUEST_STATUSES
		: ACTIVE_SERVICE_REQUEST_STATUSES;

	const requestsInView = requests.filter((req) =>
		isHistoryView
			? !isActiveServiceRequestStatus(req.status)
			: isActiveServiceRequestStatus(req.status)
	);

	const personEntries: { key: string; name: string; phone: string }[] = [];
	const seenPersonKeys = new Set<string>();
	const nameCounts = new Map<string, number>();
	for (const req of requestsInView) {
		const key = getPersonKey(req.client);
		if (!seenPersonKeys.has(key)) {
			seenPersonKeys.add(key);
			const name = formatClientName(req.client);
			const normalizedName = name.toLowerCase();
			nameCounts.set(normalizedName, (nameCounts.get(normalizedName) ?? 0) + 1);
			personEntries.push({ key, name, phone: req.client.phone });
		}
	}

	const clientOptions = personEntries.map((entry) => ({
		key: entry.key,
		label:
			(nameCounts.get(entry.name.toLowerCase()) ?? 0) > 1
				? `${entry.name} (${entry.phone})`
				: entry.name,
	}));

	const effectiveStatusFilter =
		statusFilter !== 'ALL' && allowedStatuses.includes(statusFilter) ? statusFilter : 'ALL';
	const effectiveClientFilter =
		clientFilter !== 'ALL' && clientOptions.some((option) => option.key === clientFilter)
			? clientFilter
			: 'ALL';

	const filteredRequests = requestsInView.filter((req) => {
		if (effectiveStatusFilter !== 'ALL' && req.status !== effectiveStatusFilter) {
			return false;
		}
		if (effectiveClientFilter !== 'ALL' && getPersonKey(req.client) !== effectiveClientFilter) {
			return false;
		}
		return true;
	});

	const hasActiveFilters = effectiveStatusFilter !== 'ALL' || effectiveClientFilter !== 'ALL';

	const clearFilters = () => {
		setStatusFilter('ALL');
		setClientFilter('ALL');
	};

	return (
		<div className="client-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">
						{isHistoryView ? 'Historia zleceń' : 'Aktualne zlecenia'}
					</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						{isHistoryView
							? 'Przegląd zakończonych, anulowanych oraz wygasłych zleceń.'
							: 'Śledź bieżący status swoich zgłoszeń oraz zleceń podopiecznych.'}
					</p>
				</div>
				<div className="client-panel-header-actions">
					{!isHistoryView && (
						<button
							type="button"
							className="client-primary-btn client-header-new-btn"
							onClick={() => onViewChange('new')}
						>
							Dodaj zlecenie
						</button>
					)}
					{!isLoading && (
						<button type="button" className="client-refresh-btn" onClick={handleReload}>
							Odśwież
						</button>
					)}
				</div>
			</div>

			{isLoading && <p className="client-panel-state">Ładowanie zleceń...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button type="button" className="client-action-btn" onClick={handleReload}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && requestsInView.length === 0 && (
				<div className="client-panel-empty">
					<p>
						{isHistoryView
							? 'Nie masz jeszcze żadnych zakończonych, anulowanych ani wygasłych zleceń.'
							: 'Nie masz obecnie żadnych aktywnych zleceń.'}
					</p>
					{!isHistoryView && (
						<button
							type="button"
							className="client-primary-btn"
							onClick={() => onViewChange('new')}
						>
							Złóż nowe zlecenie
						</button>
					)}
				</div>
			)}

			{!isLoading && !error && requestsInView.length > 0 && (
				<>
					<div className="client-filters" role="region" aria-label="Filtry zleceń">
						<div className="client-filter-field">
							<label className="client-filter-label" htmlFor="client-status-filter">
								Status zlecenia:
							</label>
							<select
								id="client-status-filter"
								className="client-filter-select"
								value={effectiveStatusFilter}
								onChange={(e) =>
									setStatusFilter(e.target.value as 'ALL' | ServiceRequestStatus)
								}
							>
								<option value="ALL">Wszystkie statusy</option>
								{allowedStatuses.map((status) => (
									<option key={status} value={status}>
										{SERVICE_REQUEST_STATUS_LABELS[status]}
									</option>
								))}
							</select>
						</div>

						{clientOptions.length > 1 && (
							<div className="client-filter-field">
								<label className="client-filter-label" htmlFor="client-person-filter">
									Dla kogo:
								</label>
								<select
									id="client-person-filter"
									className="client-filter-select"
									value={effectiveClientFilter}
									onChange={(e) => setClientFilter(e.target.value)}
								>
									<option value="ALL">Wszystkie osoby</option>
									{clientOptions.map((option) => (
										<option key={option.key} value={option.key}>
											{option.label}
										</option>
									))}
								</select>
							</div>
						)}
					</div>

					{filteredRequests.length === 0 ? (
						<div className="client-panel-empty">
							<p>Brak zleceń spełniających wybrane kryteria filtrowania.</p>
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
					) : (
						<ul className="client-request-list">
							{filteredRequests.map((req) => {
								const statusLabel = SERVICE_REQUEST_STATUS_LABELS[req.status];
								const statusTone = SERVICE_REQUEST_STATUS_TONES[req.status];
								const categoryName =
									categoryNameById.get(req.categoryId) ??
									`Kategoria #${req.categoryId}`;
								const location =
									locationByDistrictId.get(req.client.districtId) ??
									`${req.client.street} ${req.client.houseNumber}`;
								const hasEstimate =
									req.estimateMinMinor != null && req.estimateMaxMinor != null;
								const pendingOffersCount = isCancellableServiceRequestStatus(
									req.status
								)
									? (pendingOffersByRequestId[req.id] ?? 0)
									: 0;

								return (
									<li
										key={req.id}
										className={`client-request-card${pendingOffersCount > 0 ? ' client-request-card-attention' : ''}`}
									>
										<div className="client-request-card-top">
											<div className="client-request-title-group">
												<span className="client-request-id">
													Zlecenie #{req.id}
												</span>
												<h3 className="client-request-category">
													{categoryName}
												</h3>
											</div>
											{pendingOffersCount > 0 ? (
												<Link
													to={`/dashboard/requests/${req.id}`}
													className="client-status-badge client-status-badge-offer"
												>
													<span
														className="client-offer-alert-icon"
														aria-hidden="true"
													>
														!
													</span>
													{formatPendingOffersBadgeLabel(
														pendingOffersCount
													)}
												</Link>
											) : (
												<span
													className={`client-status-badge client-status-badge-${statusTone}`}
												>
													{statusLabel}
												</span>
											)}
										</div>

										<p className="client-request-description">
											{req.description}
										</p>

										<dl className="client-request-meta">
											<div className="client-request-meta-item">
												<dt>Dla:</dt>
												<dd>{formatClientName(req.client)}</dd>
											</div>
											<div className="client-request-meta-item">
												<dt>Lokalizacja:</dt>
												<dd>{location}</dd>
											</div>
											<div className="client-request-meta-item">
												<dt>Szacunkowy koszt:</dt>
												<dd>
													{hasEstimate
														? `${formatPln(req.estimateMinMinor!)} – ${formatPln(req.estimateMaxMinor!)}`
														: 'Oczekuje na wycenę'}
												</dd>
											</div>
											<div className="client-request-meta-item">
												<dt>Data zgłoszenia:</dt>
												<dd>{formatDateTime(req.createdAt)}</dd>
											</div>
										</dl>

										<div className="client-request-card-footer">
											<Link
												to={`/dashboard/requests/${req.id}`}
												className="client-details-link"
											>
												Zobacz szczegóły →
											</Link>
										</div>
									</li>
								);
							})}
						</ul>
					)}
				</>
			)}
		</div>
	);
}

export default ClientPanel;
