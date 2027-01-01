import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type { City, ServiceCategory } from '@/api/generated/dictionaries-model';
import type { Offer } from '@/api/generated/offers-model';
import type {
	ListAllServiceRequestsParams,
	ServiceRequest,
	ServiceRequestList,
	ServiceRequestStatus,
} from '@/api/generated/service-requests-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { getErrorMessage } from '@/lib/api-client';
import { useDictionaries } from '@/lib/dictionaries';
import { formatClientName, formatPln } from '@/utils/format';
import {
	acceptAdminServiceRequestOffer,
	cancelAdminServiceRequest,
	fetchAdminServiceRequest,
	fetchAdminServiceRequestOffers,
	rejectAdminServiceRequestOffer,
	serviceRequestsKeys,
	useAdminServiceRequestsQuery,
} from '../api/service-requests-api';
import {
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
} from '../utils/constants';
import { AdminRequestCard } from './admin-request-card';
import { AdminRequestDetailBody } from './admin-request-detail-body';
import { AdminRequestFilters } from './admin-request-filters';

const PAGE_SIZE = 10;

const cancelReasonSchema = z
	.string()
	.trim()
	.min(1, 'Podaj powód anulowania zgłoszenia.')
	.max(1000, 'Powód anulowania może mieć maksymalnie 1000 znaków.');

export interface AdminServiceRequestsViewProps {
	categories?: ServiceCategory[];
	cities?: City[];
	categoryNameById?: Map<number, string>;
	locationByDistrictId?: Map<number, string>;
	initialRequestId?: number | null;
	onClearInitialRequestId?: () => void;
	initialStatusFilter?: 'ALL' | ServiceRequestStatus;
	heading?: string;
	lead?: string;
	onInspectClientConsents?: (clientId: number) => void;
}

export function AdminServiceRequestsView({
	categories: categoriesProp,
	cities: citiesProp,
	categoryNameById: categoryNameByIdProp,
	locationByDistrictId: locationByDistrictIdProp,
	initialRequestId,
	onClearInitialRequestId,
	initialStatusFilter = 'ALL',
	heading = 'Zgłoszenia (Admin)',
	lead = 'Przeglądaj wszystkie zgłoszenia w systemie, zarządzaj ofertami w imieniu klientów i anuluj otwarte zlecenia.',
	onInspectClientConsents,
}: AdminServiceRequestsViewProps) {
	const queryClient = useQueryClient();
	const dictionaries = useDictionaries();
	const categories = categoriesProp ?? dictionaries.categories;
	const cities = citiesProp ?? dictionaries.cities;
	const categoryNameById = categoryNameByIdProp ?? dictionaries.categoryNameById;
	const locationByDistrictId = locationByDistrictIdProp ?? dictionaries.locationByDistrictId;

	const [statusFilter, setStatusFilter] = useState<'ALL' | ServiceRequestStatus>(
		initialStatusFilter
	);
	const [categoryFilter, setCategoryFilter] = useState('');
	const [cityFilter, setCityFilter] = useState('');
	const [districtFilter, setDistrictFilter] = useState('');
	const [availableFrom, setAvailableFrom] = useState('');
	const [availableTo, setAvailableTo] = useState('');
	const [clientSearch, setClientSearch] = useState('');
	const [clientIdFilter, setClientIdFilter] = useState('');
	const [page, setPage] = useState(0);

	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);

	const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
	const [requestOffers, setRequestOffers] = useState<Offer[]>([]);
	const [isLoadingDetail, setIsLoadingDetail] = useState(false);

	const [isCancelOpen, setIsCancelOpen] = useState(false);
	const [cancelReason, setCancelReason] = useState('');
	const [cancelError, setCancelError] = useState<string | null>(null);
	const [isSubmittingCancel, setIsSubmittingCancel] = useState(false);

	const [pendingOfferDecision, setPendingOfferDecision] = useState<{
		type: 'accept' | 'reject';
		offer: Offer;
	} | null>(null);
	const [isSubmittingOfferDecision, setIsSubmittingOfferDecision] = useState(false);

	const availableDistricts = useMemo(() => {
		if (!cityFilter) {
			return cities.flatMap((c) => c.districts);
		}
		return cities.find((c) => String(c.id) === cityFilter)?.districts ?? [];
	}, [cities, cityFilter]);

	const { queryParams, validationError } = useMemo(() => {
		const trimmedClient = clientSearch.trim();
		if (trimmedClient.length === 1) {
			return {
				queryParams: { page, size: PAGE_SIZE } as ListAllServiceRequestsParams,
				validationError: 'Wpisz co najmniej 2 znaki, aby wyszukać klienta.',
			};
		}
		const trimmedClientId = clientIdFilter.trim();
		let parsedClientId: number | undefined;
		if (trimmedClientId) {
			const numericId = Number(trimmedClientId);
			if (!Number.isInteger(numericId) || numericId < 1) {
				return {
					queryParams: { page, size: PAGE_SIZE } as ListAllServiceRequestsParams,
					validationError: 'Podaj poprawny numer profilu (liczba dodatnia).',
				};
			}
			parsedClientId = numericId;
		}
		if (availableFrom && availableTo && availableFrom > availableTo) {
			return {
				queryParams: { page, size: PAGE_SIZE } as ListAllServiceRequestsParams,
				validationError: 'Data początkowa nie może być późniejsza niż data końcowa.',
			};
		}

		const params: ListAllServiceRequestsParams = { page, size: PAGE_SIZE };
		if (statusFilter !== 'ALL') {
			params.status = [statusFilter];
		}
		if (categoryFilter) {
			params.categoryId = [Number(categoryFilter)];
		}
		if (districtFilter) {
			params.districtId = [Number(districtFilter)];
		} else if (cityFilter) {
			params.cityId = [Number(cityFilter)];
		}
		if (availableFrom) {
			params.availableFrom = availableFrom;
		}
		if (availableTo) {
			params.availableTo = availableTo;
		}
		if (parsedClientId != null) {
			params.clientId = parsedClientId;
		}
		if (trimmedClient.length >= 2) {
			params.client = trimmedClient;
		}
		return { queryParams: params, validationError: null };
	}, [
		availableFrom,
		availableTo,
		categoryFilter,
		cityFilter,
		clientIdFilter,
		clientSearch,
		districtFilter,
		page,
		statusFilter,
	]);

	const requestsQuery = useAdminServiceRequestsQuery(queryParams, validationError);
	const requests = requestsQuery.data?.data ?? [];
	const pageInfo = requestsQuery.data?.page ?? null;
	const isLoading = validationError === null && requestsQuery.isPending;
	const error =
		validationError ?? (requestsQuery.error ? getErrorMessage(requestsQuery.error) : null);

	const isSelectedInList =
		selectedRequest != null && requests.some((r) => r.id === selectedRequest.id);

	const updateRequestInCache = useCallback(
		(updated: ServiceRequest) => {
			queryClient.setQueriesData<ServiceRequestList>(
				{ queryKey: serviceRequestsKeys.adminListBase },
				(prev) =>
					prev
						? {
								...prev,
								data: prev.data.map((r) => (r.id === updated.id ? updated : r)),
							}
						: prev
			);
		},
		[queryClient]
	);

	const inspectRequest = useCallback(
		async (requestId: number) => {
			setIsLoadingDetail(true);
			setFeedback(null);
			try {
				const [req, offers] = await Promise.all([
					fetchAdminServiceRequest(requestId),
					fetchAdminServiceRequestOffers(requestId),
				]);
				setSelectedRequest(req);
				setRequestOffers(offers);
				updateRequestInCache(req);
			} catch (err) {
				setFeedback({ tone: 'error', message: getErrorMessage(err) });
			} finally {
				setIsLoadingDetail(false);
			}
		},
		[updateRequestInCache]
	);

	const handleToggleRequestDetails = (requestId: number) => {
		if (selectedRequest?.id === requestId) {
			setSelectedRequest(null);
			return;
		}
		void inspectRequest(requestId);
	};

	useEffect(() => {
		if (initialRequestId == null) {
			return;
		}
		let isIgnored = false;
		async function loadInitial() {
			try {
				const [req, offers] = await Promise.all([
					fetchAdminServiceRequest(initialRequestId!),
					fetchAdminServiceRequestOffers(initialRequestId!),
				]);
				if (!isIgnored) {
					setSelectedRequest(req);
					setRequestOffers(offers);
				}
			} catch (err) {
				if (!isIgnored) {
					setFeedback({ tone: 'error', message: getErrorMessage(err) });
				}
			} finally {
				if (!isIgnored) {
					onClearInitialRequestId?.();
				}
			}
		}
		void loadInitial();
		return () => {
			isIgnored = true;
		};
	}, [initialRequestId, onClearInitialRequestId]);

	const handleConfirmCancel = async () => {
		if (!selectedRequest) {
			return;
		}
		const parsed = cancelReasonSchema.safeParse(cancelReason);
		if (!parsed.success) {
			setCancelError(parsed.error.issues[0]?.message ?? 'Podaj powód anulowania zgłoszenia.');
			return;
		}

		setCancelError(null);
		setIsSubmittingCancel(true);
		try {
			const updated = await cancelAdminServiceRequest(selectedRequest.id, {
				reason: parsed.data,
			});
			setSelectedRequest(updated);
			updateRequestInCache(updated);
			setRequestOffers((prev) =>
				prev.map((o) =>
					o.status === 'SUBMITTED' ? { ...o, status: 'CANCELLED' } : o
				)
			);
			setIsCancelOpen(false);
			setCancelReason('');
			setFeedback({
				tone: 'success',
				message: `Zgłoszenie #${updated.id} zostało anulowane.`,
			});
		} catch (err) {
			setCancelError(getErrorMessage(err));
		} finally {
			setIsSubmittingCancel(false);
		}
	};

	const handleConfirmOfferDecision = async () => {
		if (!pendingOfferDecision || !selectedRequest) {
			return;
		}
		const { type, offer } = pendingOfferDecision;
		setIsSubmittingOfferDecision(true);
		setFeedback(null);
		try {
			const updatedOffer =
				type === 'accept'
					? await acceptAdminServiceRequestOffer(selectedRequest.id, offer.id)
					: await rejectAdminServiceRequestOffer(selectedRequest.id, offer.id);

			setPendingOfferDecision(null);
			if (type === 'accept') {
				setRequestOffers((prev) =>
					prev.map((item) => {
						if (item.id === updatedOffer.id) {
							return updatedOffer;
						}
						if (item.status === 'SUBMITTED') {
							return { ...item, status: 'REJECTED' };
						}
						return item;
					})
				);
				const refreshedRequest = await fetchAdminServiceRequest(selectedRequest.id);
				setSelectedRequest(refreshedRequest);
				updateRequestInCache(refreshedRequest);
				setFeedback({
					tone: 'success',
					message: `Oferta #${updatedOffer.id} została zaakceptowana w imieniu klienta. Utworzono realizację.`,
				});
			} else {
				setRequestOffers((prev) =>
					prev.map((item) => (item.id === updatedOffer.id ? updatedOffer : item))
				);
				setFeedback({
					tone: 'success',
					message: `Oferta #${updatedOffer.id} została odrzucona w imieniu klienta.`,
				});
			}
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
			setPendingOfferDecision(null);
		} finally {
			setIsSubmittingOfferDecision(false);
		}
	};

	const clearFilters = () => {
		setStatusFilter('ALL');
		setCategoryFilter('');
		setCityFilter('');
		setDistrictFilter('');
		setAvailableFrom('');
		setAvailableTo('');
		setClientSearch('');
		setClientIdFilter('');
		setPage(0);
	};

	const hasActiveFilters = Boolean(
		statusFilter !== 'ALL' ||
			categoryFilter ||
			cityFilter ||
			districtFilter ||
			availableFrom ||
			availableTo ||
			clientSearch.trim() ||
			clientIdFilter.trim()
	);

	const openCancelModal = () => {
		setCancelReason('');
		setCancelError(null);
		setIsCancelOpen(true);
	};

	return (
		<div className="role-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">{heading}</h2>
					<p className="dashboard-panel-lead client-panel-lead">{lead}</p>
				</div>
				<div className="client-panel-header-actions">
					{!isLoading && (
						<button
							type="button"
							className="client-refresh-btn"
							onClick={() => void requestsQuery.refetch()}
						>
							Odśwież
						</button>
					)}
				</div>
			</div>

			{feedback && (
				<div
					className={`cc-feedback cc-feedback-${feedback.tone}`}
					role={feedback.tone === 'error' ? 'alert' : 'status'}
				>
					{feedback.message}
				</div>
			)}

			<AdminRequestFilters
				categories={categories}
				cities={cities}
				availableDistricts={availableDistricts}
				statusFilter={statusFilter}
				categoryFilter={categoryFilter}
				cityFilter={cityFilter}
				districtFilter={districtFilter}
				clientSearch={clientSearch}
				clientIdFilter={clientIdFilter}
				availableFrom={availableFrom}
				availableTo={availableTo}
				hasActiveFilters={hasActiveFilters}
				onStatusChange={(value) => {
					setStatusFilter(value);
					setPage(0);
				}}
				onCategoryChange={(value) => {
					setCategoryFilter(value);
					setPage(0);
				}}
				onCityChange={(value) => {
					setCityFilter(value);
					setDistrictFilter('');
					setPage(0);
				}}
				onDistrictChange={(value) => {
					setDistrictFilter(value);
					setPage(0);
				}}
				onClientSearchChange={(value) => {
					setClientSearch(value);
					setPage(0);
				}}
				onClientIdChange={(value) => {
					setClientIdFilter(value);
					setPage(0);
				}}
				onAvailableFromChange={(value) => {
					setAvailableFrom(value);
					setPage(0);
				}}
				onAvailableToChange={(value) => {
					setAvailableTo(value);
					setPage(0);
				}}
				onClearFilters={clearFilters}
			/>

			{selectedRequest && !isSelectedInList && (
				<section
					className="role-detail-panel"
					aria-label={`Szczegóły zgłoszenia #${selectedRequest.id}`}
				>
					<div className="role-detail-header">
						<div>
							<span className="client-request-id">
								Zlecenie #{selectedRequest.id}
							</span>
							<h3 className="client-request-category">
								{categoryNameById.get(selectedRequest.categoryId) ??
									`Kategoria #${selectedRequest.categoryId}`}
							</h3>
						</div>
						<div className="role-card-badge-group">
							<span
								className={`client-status-badge client-status-badge-${SERVICE_REQUEST_STATUS_TONES[selectedRequest.status]}`}
							>
								{SERVICE_REQUEST_STATUS_LABELS[selectedRequest.status]}
							</span>
							<button
								type="button"
								className="cc-btn cc-btn-secondary"
								onClick={() => setSelectedRequest(null)}
							>
								Zamknij szczegóły
							</button>
						</div>
					</div>

					<p className="sr-details-description">{selectedRequest.description}</p>

					<AdminRequestDetailBody
						detail={selectedRequest}
						isInline={false}
						locationByDistrictId={locationByDistrictId}
						requestOffers={requestOffers}
						onInspectClientConsents={onInspectClientConsents}
						onOpenCancelModal={openCancelModal}
						onOfferDecision={(type, offer) => setPendingOfferDecision({ type, offer })}
					/>
				</section>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie zgłoszeń...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button
						type="button"
						className="client-action-btn"
						onClick={() => void requestsQuery.refetch()}
					>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && requests.length === 0 && (
				<div className="client-panel-empty">
					<p>Brak zgłoszeń spełniających wybrane kryteria.</p>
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

			{!isLoading && !error && requests.length > 0 && (
				<>
					<ul className="client-request-list">
						{requests.map((req) => {
							const isExpanded = selectedRequest?.id === req.id;
							const detail = isExpanded && selectedRequest ? selectedRequest : req;
							const categoryName =
								categoryNameById.get(detail.categoryId) ??
								`Kategoria #${detail.categoryId}`;
							const location =
								locationByDistrictId.get(detail.client.districtId) ??
								`${detail.client.street} ${detail.client.houseNumber}`;

							return (
								<AdminRequestCard
									key={detail.id}
									detail={detail}
									categoryName={categoryName}
									location={location}
									locationByDistrictId={locationByDistrictId}
									isExpanded={isExpanded}
									isLoadingDetail={isLoadingDetail}
									requestOffers={requestOffers}
									onToggleDetails={handleToggleRequestDetails}
									onInspectClientConsents={onInspectClientConsents}
									onOpenCancelModal={openCancelModal}
									onOfferDecision={(type, offer) =>
										setPendingOfferDecision({ type, offer })
									}
								/>
							);
						})}
					</ul>

					<PaginationBar
						page={pageInfo}
						onPageChange={setPage}
						isDisabled={isLoading}
						itemLabel="zgłoszeń"
					/>
				</>
			)}

			<ConfirmModal
				isOpen={isCancelOpen}
				title="Anulować zgłoszenie?"
				description={
					selectedRequest
						? `Anulowanie zgłoszenia #${selectedRequest.id} oznaczy wszystkie złożone oferty jako anulowane.`
						: undefined
				}
				confirmLabel={isSubmittingCancel ? 'Anulowanie...' : 'Potwierdź anulowanie'}
				tone="danger"
				isSubmitting={isSubmittingCancel}
				onConfirm={() => void handleConfirmCancel()}
				onCancel={() => {
					if (!isSubmittingCancel) {
						setIsCancelOpen(false);
					}
				}}
			>
				<div className="sr-details-modal-field">
					<label className="sr-details-modal-label" htmlFor="admin-sr-cancel-reason">
						Powód anulowania *
					</label>
					<textarea
						id="admin-sr-cancel-reason"
						className="sr-details-modal-textarea"
						rows={3}
						maxLength={1000}
						placeholder="Podaj powód anulowania zgłoszenia..."
						value={cancelReason}
						onChange={(e) => setCancelReason(e.target.value)}
					/>
					{cancelError && (
						<p className="sr-details-modal-error" role="alert">
							{cancelError}
						</p>
					)}
				</div>
			</ConfirmModal>

			<ConfirmModal
				isOpen={pendingOfferDecision != null}
				title={
					pendingOfferDecision?.type === 'accept'
						? `Zaakceptować ofertę #${pendingOfferDecision.offer.id} w imieniu klienta?`
						: `Odrzucić ofertę #${pendingOfferDecision?.offer.id} w imieniu klienta?`
				}
				description={
					pendingOfferDecision?.type === 'accept'
						? `Wykonawca: ${formatClientName(pendingOfferDecision.offer.contractor)}, cena: ${formatPln(pendingOfferDecision.offer.priceMinor)}.`
						: 'Odrzucenie oferty pozostawi zgłoszenie otwarte dla innych wykonawców.'
				}
				confirmLabel={
					isSubmittingOfferDecision
						? 'Zapisywanie...'
						: pendingOfferDecision?.type === 'accept'
							? 'Zaakceptuj ofertę'
							: 'Odrzuć ofertę'
				}
				tone={pendingOfferDecision?.type === 'reject' ? 'danger' : 'primary'}
				isSubmitting={isSubmittingOfferDecision}
				onConfirm={() => void handleConfirmOfferDecision()}
				onCancel={() => {
					if (!isSubmittingOfferDecision) {
						setPendingOfferDecision(null);
					}
				}}
			/>
		</div>
	);
}
