import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { ContractorProfile } from '@/api/generated/contractors-model';
import type { City, ServiceCategory } from '@/api/generated/dictionaries-model';
import type { Offer } from '@/api/generated/offers-model';
import type {
	ListOpenServiceRequestsParams,
	ServiceRequestListing,
} from '@/api/generated/service-requests-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { ApiError, getErrorMessage } from '@/lib/api-client';
import { useDictionaries } from '@/lib/dictionaries';
import { formatPln } from '@/utils/format';
import {
	serviceRequestsKeys,
	useOpenServiceRequestsAndOffers,
	withdrawContractorOffer,
} from '../api/service-requests-api';
import type { OpenListingsAndOffersResult } from '../api/service-requests-api';
import {
	buildOfferTargetFromListing,
} from '../utils/constants';
import type { ServiceRequestOfferProposalTarget } from '../utils/constants';
import { ContractorRequestCard } from './contractor-request-card';
import { ContractorRequestFilters } from './contractor-request-filters';

const PAGE_SIZE = 10;

export interface OfferProposalModalSlotContext {
	target: ServiceRequestOfferProposalTarget | null;
	onClose: () => void;
	onSubmitted: (result: { withdrawnOffer?: Offer; newOffer: Offer }) => void;
}

export interface ContractorServiceRequestsViewProps {
	categories?: ServiceCategory[];
	cities?: City[];
	categoryNameById?: Map<number, string>;
	locationByDistrictId?: Map<number, string>;
	contractorProfile?: ContractorProfile | null;
	onOpenProfile: () => void;
	onOpenOffers: () => void;
	renderOfferModal?: (ctx: OfferProposalModalSlotContext) => ReactNode;
}

export function ContractorServiceRequestsView({
	categories: categoriesProp,
	cities: citiesProp,
	categoryNameById: categoryNameByIdProp,
	locationByDistrictId: locationByDistrictIdProp,
	contractorProfile = null,
	onOpenProfile,
	onOpenOffers,
	renderOfferModal,
}: ContractorServiceRequestsViewProps) {
	const queryClient = useQueryClient();
	const dictionaries = useDictionaries();
	const categories = categoriesProp ?? dictionaries.categories;
	const cities = citiesProp ?? dictionaries.cities;
	const categoryNameById = categoryNameByIdProp ?? dictionaries.categoryNameById;
	const locationByDistrictId = locationByDistrictIdProp ?? dictionaries.locationByDistrictId;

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
	const [proposalTarget, setProposalTarget] = useState<ServiceRequestOfferProposalTarget | null>(
		null
	);
	const [offerToWithdraw, setOfferToWithdraw] = useState<Offer | null>(null);
	const [isWithdrawing, setIsWithdrawing] = useState(false);

	const availableDistricts = useMemo(() => {
		if (!cityFilter) {
			return cities.flatMap((c) => c.districts);
		}
		return cities.find((c) => String(c.id) === cityFilter)?.districts ?? [];
	}, [cities, cityFilter]);

	const validationError =
		availableFrom && availableTo && availableFrom > availableTo
			? 'Data początkowa dostępności nie może być późniejsza niż data końcowa.'
			: null;

	const queryParams = useMemo<ListOpenServiceRequestsParams>(() => {
		const params: ListOpenServiceRequestsParams = {
			page,
			size: PAGE_SIZE,
		};

		if (profileOnlyFilter) {
			if (contractorProfile && contractorProfile.categoryIds.length > 0) {
				params.categoryId = contractorProfile.categoryIds;
			}
			if (contractorProfile && contractorProfile.districtIds.length > 0) {
				params.districtId = contractorProfile.districtIds;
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
		return params;
	}, [
		availableFrom,
		availableTo,
		categoryFilter,
		cityFilter,
		contractorProfile,
		districtFilter,
		page,
		profileOnlyFilter,
	]);

	const listingsQuery = useOpenServiceRequestsAndOffers(queryParams, validationError);

	const listings = useMemo(() => listingsQuery.data?.listings ?? [], [listingsQuery.data]);
	const pageInfo = listingsQuery.data?.pageInfo ?? null;
	const myOffers = useMemo(() => listingsQuery.data?.myOffers ?? [], [listingsQuery.data]);
	const isLoading = validationError === null && listingsQuery.isPending;
	const error =
		validationError ?? (listingsQuery.error ? getErrorMessage(listingsQuery.error) : null);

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
		queryClient.setQueriesData<OpenListingsAndOffersResult>(
			{ queryKey: serviceRequestsKeys.openListingsBase },
			(prev) => {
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
			}
		);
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
			const updated = await withdrawContractorOffer(offerToWithdraw.id);
			queryClient.setQueriesData<OpenListingsAndOffersResult>(
				{ queryKey: serviceRequestsKeys.openListingsBase },
				(prev) =>
					prev
						? {
								...prev,
								myOffers: prev.myOffers.map((o) =>
									o.id === updated.id ? updated : o
								),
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
						<button
							type="button"
							className="client-refresh-btn"
							onClick={() => void listingsQuery.refetch()}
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

			<ContractorRequestFilters
				categories={categories}
				cities={cities}
				availableDistricts={availableDistricts}
				categoryFilter={categoryFilter}
				cityFilter={cityFilter}
				districtFilter={districtFilter}
				availableFrom={availableFrom}
				availableTo={availableTo}
				profileOnlyFilter={profileOnlyFilter}
				hasProfilePreferences={hasProfilePreferences}
				hasActiveFilters={hasActiveFilters}
				onCategoryChange={(value) => {
					setCategoryFilter(value);
					setPage(0);
				}}
				onCityChange={handleCityChange}
				onDistrictChange={(value) => {
					setDistrictFilter(value);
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
				onToggleProfileOnly={() => {
					setProfileOnlyFilter((prev) => !prev);
					setPage(0);
				}}
				onClearFilters={handleClearFilters}
			/>

			{isLoading && <p className="client-panel-state">Ładowanie dostępnych zleceń...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<div className="role-quick-pills">
						<button
							type="button"
							className="client-action-btn"
							onClick={() => void listingsQuery.refetch()}
						>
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
							const previousOffer = relatedOffers.find(
								(o) => o.status !== 'SUBMITTED'
							);
							const categoryName =
								categoryNameById.get(listing.categoryId) ??
								`Kategoria #${listing.categoryId}`;
							const location =
								locationByDistrictId.get(listing.districtId) ??
								`Dzielnica #${listing.districtId}`;

							return (
								<ContractorRequestCard
									key={listing.id}
									listing={listing}
									categoryName={categoryName}
									location={location}
									activeOffer={activeOffer}
									previousOffer={previousOffer}
									onOpenProposal={openProposalForListing}
									onRequestWithdraw={setOfferToWithdraw}
								/>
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

			{renderOfferModal?.({
				target: proposalTarget,
				onClose: () => setProposalTarget(null),
				onSubmitted: handleOfferSubmitted,
			})}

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
