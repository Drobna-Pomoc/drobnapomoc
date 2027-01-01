import { useMemo, useState } from 'react';
import type { ServiceRequestStatus } from '@/api/generated/service-requests-model';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { useDictionaries } from '@/lib/dictionaries';
import { buildClientFilterOptions, getClientPersonKey } from '@/utils/format';
import { useMyServiceRequestsQuery } from '../api/service-requests-api';
import {
	ACTIVE_SERVICE_REQUEST_STATUSES,
	HISTORICAL_SERVICE_REQUEST_STATUSES,
	isActiveServiceRequestStatus,
	isCancellableServiceRequestStatus,
} from '../utils/constants';
import { ClientRequestFilters } from './client-request-filters';
import { ClientServiceRequestCard } from './client-service-request-card';

const PAGE_SIZE = 10;
const LOAD_ERROR_MESSAGE = 'Nie udało się pobrać listy zleceń. Spróbuj ponownie.';

export interface ClientRequestsViewProps {
	mode: 'active' | 'history';
	onCreateNew?: () => void;
}

export function ClientRequestsView({ mode, onCreateNew }: ClientRequestsViewProps) {
	const isHistoryView = mode === 'history';
	const [statusFilter, setStatusFilter] = useState<'ALL' | ServiceRequestStatus>('ALL');
	const [clientFilter, setClientFilter] = useState<string>('ALL');

	const allowedStatuses = isHistoryView
		? HISTORICAL_SERVICE_REQUEST_STATUSES
		: ACTIVE_SERVICE_REQUEST_STATUSES;
	const effectiveStatusFilter =
		statusFilter !== 'ALL' && allowedStatuses.includes(statusFilter) ? statusFilter : 'ALL';
	const queryStatuses = useMemo(
		() => (effectiveStatusFilter !== 'ALL' ? [effectiveStatusFilter] : [...allowedStatuses]),
		[effectiveStatusFilter, allowedStatuses]
	);

	const paginationScopeKey = `${isHistoryView ? 'history' : 'active'}:${effectiveStatusFilter}`;
	const [pageState, setPageState] = useState<{ scopeKey: string; page: number }>({
		scopeKey: paginationScopeKey,
		page: 0,
	});
	const currentPage = pageState.scopeKey === paginationScopeKey ? pageState.page : 0;

	const requestsQuery = useMyServiceRequestsQuery({
		status: queryStatuses,
		page: currentPage,
		size: PAGE_SIZE,
	});

	const {
		categoryNameById,
		locationByDistrictId,
		forceReload: reloadDictionaries,
	} = useDictionaries();

	const requests = useMemo(() => requestsQuery.data?.requests ?? [], [requestsQuery.data]);
	const pageInfo = requestsQuery.data?.pageInfo ?? null;
	const pendingOffersByRequestId = useMemo(
		() => requestsQuery.data?.pendingOffersByRequestId ?? {},
		[requestsQuery.data]
	);
	const isLoading = requestsQuery.isPending;
	const error = requestsQuery.error ? LOAD_ERROR_MESSAGE : null;

	const handleReload = () => {
		void requestsQuery.refetch();
		reloadDictionaries();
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
					{!isHistoryView &&
						!isLoading &&
						!error &&
						requestsInView.length > 0 &&
						onCreateNew && (
							<button
								type="button"
								className="client-primary-btn client-header-new-btn"
								onClick={onCreateNew}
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
					{!isHistoryView && onCreateNew && (
						<button
							type="button"
							className="client-primary-btn"
							onClick={onCreateNew}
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
