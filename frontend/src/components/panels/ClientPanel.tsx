import { useEffect, useMemo, useState } from 'react';
import type {
	ServiceRequest,
	ServiceRequestStatus,
} from '../../api/generated/service-requests-model';
import { useDictionaries } from '../../hooks/useDictionaries';
import { useMyServiceRequests } from '../../hooks/useMyServiceRequests';
import {
	ACTIVE_SERVICE_REQUEST_STATUSES,
	HISTORICAL_SERVICE_REQUEST_STATUSES,
	formatClientName,
	isActiveServiceRequestStatus,
	isCancellableServiceRequestStatus,
} from '../../utils/serviceRequests';
import ClientServiceRequestCard from '../cards/ClientServiceRequestCard';
import ServiceRequestForm from '../forms/ServiceRequestForm';
import CaregiverClientsPanel from './CaregiverClientsPanel';
import ClientRequestFilters from './ClientRequestFilters';
import type { ClientFilterOption } from './ClientRequestFilters';
import ServiceRequestDetails from './ServiceRequestDetails';
import './ClientPanel.css';

export type ClientSubView = 'active' | 'history' | 'new' | 'clients';

interface ClientPanelProps {
	activeView: ClientSubView;
	onViewChange: (view: ClientSubView) => void;
	requestIdParam?: string;
	onBackFromRequestDetails?: (targetView?: ClientSubView) => void;
}

function getPersonKey(client: ServiceRequest['client']): string {
	return `${formatClientName(client).toLowerCase()}|${client.phone.trim()}`;
}

function buildClientFilterOptions(requests: readonly ServiceRequest[]): ClientFilterOption[] {
	const personEntries: { key: string; name: string; phone: string }[] = [];
	const seenPersonKeys = new Set<string>();
	const nameCounts = new Map<string, number>();

	for (const req of requests) {
		const key = getPersonKey(req.client);
		if (!seenPersonKeys.has(key)) {
			seenPersonKeys.add(key);
			const name = formatClientName(req.client);
			const normalizedName = name.toLowerCase();
			nameCounts.set(normalizedName, (nameCounts.get(normalizedName) ?? 0) + 1);
			personEntries.push({ key, name, phone: req.client.phone });
		}
	}

	return personEntries.map((entry) => ({
		key: entry.key,
		label:
			(nameCounts.get(entry.name.toLowerCase()) ?? 0) > 1
				? `${entry.name} (${entry.phone})`
				: entry.name,
	}));
}

function ClientPanel({
	activeView,
	onViewChange,
	requestIdParam,
	onBackFromRequestDetails,
}: ClientPanelProps) {
	const {
		requests,
		pendingOffersByRequestId,
		isLoading,
		error,
		forceReload: reloadRequests,
		prependRequest,
		upsertRequest,
		setPendingOffersCount,
	} = useMyServiceRequests();

	const {
		cities,
		categories,
		categoryNameById,
		locationByDistrictId,
		forceReload: reloadDictionaries,
	} = useDictionaries();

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

	const handleReload = () => {
		reloadRequests();
		reloadDictionaries();
	};

	const handleRequestCreated = (created: ServiceRequest) => {
		prependRequest(created);
		setPreselectedClientId(null);
	};

	const handleCreateRequestForClient = (clientId: number) => {
		setPreselectedClientId(clientId);
		onViewChange('new');
	};

	const isHistoryView = activeView === 'history';
	const requestsInView = useMemo(
		() =>
			requests.filter((req) =>
				isHistoryView
					? !isActiveServiceRequestStatus(req.status)
					: isActiveServiceRequestStatus(req.status)
			),
		[requests, isHistoryView]
	);

	const clientOptions = useMemo(() => buildClientFilterOptions(requestsInView), [requestsInView]);

	if (requestIdParam) {
		const initialRequest = requests.find((item) => String(item.id) === requestIdParam);
		return (
			<ServiceRequestDetails
				key={requestIdParam}
				requestIdParam={requestIdParam}
				initialRequest={initialRequest}
				initialCategories={categories.length > 0 ? categories : undefined}
				initialCities={cities.length > 0 ? cities : undefined}
				onRequestUpdated={upsertRequest}
				onPendingOffersCountChange={setPendingOffersCount}
				onBack={
					onBackFromRequestDetails ??
					((targetView) => onViewChange(targetView ?? 'active'))
				}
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

	const allowedStatuses = isHistoryView
		? HISTORICAL_SERVICE_REQUEST_STATUSES
		: ACTIVE_SERVICE_REQUEST_STATUSES;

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
					<ClientRequestFilters
						allowedStatuses={allowedStatuses}
						statusFilter={effectiveStatusFilter}
						onStatusFilterChange={setStatusFilter}
						clientOptions={clientOptions}
						clientFilter={effectiveClientFilter}
						onClientFilterChange={setClientFilter}
					/>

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
							{filteredRequests.map((req) => (
								<ClientServiceRequestCard
									key={req.id}
									request={req}
									categoryName={
										categoryNameById.get(req.categoryId) ??
										`Kategoria #${req.categoryId}`
									}
									location={
										locationByDistrictId.get(req.client.districtId) ??
										`${req.client.street} ${req.client.houseNumber}`
									}
									pendingOffersCount={
										isCancellableServiceRequestStatus(req.status)
											? (pendingOffersByRequestId[req.id] ?? 0)
											: 0
									}
								/>
							))}
						</ul>
					)}
				</>
			)}
		</div>
	);
}

export default ClientPanel;
