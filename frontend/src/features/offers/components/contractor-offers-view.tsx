import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Offer, OfferList, OfferStatus } from '@/api/generated/offers-model';
import type { ServiceRequestListing } from '@/api/generated/service-requests-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { ApiError, getErrorMessage } from '@/lib/api-client';
import { useDictionaries } from '@/lib/dictionaries';
import { formatPln } from '@/utils/format';
import {
	fetchMyOffer,
	fetchOpenListingForOffer,
	offersKeys,
	useMyOffers,
	useWithdrawMyOffer,
} from '../api/offers-api';
import {
	OFFER_STATUSES,
	OFFER_STATUS_LABELS,
	buildOfferTargetFromListing,
	type OfferProposalTarget,
} from '../utils/constants';
import {
	ContractorOfferCard,
	type ContractorOfferDetail,
} from './contractor-offer-card';
import { OfferProposalModal } from './offer-proposal-modal';

export interface ContractorOffersViewProps {
	onOpenServiceRequests: () => void;
	onOpenAssignments: () => void;
}

const PAGE_SIZE = 10;

export function ContractorOffersView({
	onOpenServiceRequests,
	onOpenAssignments,
}: ContractorOffersViewProps) {
	const queryClient = useQueryClient();
	const { categoryNameById, locationByDistrictId } = useDictionaries();
	const withdrawMutation = useWithdrawMyOffer();

	const [statusFilter, setStatusFilter] = useState<'ALL' | OfferStatus>('ALL');
	const [page, setPage] = useState(0);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);
	const [selectedOfferDetail, setSelectedOfferDetail] = useState<ContractorOfferDetail | null>(
		null
	);
	const [isLoadingDetail, setIsLoadingDetail] = useState(false);
	const [offerToWithdraw, setOfferToWithdraw] = useState<Offer | null>(null);
	const [proposalTarget, setProposalTarget] = useState<OfferProposalTarget | null>(null);

	const {
		data: offerList,
		isLoading,
		error,
		reload: reloadOffers,
	} = useMyOffers({
		...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
		page,
		size: PAGE_SIZE,
	});

	const offers = offerList?.data ?? [];
	const pageInfo = offerList?.page ?? null;

	const handleToggleOfferDetails = async (offerId: number) => {
		if (selectedOfferDetail?.offer.id === offerId) {
			setSelectedOfferDetail(null);
			return;
		}
		setIsLoadingDetail(true);
		setFeedback(null);
		try {
			const offer = await fetchMyOffer(offerId);
			queryClient.setQueriesData<OfferList>(
				{ queryKey: [...offersKeys.all, 'my-list'] },
				(prev) =>
					prev
						? {
								...prev,
								data: prev.data.map((item) => (item.id === offer.id ? offer : item)),
							}
						: prev
			);
			let listing: ServiceRequestListing | null = null;
			let requestClosedNote: string | undefined;
			try {
				listing = await fetchOpenListingForOffer(offer.serviceRequestId);
			} catch (err) {
				if (err instanceof ApiError && err.status === 404) {
					requestClosedNote =
						'To zgłoszenie nie jest już otwarte na giełdzie (zostało przyjęte, zamknięte lub wygasło).';
				}
			}
			setSelectedOfferDetail({ offer, listing, requestClosedNote });
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setIsLoadingDetail(false);
		}
	};

	const handleOpenNegotiation = async (offer: Offer) => {
		setFeedback(null);
		try {
			const listing = await fetchOpenListingForOffer(offer.serviceRequestId);
			const categoryName =
				categoryNameById.get(listing.categoryId) ?? `Kategoria #${listing.categoryId}`;
			const location =
				locationByDistrictId.get(listing.districtId) ?? `Dzielnica #${listing.districtId}`;

			setProposalTarget(
				buildOfferTargetFromListing(
					listing,
					categoryName,
					location,
					offer.status === 'SUBMITTED' ? offer : undefined,
					offer.status !== 'SUBMITTED' ? offer : undefined
				)
			);
		} catch (err) {
			if (err instanceof ApiError && err.status === 404) {
				setFeedback({
					tone: 'error',
					message:
						'Zgłoszenie nie jest już otwarte — nie można złożyć nowej oferty ani negocjować.',
				});
			} else {
				setFeedback({ tone: 'error', message: getErrorMessage(err) });
			}
		}
	};

	const handleConfirmWithdraw = async () => {
		if (!offerToWithdraw) {
			return;
		}
		setFeedback(null);
		try {
			const updated = await withdrawMutation.mutateAsync(offerToWithdraw.id);
			if (selectedOfferDetail?.offer.id === updated.id) {
				setSelectedOfferDetail((prev) => (prev ? { ...prev, offer: updated } : null));
			}
			setFeedback({
				tone: 'success',
				message: `Oferta #${updated.id} została wycofana. Możesz teraz złożyć nową kontrofertę.`,
			});
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setOfferToWithdraw(null);
		}
	};

	const handleOfferSubmitted = ({ newOffer }: { withdrawnOffer?: Offer; newOffer: Offer }) => {
		setProposalTarget(null);
		setFeedback({
			tone: 'success',
			message: `Nowa oferta #${newOffer.id} (${formatPln(newOffer.priceMinor)}) została wysłana do klienta.`,
		});
	};

	return (
		<div className="role-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">Moje oferty</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						Monitoruj status złożonych ofert, wycofuj propozycje lub negocjuj nowe
						warunki.
					</p>
				</div>
				<div className="client-panel-header-actions">
					<button
						type="button"
						className="client-action-btn"
						onClick={onOpenServiceRequests}
					>
						Przeglądaj zlecenia
					</button>
					{!isLoading && (
						<button type="button" className="client-refresh-btn" onClick={reloadOffers}>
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

			<div className="client-filters" role="region" aria-label="Filtry moich ofert">
				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="contractor-offers-status">
						Status oferty:
					</label>
					<select
						id="contractor-offers-status"
						className="client-filter-select"
						value={statusFilter}
						onChange={(e) => {
							setStatusFilter(e.target.value as 'ALL' | OfferStatus);
							setPage(0);
						}}
					>
						<option value="ALL">Wszystkie statusy</option>
						{OFFER_STATUSES.map((status) => (
							<option key={status} value={status}>
								{OFFER_STATUS_LABELS[status]}
							</option>
						))}
					</select>
				</div>
			</div>

			{isLoading && <p className="client-panel-state">Ładowanie Twoich ofert...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button type="button" className="client-action-btn" onClick={reloadOffers}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && offers.length === 0 && (
				<div className="client-panel-empty">
					<p>
						{statusFilter === 'ALL'
							? 'Nie złożyłeś jeszcze żadnej oferty.'
							: 'Brak ofert o wybranym statusie.'}
					</p>
					{statusFilter === 'ALL' ? (
						<button
							type="button"
							className="client-primary-btn"
							onClick={onOpenServiceRequests}
						>
							Przejdź do dostępnych zleceń
						</button>
					) : (
						<button
							type="button"
							className="client-action-btn"
							onClick={() => {
								setStatusFilter('ALL');
								setPage(0);
							}}
						>
							Pokaż wszystkie oferty
						</button>
					)}
				</div>
			)}

			{!isLoading && !error && offers.length > 0 && (
				<>
					<ul className="client-request-list">
						{offers.map((offer) => {
							const isExpanded = selectedOfferDetail?.offer.id === offer.id;
							return (
								<ContractorOfferCard
									key={offer.id}
									offer={offer}
									isExpanded={isExpanded}
									detail={isExpanded ? selectedOfferDetail : null}
									isLoadingDetail={isLoadingDetail}
									categoryNameById={categoryNameById}
									locationByDistrictId={locationByDistrictId}
									onToggleDetails={(id) => void handleToggleOfferDetails(id)}
									onRequestWithdraw={setOfferToWithdraw}
									onOpenNegotiation={(item) => void handleOpenNegotiation(item)}
									onOpenAssignments={onOpenAssignments}
								/>
							);
						})}
					</ul>

					<PaginationBar
						page={pageInfo}
						onPageChange={setPage}
						isDisabled={isLoading}
						itemLabel="ofert"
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
						? `Czy na pewno chcesz wycofać ofertę #${offerToWithdraw.id} (${formatPln(offerToWithdraw.priceMinor)}) dla zlecenia #${offerToWithdraw.serviceRequestId}?`
						: undefined
				}
				confirmLabel={
					withdrawMutation.isPending ? 'Wycofywanie...' : 'Tak, wycofaj ofertę'
				}
				tone="danger"
				isSubmitting={withdrawMutation.isPending}
				onConfirm={() => void handleConfirmWithdraw()}
				onCancel={() => setOfferToWithdraw(null)}
			/>
		</div>
	);
}
