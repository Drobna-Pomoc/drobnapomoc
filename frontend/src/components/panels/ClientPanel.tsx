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
	buildClientFilterOptions,
	getClientPersonKey,
	isActiveServiceRequestStatus,
	isCancellableServiceRequestStatus,
} from '../../utils/serviceRequests';
import ClientServiceRequestCard from '../cards/ClientServiceRequestCard';
import PaginationBar from '../common/PaginationBar';
import ServiceRequestForm from '../forms/ServiceRequestForm';
import CaregiverClientsPanel from './CaregiverClientsPanel';
import ClientCaregiversPanel from './ClientCaregiversPanel';
import ClientRequestFilters from './ClientRequestFilters';
import ServiceRequestDetails from './ServiceRequestDetails';
import './ClientPanel.css';
import './RolePanel.css';

export type ClientSubView = 'active' | 'history' | 'new' | 'clients' | 'caregivers';

const PAGE_SIZE = 10;

interface ClientPanelProps {
	activeView: ClientSubView;
	onViewChange: (view: ClientSubView) => void;
	requestIdParam?: string;
	onBackFromRequestDetails?: (targetView?: ClientSubView) => void;
}

function ClientPanel({
	activeView,
	onViewChange,
	requestIdParam,
	onBackFromRequestDetails,
}: ClientPanelProps) {
	const [statusFilter, setStatusFilter] = useState<'ALL' | ServiceRequestStatus>('ALL');
	const [clientFilter, setClientFilter] = useState<string>('ALL');
	const [preselectedClientId, setPreselectedClientId] = useState<number | null>(null);

	const isHistoryView = activeView === 'history';
	const allowedStatuses = isHistoryView
		? HISTORICAL_SERVICE_REQUEST_STATUSES
		: ACTIVE_SERVICE_REQUEST_STATUSES;
	const effectiveStatusFilter =
		statusFilter !== 'ALL' && allowedStatuses.includes(statusFilter) ? statusFilter : 'ALL';
	const queryStatuses = useMemo(
		() => (effectiveStatusFilter !== 'ALL' ? [effectiveStatusFilter] : allowedStatuses),
		[effectiveStatusFilter, allowedStatuses]
	);

	const paginationScopeKey = `${isHistoryView ? 'history' : 'active'}:${effectiveStatusFilter}`;
	const [pageState, setPageState] = useState<{ scopeKey: string; page: number }>({
		scopeKey: paginationScopeKey,
		page: 0,
	});
	const currentPage = pageState.scopeKey === paginationScopeKey ? pageState.page : 0;

	const {
		requests,
		pageInfo,
		pendingOffersByRequestId,
		isLoading,
		error,
		forceReload: reloadRequests,
		prependRequest,
		upsertRequest,
		setPendingOffersCount,
	} = useMyServiceRequests({
		statuses: queryStatuses,
		page: currentPage,
		size: PAGE_SIZE,
	});

	const {
		cities,
		categories,
		categoryNameById,
		locationByDistrictId,
		forceReload: reloadDictionaries,
	} = useDictionaries();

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

	const handlePageChange = (nextPage: number) => {
		setPageState({ scopeKey: paginationScopeKey, page: nextPage });
	};

	const requestsInView = useMemo(
		() =>
			requests.filter((req) =>
				isHistoryView
					? !isActiveServiceRequestStatus(req.status)
					: isActiveServiceRequestStatus(req.status)
			),
		[requests, isHistoryView]
	);

	const clientOptions = useMemo(
		() => buildClientFilterOptions(requestsInView.map((req) => req.client)),
		[requestsInView]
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
				initialCategories={categories.length > 0 ? categories : undefined}
				onCreateRequestForClient={handleCreateRequestForClient}
			/>
		);
	}

	if (activeView === 'caregivers') {
		return <ClientCaregiversPanel />;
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

	const effectiveClientFilter =
		clientFilter !== 'ALL' && clientOptions.some((option) => option.key === clientFilter)
			? clientFilter
			: 'ALL';

	const filteredRequests = requestsInView.filter((req) => {
		if (effectiveStatusFilter !== 'ALL' && req.status !== effectiveStatusFilter) {
			return false;
		}
		if (
			effectiveClientFilter !== 'ALL' &&
			getClientPersonKey(req.client) !== effectiveClientFilter
		) {
			return false;
		}
		return true;
	});

	const hasActiveFilters = effectiveStatusFilter !== 'ALL' || effectiveClientFilter !== 'ALL';
	const showFilters = requestsInView.length > 0 || hasActiveFilters;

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
					{!isHistoryView && !isLoading && !error && requestsInView.length > 0 && (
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

			{!isLoading && !error && !showFilters && (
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

			{!isLoading && !error && showFilters && (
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
						<>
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

							<PaginationBar
								page={pageInfo}
								onPageChange={handlePageChange}
								isDisabled={isLoading}
								itemLabel="zleceń"
							/>
						</>
					)}
				</>
			)}
		</div>
	);
}

export default ClientPanel;
