import { useCallback, useMemo, useState } from 'react';
import type { ContractorProfile } from '../../api/generated/contractors-model';
import type { City, ServiceCategory } from '../../api/generated/dictionaries-model';
import type { Offer } from '../../api/generated/offers-model';
import type {
	ListOpenServiceRequestsParams,
	ServiceRequestListing,
} from '../../api/generated/service-requests-model';
import { useAsyncData } from '../../hooks/useAsyncData';
import { ApiError, getErrorMessage } from '../../services/apiHelpers';
import {
	fetchOpenServiceRequest,
	fetchOpenServiceRequests,
} from '../../services/contractorRequestsService';
import { fetchMyOffers, withdrawMyOffer } from '../../services/offersService';
import {
	OFFER_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
	buildOfferTargetFromListing,
	formatDateTime,
	formatPln,
} from '../../utils/serviceRequests';
import type { OfferProposalTarget } from '../../utils/serviceRequests';
import ConfirmModal from '../common/ConfirmModal';
import PaginationBar from '../common/PaginationBar';
import OfferProposalModal from './OfferProposalModal';

interface ContractorServiceRequestsViewProps {
	categories: ServiceCategory[];
	cities: City[];
	categoryNameById: Map<number, string>;
	locationByDistrictId: Map<number, string>;
	contractorProfile: ContractorProfile | null;
	onOpenProfile: () => void;
	onOpenOffers: () => void;
}

const PAGE_SIZE = 10;

function ContractorServiceRequestsView({
	categories,
	cities,
	categoryNameById,
	locationByDistrictId,
	contractorProfile,
	onOpenProfile,
	onOpenOffers,
}: ContractorServiceRequestsViewProps) {
	const [categoryFilter, setCategoryFilter] = useState('');
	const [cityFilter, setCityFilter] = useState('');
	const [districtFilter, setDistrictFilter] = useState('');
	const [availableFrom, setAvailableFrom] = useState('');
	const [availableTo, setAvailableTo] = useState('');
	const [profileOnlyFilter, setProfileOnlyFilter] = useState(false);
	const [page, setPage] = useState(0);

	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);
	const [selectedListing, setSelectedListing] = useState<ServiceRequestListing | null>(null);
	const [isLoadingDetail, setIsLoadingDetail] = useState(false);
	const [proposalTarget, setProposalTarget] = useState<OfferProposalTarget | null>(null);
	const [offerToWithdraw, setOfferToWithdraw] = useState<Offer | null>(null);
	const [isWithdrawing, setIsWithdrawing] = useState(false);

	const availableDistricts = useMemo(() => {
		if (!cityFilter) {
			return cities.flatMap((c) => c.districts);
		}
		return cities.find((c) => String(c.id) === cityFilter)?.districts ?? [];
	}, [cities, cityFilter]);

	const activeProfileCategoryIds = useMemo(
		() => (profileOnlyFilter && contractorProfile ? contractorProfile.categoryIds : null),
		[profileOnlyFilter, contractorProfile]
	);
	const activeProfileDistrictIds = useMemo(
		() => (profileOnlyFilter && contractorProfile ? contractorProfile.districtIds : null),
		[profileOnlyFilter, contractorProfile]
	);

	const fetchListingsAndOffers = useCallback(async () => {
		if (availableFrom && availableTo && availableFrom > availableTo) {
			throw new Error('Data początkowa dostępności nie może być późniejsza niż data końcowa.');
		}

		const params: ListOpenServiceRequestsParams = {
			page,
			size: PAGE_SIZE,
		};

		if (profileOnlyFilter) {
			if (activeProfileCategoryIds && activeProfileCategoryIds.length > 0) {
				params.categoryId = activeProfileCategoryIds;
			}
			if (activeProfileDistrictIds && activeProfileDistrictIds.length > 0) {
				params.districtId = activeProfileDistrictIds;
			}
		} else {
			if (categoryFilter) {
				params.categoryId = [Number(categoryFilter)];
			}
			if (districtFilter) {
				params.districtId = [Number(districtFilter)];
			} else if (cityFilter) {
				params.cityId = [Number(cityFilter)];
			}
		}

		if (availableFrom) {
			params.availableFrom = availableFrom;
		}
		if (availableTo) {
			params.availableTo = availableTo;
		}

		const [requestsRes, offersRes] = await Promise.all([
			fetchOpenServiceRequests(params),
			fetchMyOffers({ size: 100 }).catch(() => ({ data: [] as Offer[] })),
		]);
		return {
			listings: requestsRes.data,
			pageInfo: requestsRes.page ?? null,
			myOffers: offersRes.data,
		};
	}, [
		activeProfileCategoryIds,
		activeProfileDistrictIds,
		availableFrom,
		availableTo,
		categoryFilter,
		cityFilter,
		districtFilter,
		page,
		profileOnlyFilter,
	]);

	const {
		data,
		setData,
		isLoading,
		error,
		forceReload,
	} = useAsyncData(fetchListingsAndOffers);

	const listings = useMemo(() => data?.listings ?? [], [data]);
	const pageInfo = data?.pageInfo ?? null;
	const myOffers = useMemo(() => data?.myOffers ?? [], [data]);
	const isNotApprovedError =
		Boolean(error) &&
		(error?.toLowerCase().includes('zatwierdzon') ||
			error?.toLowerCase().includes('not_approved'));

	const offersByRequestId = useMemo(() => {
		const map = new Map<number, Offer[]>();
		for (const offer of myOffers) {
			const existing = map.get(offer.serviceRequestId) ?? [];
			existing.push(offer);
			map.set(offer.serviceRequestId, existing);
		}
		return map;
	}, [myOffers]);

	const handleCityChange = (nextCityId: string) => {
		setCityFilter(nextCityId);
		setDistrictFilter('');
		setProfileOnlyFilter(false);
		setPage(0);
	};

	const handleClearFilters = () => {
		setCategoryFilter('');
		setCityFilter('');
		setDistrictFilter('');
		setAvailableFrom('');
		setAvailableTo('');
		setProfileOnlyFilter(false);
		setPage(0);
	};

	const handleInspectListing = async (listingId: number) => {
		setIsLoadingDetail(true);
		setFeedback(null);
		try {
			const fresh = await fetchOpenServiceRequest(listingId);
			setSelectedListing(fresh);
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setIsLoadingDetail(false);
		}
	};

	const openProposalForListing = (listing: ServiceRequestListing) => {
		const relatedOffers = offersByRequestId.get(listing.id) ?? [];
		const activeOffer = relatedOffers.find((o) => o.status === 'SUBMITTED');
		const previousOffer = relatedOffers.find((o) => o.status !== 'SUBMITTED');
		const categoryName =
			categoryNameById.get(listing.categoryId) ?? `Kategoria #${listing.categoryId}`;
		const location =
			locationByDistrictId.get(listing.districtId) ?? `Dzielnica #${listing.districtId}`;

		setFeedback(null);
		setProposalTarget(
			buildOfferTargetFromListing(listing, categoryName, location, activeOffer, previousOffer)
		);
	};

	const handleOfferSubmitted = ({
		withdrawnOffer,
		newOffer,
	}: {
		withdrawnOffer?: Offer;
		newOffer: Offer;
	}) => {
		setProposalTarget(null);
		setData((prev) => {
			if (!prev) {
				return prev;
			}
			const updated = withdrawnOffer
				? prev.myOffers.map((o) => (o.id === withdrawnOffer.id ? withdrawnOffer : o))
				: prev.myOffers;
			return {
				...prev,
				myOffers: [newOffer, ...updated.filter((o) => o.id !== newOffer.id)],
			};
		});
		setFeedback({
			tone: 'success',
			message: withdrawnOffer
				? `Nowa oferta (${formatPln(newOffer.priceMinor)}) dla zlecenia #${newOffer.serviceRequestId} została wysłana, a poprzednia wycofana.`
				: `Oferta (${formatPln(newOffer.priceMinor)}) dla zlecenia #${newOffer.serviceRequestId} została wysłana do klienta!`,
		});
	};

	const handleConfirmWithdraw = async () => {
		if (!offerToWithdraw) {
			return;
		}
		setIsWithdrawing(true);
		setFeedback(null);
		try {
			const updated = await withdrawMyOffer(offerToWithdraw.id);
			setData((prev) =>
				prev
					? {
							...prev,
							myOffers: prev.myOffers.map((o) => (o.id === updated.id ? updated : o)),
						}
					: prev
			);
			setFeedback({
				tone: 'success',
				message: `Oferta #${updated.id} dla zlecenia #${updated.serviceRequestId} została wycofana.`,
			});
		} catch (err) {
			if (err instanceof ApiError && err.code === 'CONTRACTOR_NOT_APPROVED') {
				onOpenProfile();
			}
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setOfferToWithdraw(null);
			setIsWithdrawing(false);
		}
	};

	const hasProfilePreferences = Boolean(
		contractorProfile &&
			(contractorProfile.categoryIds.length > 0 || contractorProfile.districtIds.length > 0)
	);
	const hasActiveFilters = Boolean(
		categoryFilter ||
			cityFilter ||
			districtFilter ||
			availableFrom ||
			availableTo ||
			profileOnlyFilter
	);

	return (
		<div className="role-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">Dostępne zlecenia</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						Przeglądaj otwarte zgłoszenia, składaj oferty realizacji i negocjuj warunki z
						klientami.
					</p>
				</div>
				<div className="client-panel-header-actions">
					<button type="button" className="client-action-btn" onClick={onOpenOffers}>
						Moje oferty
					</button>
					{!isLoading && (
						<button type="button" className="client-refresh-btn" onClick={forceReload}>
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

			<div className="client-filters" role="region" aria-label="Filtry dostępnych zleceń">
				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="contractor-sr-category">
						Kategoria usługi:
					</label>
					<select
						id="contractor-sr-category"
						className="client-filter-select"
						value={categoryFilter}
						disabled={profileOnlyFilter}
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
					<label className="client-filter-label" htmlFor="contractor-sr-city">
						Miasto:
					</label>
					<select
						id="contractor-sr-city"
						className="client-filter-select"
						value={cityFilter}
						disabled={profileOnlyFilter}
						onChange={(e) => handleCityChange(e.target.value)}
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
					<label className="client-filter-label" htmlFor="contractor-sr-district">
						Dzielnica:
					</label>
					<select
						id="contractor-sr-district"
						className="client-filter-select"
						value={districtFilter}
						disabled={profileOnlyFilter}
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
					<label className="client-filter-label" htmlFor="contractor-sr-from">
						Dostępność od:
					</label>
					<input
						id="contractor-sr-from"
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
					<label className="client-filter-label" htmlFor="contractor-sr-to">
						Dostępność do:
					</label>
					<input
						id="contractor-sr-to"
						type="date"
						className="role-filter-input"
						value={availableTo}
						onChange={(e) => {
							setAvailableTo(e.target.value);
							setPage(0);
						}}
					/>
				</div>

				<div className="role-filter-actions">
					{hasProfilePreferences && (
						<button
							type="button"
							className={`cc-btn ${profileOnlyFilter ? 'cc-btn-primary' : 'cc-btn-secondary'}`}
							onClick={() => {
								setProfileOnlyFilter((prev) => !prev);
								setPage(0);
							}}
						>
							{profileOnlyFilter
								? '✓ Dopasowane do profilu'
								: 'Dopasuj do mojego profilu'}
						</button>
					)}
					{hasActiveFilters && (
						<button
							type="button"
							className="cc-btn cc-btn-secondary"
							onClick={handleClearFilters}
						>
							Wyczyść filtry
						</button>
					)}
				</div>
			</div>

			{selectedListing && (
				<section className="role-detail-panel" aria-label="Szczegóły wybranego zlecenia">
					<div className="role-detail-header">
						<div>
							<span className="client-request-id">Zlecenie #{selectedListing.id}</span>
							<h3 className="client-request-category">
								{categoryNameById.get(selectedListing.categoryId) ??
									`Kategoria #${selectedListing.categoryId}`}
							</h3>
						</div>
						<button
							type="button"
							className="cc-btn cc-btn-secondary"
							onClick={() => setSelectedListing(null)}
						>
							Zamknij podgląd
						</button>
					</div>
					<p className="sr-details-description">{selectedListing.description}</p>
					<dl className="client-request-meta">
						<div className="client-request-meta-item">
							<dt>Lokalizacja:</dt>
							<dd>
								{locationByDistrictId.get(selectedListing.districtId) ??
									`Dzielnica #${selectedListing.districtId}`}
							</dd>
						</div>
						<div className="client-request-meta-item">
							<dt>Szacunkowy koszt:</dt>
							<dd>
								{selectedListing.estimateMinMinor != null &&
								selectedListing.estimateMaxMinor != null
									? `${formatPln(selectedListing.estimateMinMinor)} – ${formatPln(selectedListing.estimateMaxMinor)}`
									: 'Brak wyceny wstępnej'}
							</dd>
						</div>
						{(selectedListing.preferredFrom || selectedListing.preferredTo) && (
							<div className="client-request-meta-item">
								<dt>Preferowany termin:</dt>
								<dd>
									{selectedListing.preferredFrom
										? formatDateTime(selectedListing.preferredFrom)
										: 'dowolny'}{' '}
									–{' '}
									{selectedListing.preferredTo
										? formatDateTime(selectedListing.preferredTo)
										: 'dowolny'}
								</dd>
							</div>
						)}
						<div className="client-request-meta-item">
							<dt>Wygasa:</dt>
							<dd>{formatDateTime(selectedListing.expiresAt)}</dd>
						</div>
					</dl>
					<div className="role-card-actions">
						<button
							type="button"
							className="cc-btn cc-btn-primary"
							onClick={() => openProposalForListing(selectedListing)}
						>
							{(offersByRequestId.get(selectedListing.id) ?? []).some(
								(o) => o.status === 'SUBMITTED'
							)
								? 'Negocjuj moją ofertę'
								: 'Weź zlecenie / Złóż ofertę'}
						</button>
					</div>
				</section>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie dostępnych zleceń...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<div className="role-quick-pills">
						<button type="button" className="client-action-btn" onClick={forceReload}>
							Spróbuj ponownie
						</button>
						{isNotApprovedError && (
							<button
								type="button"
								className="client-primary-btn"
								onClick={onOpenProfile}
							>
								Przejdź do profilu wykonawcy
							</button>
						)}
					</div>
				</div>
			)}

			{!isLoading && !error && listings.length === 0 && (
				<div className="client-panel-empty">
					<p>Brak otwartych zleceń spełniających wybrane kryteria.</p>
					{hasActiveFilters && (
						<button
							type="button"
							className="client-action-btn"
							onClick={handleClearFilters}
						>
							Wyczyść filtry
						</button>
					)}
				</div>
			)}

			{!isLoading && !error && listings.length > 0 && (
				<>
					<ul className="client-request-list">
						{listings.map((listing) => {
							const relatedOffers = offersByRequestId.get(listing.id) ?? [];
							const activeOffer = relatedOffers.find((o) => o.status === 'SUBMITTED');
							const previousOffer = relatedOffers.find((o) => o.status !== 'SUBMITTED');
							const categoryName =
								categoryNameById.get(listing.categoryId) ??
								`Kategoria #${listing.categoryId}`;
							const location =
								locationByDistrictId.get(listing.districtId) ??
								`Dzielnica #${listing.districtId}`;
							const hasEstimate =
								listing.estimateMinMinor != null && listing.estimateMaxMinor != null;

							return (
								<li
									key={listing.id}
									className={`client-request-card${activeOffer ? ' client-request-card-attention' : ''}`}
								>
									<div className="client-request-card-top">
										<div className="client-request-title-group">
											<span className="client-request-id">
												Zlecenie #{listing.id}
											</span>
											<h3 className="client-request-category">{categoryName}</h3>
										</div>
										<div className="role-card-badge-group">
											{activeOffer && (
												<span className="client-status-badge client-status-badge-warning">
													Twoja oferta: {formatPln(activeOffer.priceMinor)}
												</span>
											)}
											{!activeOffer && previousOffer && (
												<span className="client-status-badge client-status-badge-neutral">
													Poprzednia: {OFFER_STATUS_LABELS[previousOffer.status]}
												</span>
											)}
											<span
												className={`client-status-badge client-status-badge-${SERVICE_REQUEST_STATUS_TONES[listing.status]}`}
											>
												{SERVICE_REQUEST_STATUS_LABELS[listing.status]}
											</span>
										</div>
									</div>

									<p className="client-request-description">{listing.description}</p>

									<dl className="client-request-meta">
										<div className="client-request-meta-item">
											<dt>Lokalizacja:</dt>
											<dd>{location}</dd>
										</div>
										<div className="client-request-meta-item">
											<dt>Szacunkowy koszt:</dt>
											<dd>
												{hasEstimate
													? `${formatPln(listing.estimateMinMinor!)} – ${formatPln(listing.estimateMaxMinor!)}`
													: 'Brak wyceny wstępnej'}
											</dd>
										</div>
										<div className="client-request-meta-item">
											<dt>Preferowany termin:</dt>
											<dd>
												{listing.preferredFrom || listing.preferredTo
													? `${listing.preferredFrom ? formatDateTime(listing.preferredFrom) : 'dowolny'} – ${listing.preferredTo ? formatDateTime(listing.preferredTo) : 'dowolny'}`
													: 'Elastyczny'}
											</dd>
										</div>
										<div className="client-request-meta-item">
											<dt>Wygasa:</dt>
											<dd>{formatDateTime(listing.expiresAt)}</dd>
										</div>
									</dl>

									<div className="role-card-actions">
										<button
											type="button"
											className="cc-btn cc-btn-secondary"
											disabled={isLoadingDetail}
											onClick={() => void handleInspectListing(listing.id)}
										>
											Szczegóły
										</button>
										{activeOffer ? (
											<>
												<button
													type="button"
													className="cc-btn cc-btn-danger"
													onClick={() => setOfferToWithdraw(activeOffer)}
												>
													Wycofaj ofertę
												</button>
												<button
													type="button"
													className="cc-btn cc-btn-primary"
													onClick={() => openProposalForListing(listing)}
												>
													Negocjuj ofertę
												</button>
											</>
										) : (
											<button
												type="button"
												className="cc-btn cc-btn-primary"
												onClick={() => openProposalForListing(listing)}
											>
												{previousOffer
													? 'Złóż kontrofertę'
													: 'Weź zlecenie / Złóż ofertę'}
											</button>
										)}
									</div>
								</li>
							);
						})}
					</ul>

					<PaginationBar
						page={pageInfo}
						onPageChange={setPage}
						isDisabled={isLoading}
						itemLabel="zleceń"
					/>
				</>
			)}

			<OfferProposalModal
				target={proposalTarget}
				onClose={() => setProposalTarget(null)}
				onSubmitted={handleOfferSubmitted}
			/>

			<ConfirmModal
				isOpen={offerToWithdraw != null}
				title="Wycofać aktywną ofertę?"
				description={
					offerToWithdraw
						? `Czy na pewno chcesz wycofać ofertę #${offerToWithdraw.id} (${formatPln(offerToWithdraw.priceMinor)}) dla zlecenia #${offerToWithdraw.serviceRequestId}? Po wycofaniu możesz złożyć nową propozycję.`
						: undefined
				}
				confirmLabel={isWithdrawing ? 'Wycofywanie...' : 'Tak, wycofaj ofertę'}
				tone="danger"
				isSubmitting={isWithdrawing}
				onConfirm={() => void handleConfirmWithdraw()}
				onCancel={() => setOfferToWithdraw(null)}
			/>
		</div>
	);
}

export default ContractorServiceRequestsView;
