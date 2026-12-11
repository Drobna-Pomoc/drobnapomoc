import { useCallback, useEffect, useMemo, useState } from 'react';
import type { City, ServiceCategory } from '../../api/generated/dictionaries-model';
import type { Offer } from '../../api/generated/offers-model';
import type {
	ListAllServiceRequestsParams,
	ServiceRequest,
	ServiceRequestStatus,
} from '../../api/generated/service-requests-model';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	cancelAdminServiceRequest,
	fetchAdminServiceRequest,
	fetchAdminServiceRequests,
} from '../../services/contractorRequestsService';
import {
	acceptAdminOffer,
	fetchAdminServiceRequestOffers,
	rejectAdminOffer,
} from '../../services/offersService';
import {
	ALL_SERVICE_REQUEST_STATUSES,
	NOTIFY_TARGET_LABELS,
	REQUEST_CHANNEL_LABELS,
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
	formatClientAddress,
	formatClientName,
	formatDateTime,
	formatPln,
	isCancellableServiceRequestStatus,
} from '../../utils/serviceRequests';
import { validateTextLength } from '../../utils/validators';
import OfferCard from '../cards/OfferCard';
import ConfirmModal from '../common/ConfirmModal';
import PaginationBar from '../common/PaginationBar';

interface AdminServiceRequestsViewProps {
	categories: ServiceCategory[];
	cities: City[];
	categoryNameById: Map<number, string>;
	locationByDistrictId: Map<number, string>;
	initialRequestId?: number | null;
	onClearInitialRequestId?: () => void;
	initialStatusFilter?: 'ALL' | ServiceRequestStatus;
	heading?: string;
	lead?: string;
	onInspectClientConsents?: (clientId: number) => void;
}

const PAGE_SIZE = 10;

function AdminServiceRequestsView({
	categories,
	cities,
	categoryNameById,
	locationByDistrictId,
	initialRequestId,
	onClearInitialRequestId,
	initialStatusFilter = 'ALL',
	heading = 'Zgłoszenia (Admin)',
	lead = 'Przeglądaj wszystkie zgłoszenia w systemie, zarządzaj ofertami w imieniu klientów i anuluj otwarte zlecenia.',
	onInspectClientConsents,
}: AdminServiceRequestsViewProps) {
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

	const fetchRequestsPage = useCallback(async () => {
		const trimmedClient = clientSearch.trim();
		if (trimmedClient.length === 1) {
			throw new Error('Wpisz co najmniej 2 znaki, aby wyszukać klienta.');
		}
		const trimmedClientId = clientIdFilter.trim();
		let parsedClientId: number | undefined;
		if (trimmedClientId) {
			const numericId = Number(trimmedClientId);
			if (!Number.isInteger(numericId) || numericId < 1) {
				throw new Error('Podaj poprawny numer profilu (liczba dodatnia).');
			}
			parsedClientId = numericId;
		}
		if (availableFrom && availableTo && availableFrom > availableTo) {
			throw new Error('Data początkowa nie może być późniejsza niż data końcowa.');
		}

		const params: ListAllServiceRequestsParams = {
			page,
			size: PAGE_SIZE,
		};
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

		return fetchAdminServiceRequests(params);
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

	const {
		data: requestList,
		setData: setRequestList,
		isLoading,
		error,
		forceReload: reloadRequests,
	} = useAsyncData(fetchRequestsPage);

	const requests = requestList?.data ?? [];
	const pageInfo = requestList?.page ?? null;
	const isSelectedInList =
		selectedRequest != null && requests.some((r) => r.id === selectedRequest.id);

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
				setRequestList((prev) =>
					prev
						? {
								...prev,
								data: prev.data.map((r) => (r.id === req.id ? req : r)),
							}
						: prev
				);
			} catch (err) {
				setFeedback({ tone: 'error', message: getErrorMessage(err) });
			} finally {
				setIsLoadingDetail(false);
			}
		},
		[setRequestList]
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
		const validationError = validateTextLength(cancelReason, {
			emptyMessage: 'Podaj powód anulowania zgłoszenia.',
			maxLength: 1000,
			maxMessage: 'Powód anulowania może mieć maksymalnie 1000 znaków.',
		});
		if (validationError) {
			setCancelError(validationError);
			return;
		}

		setCancelError(null);
		setIsSubmittingCancel(true);
		try {
			const updated = await cancelAdminServiceRequest(selectedRequest.id, {
				reason: cancelReason.trim(),
			});
			setSelectedRequest(updated);
			setRequestList((prev) =>
				prev
					? {
							...prev,
							data: prev.data.map((r) => (r.id === updated.id ? updated : r)),
						}
					: prev
			);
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
					? await acceptAdminOffer(selectedRequest.id, offer.id)
					: await rejectAdminOffer(selectedRequest.id, offer.id);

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
				setRequestList((prev) =>
					prev
						? {
								...prev,
								data: prev.data.map((r) =>
									r.id === refreshedRequest.id ? refreshedRequest : r
								),
							}
						: prev
				);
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

	const renderRequestDetailsBody = (detail: ServiceRequest, isInline: boolean) => (
		<>
			<dl className="sr-details-grid">
				{!isInline && (
					<div className="sr-details-item">
						<dt>Klient</dt>
						<dd>
							{formatClientName(detail.client)} (ID #{detail.clientId})
						</dd>
					</div>
				)}
				<div className="sr-details-item">
					<dt>Telefon klienta</dt>
					<dd>
						<a
							href={`tel:${detail.client.phone}`}
							className="sr-assignment-phone-link"
						>
							{detail.client.phone}
						</a>
					</dd>
				</div>
				{isInline && (
					<div className="sr-details-item">
						<dt>ID profilu klienta</dt>
						<dd>#{detail.clientId}</dd>
					</div>
				)}
				<div className="sr-details-item sr-details-item-full">
					<dt>Adres</dt>
					<dd>
						{formatClientAddress(
							detail.client,
							locationByDistrictId.get(detail.client.districtId)
						)}
					</dd>
				</div>
				<div className="sr-details-item">
					<dt>Kanał / Powiadomienia</dt>
					<dd>
						{REQUEST_CHANNEL_LABELS[detail.channel]} •{' '}
						{NOTIFY_TARGET_LABELS[detail.notifyTarget]}
					</dd>
				</div>
				{!isInline && (
					<div className="sr-details-item">
						<dt>Szacunkowy koszt</dt>
						<dd>
							{detail.estimateMinMinor != null && detail.estimateMaxMinor != null
								? `${formatPln(detail.estimateMinMinor)} – ${formatPln(detail.estimateMaxMinor)}`
								: 'Brak wyceny'}
						</dd>
					</div>
				)}
				<div className="sr-details-item">
					<dt>{isInline ? 'Wygasa' : 'Utworzono / Wygasa'}</dt>
					<dd>
						{isInline
							? formatDateTime(detail.expiresAt)
							: `${formatDateTime(detail.createdAt)} / ${formatDateTime(detail.expiresAt)}`}
					</dd>
				</div>
				{(detail.preferredFrom || detail.preferredTo) && (
					<div className="sr-details-item">
						<dt>Preferowany termin</dt>
						<dd>
							{detail.preferredFrom ? formatDateTime(detail.preferredFrom) : 'od zaraz'}{' '}
							– {detail.preferredTo ? formatDateTime(detail.preferredTo) : 'bez limitu'}
						</dd>
					</div>
				)}
				{detail.cancelReason && (
					<div className="sr-details-item sr-details-item-full">
						<dt>Powód anulowania</dt>
						<dd>{detail.cancelReason}</dd>
					</div>
				)}
			</dl>

			{onInspectClientConsents && (
				<div className="role-card-actions">
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => onInspectClientConsents(detail.clientId)}
					>
						Zgody RODO klienta #{detail.clientId}
					</button>
				</div>
			)}

			{isCancellableServiceRequestStatus(detail.status) && (
				<div className="sr-details-danger-zone">
					<div>
						<p className="sr-details-danger-title">
							Anulowanie zgłoszenia w imieniu klienta
						</p>
						<p className="sr-details-danger-text">
							Otwarte zgłoszenie może zostać anulowane przez administratora lub
							konsultanta.
						</p>
					</div>
					<button
						type="button"
						className="sr-details-cancel-btn"
						onClick={() => {
							setCancelReason('');
							setCancelError(null);
							setIsCancelOpen(true);
						}}
					>
						Anuluj zgłoszenie
					</button>
				</div>
			)}

			<div className="sr-offers-section">
				<h4 className="sr-offers-heading">
					Oferty dla zgłoszenia #{detail.id} ({requestOffers.length})
				</h4>
				{requestOffers.length === 0 ? (
					<p className="sr-offers-empty">Brak ofert dla tego zgłoszenia.</p>
				) : (
					<ul className="sr-offers-list">
						{requestOffers.map((offer) => (
							<OfferCard
								key={offer.id}
								offer={offer}
								canDecideOnRequest={isCancellableServiceRequestStatus(detail.status)}
								onAccept={(selected) =>
									setPendingOfferDecision({
										type: 'accept',
										offer: selected,
									})
								}
								onReject={(selected) =>
									setPendingOfferDecision({
										type: 'reject',
										offer: selected,
									})
								}
							/>
						))}
					</ul>
				)}
			</div>
		</>
	);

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
							onClick={reloadRequests}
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

			<div className="client-filters" role="region" aria-label="Filtry zgłoszeń">
				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-sr-status">
						Status:
					</label>
					<select
						id="admin-sr-status"
						className="client-filter-select"
						value={statusFilter}
						onChange={(e) => {
							setStatusFilter(e.target.value as 'ALL' | ServiceRequestStatus);
							setPage(0);
						}}
					>
						<option value="ALL">Wszystkie statusy</option>
						{ALL_SERVICE_REQUEST_STATUSES.map((status) => (
							<option key={status} value={status}>
								{SERVICE_REQUEST_STATUS_LABELS[status]}
							</option>
						))}
					</select>
				</div>

				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-sr-category">
						Kategoria:
					</label>
					<select
						id="admin-sr-category"
						className="client-filter-select"
						value={categoryFilter}
						onChange={(e) => {
							setCategoryFilter(e.target.value);
							setPage(0);
						}}
					>
						<option value="">Wszystkie kategorie</option>
						{categories.map((cat) => (
							<option key={cat.id} value={String(cat.id)}>
								{cat.name}
							</option>
						))}
					</select>
				</div>

				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-sr-city">
						Miasto:
					</label>
					<select
						id="admin-sr-city"
						className="client-filter-select"
						value={cityFilter}
						onChange={(e) => {
							setCityFilter(e.target.value);
							setDistrictFilter('');
							setPage(0);
						}}
					>
						<option value="">Wszystkie miasta</option>
						{cities.map((city) => (
							<option key={city.id} value={String(city.id)}>
								{city.name}
							</option>
						))}
					</select>
				</div>

				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-sr-district">
						Dzielnica:
					</label>
					<select
						id="admin-sr-district"
						className="client-filter-select"
						value={districtFilter}
						onChange={(e) => {
							setDistrictFilter(e.target.value);
							setPage(0);
						}}
					>
						<option value="">Wszystkie dzielnice</option>
						{availableDistricts.map((district) => (
							<option key={district.id} value={String(district.id)}>
								{district.name}
							</option>
						))}
					</select>
				</div>

				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-sr-client">
						Klient (imię, nazwisko lub telefon):
					</label>
					<input
						id="admin-sr-client"
						type="search"
						className="role-filter-input"
						placeholder="min. 2 znaki..."
						value={clientSearch}
						onChange={(e) => {
							setClientSearch(e.target.value);
							setPage(0);
						}}
					/>
				</div>

				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-sr-client-id">
						ID profilu odbiorcy:
					</label>
					<input
						id="admin-sr-client-id"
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

				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-sr-from">
						Termin od:
					</label>
					<input
						id="admin-sr-from"
						type="date"
						className="role-filter-input"
						value={availableFrom}
						onChange={(e) => {
							setAvailableFrom(e.target.value);
							setPage(0);
						}}
					/>
				</div>

				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-sr-to">
						Termin do:
					</label>
					<input
						id="admin-sr-to"
						type="date"
						className="role-filter-input"
						value={availableTo}
						onChange={(e) => {
							setAvailableTo(e.target.value);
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

					{renderRequestDetailsBody(selectedRequest, false)}
				</section>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie zgłoszeń...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button type="button" className="client-action-btn" onClick={reloadRequests}>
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
								<li
									key={detail.id}
									className={`client-request-card${isExpanded ? ' role-card-expanded' : ''}`}
								>
									<div className="client-request-card-top">
										<div className="client-request-title-group">
											<span className="client-request-id">
												Zlecenie #{detail.id}
											</span>
											<h3 className="client-request-category">{categoryName}</h3>
										</div>
										<span
											className={`client-status-badge client-status-badge-${SERVICE_REQUEST_STATUS_TONES[detail.status]}`}
										>
											{SERVICE_REQUEST_STATUS_LABELS[detail.status]}
										</span>
									</div>

									<p className="client-request-description">{detail.description}</p>

									<dl className="client-request-meta">
										<div className="client-request-meta-item">
											<dt>Klient:</dt>
											<dd>
												{formatClientName(detail.client)} ({detail.client.phone})
											</dd>
										</div>
										<div className="client-request-meta-item">
											<dt>Lokalizacja:</dt>
											<dd>{location}</dd>
										</div>
										<div className="client-request-meta-item">
											<dt>Szacunkowy koszt:</dt>
											<dd>
												{detail.estimateMinMinor != null &&
												detail.estimateMaxMinor != null
													? `${formatPln(detail.estimateMinMinor)} – ${formatPln(detail.estimateMaxMinor)}`
													: 'Brak wyceny'}
											</dd>
										</div>
										<div className="client-request-meta-item">
											<dt>Data zgłoszenia:</dt>
											<dd>{formatDateTime(detail.createdAt)}</dd>
										</div>
									</dl>

									{isExpanded && (
										<section
											className="role-card-expanded-body"
											aria-label={`Szczegóły zgłoszenia #${detail.id}`}
										>
											{renderRequestDetailsBody(detail, true)}
										</section>
									)}

									<div className="role-card-actions">
										<button
											type="button"
											className={
												isExpanded
													? 'cc-btn cc-btn-secondary'
													: 'cc-btn cc-btn-primary'
											}
											disabled={!isExpanded && isLoadingDetail}
											onClick={() => handleToggleRequestDetails(detail.id)}
										>
											{isExpanded ? 'Zamknij szczegóły' : 'Szczegóły i oferty'}
										</button>
									</div>
								</li>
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

export default AdminServiceRequestsView;
