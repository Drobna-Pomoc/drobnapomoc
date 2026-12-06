import { useCallback, useState } from 'react';
import type { Offer, OfferStatus } from '../../api/generated/offers-model';
import type { ServiceRequestListing } from '../../api/generated/service-requests-model';
import { useAsyncData } from '../../hooks/useAsyncData';
import { ApiError, getErrorMessage } from '../../services/apiHelpers';
import { fetchOpenServiceRequest } from '../../services/contractorRequestsService';
import { fetchMyOffer, fetchMyOffers, withdrawMyOffer } from '../../services/offersService';
import {
	DECISION_CHANNEL_LABELS,
	OFFER_STATUSES,
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
	buildOfferTargetFromListing,
	formatDateTime,
	formatDurationMinutes,
	formatPln,
} from '../../utils/serviceRequests';
import type { OfferProposalTarget } from '../../utils/serviceRequests';
import ConfirmModal from '../common/ConfirmModal';
import PaginationBar from '../common/PaginationBar';
import OfferProposalModal from './OfferProposalModal';

interface ContractorOffersViewProps {
	categoryNameById: Map<number, string>;
	locationByDistrictId: Map<number, string>;
	onOpenServiceRequests: () => void;
	onOpenAssignments: () => void;
}

const PAGE_SIZE = 10;

function ContractorOffersView({
	categoryNameById,
	locationByDistrictId,
	onOpenServiceRequests,
	onOpenAssignments,
}: ContractorOffersViewProps) {
	const [statusFilter, setStatusFilter] = useState<'ALL' | OfferStatus>('ALL');
	const [page, setPage] = useState(0);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);

	const [selectedOfferDetail, setSelectedOfferDetail] = useState<{
		offer: Offer;
		listing: ServiceRequestListing | null;
		requestClosedNote?: string;
	} | null>(null);
	const [isLoadingDetail, setIsLoadingDetail] = useState(false);

	const [offerToWithdraw, setOfferToWithdraw] = useState<Offer | null>(null);
	const [isWithdrawing, setIsWithdrawing] = useState(false);
	const [proposalTarget, setProposalTarget] = useState<OfferProposalTarget | null>(null);

	const fetchOffersPage = useCallback(
		() =>
			fetchMyOffers({
				...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
				page,
				size: PAGE_SIZE,
			}),
		[page, statusFilter]
	);

	const {
		data: offerList,
		setData: setOfferList,
		isLoading,
		error,
		forceReload: reloadOffers,
	} = useAsyncData(fetchOffersPage);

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
			setOfferList((prev) =>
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
				listing = await fetchOpenServiceRequest(offer.serviceRequestId);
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
			const listing = await fetchOpenServiceRequest(offer.serviceRequestId);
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
		setIsWithdrawing(true);
		setFeedback(null);
		try {
			const updated = await withdrawMyOffer(offerToWithdraw.id);
			setOfferList((prev) =>
				prev
					? {
							...prev,
							data: prev.data.map((item) => (item.id === updated.id ? updated : item)),
						}
					: prev
			);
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
			setIsWithdrawing(false);
		}
	};

	const handleOfferSubmitted = ({
		withdrawnOffer,
		newOffer,
	}: {
		withdrawnOffer?: Offer;
		newOffer: Offer;
	}) => {
		setProposalTarget(null);
		setOfferList((prev) => {
			if (!prev) {
				return prev;
			}
			const updated = withdrawnOffer
				? prev.data.map((item) => (item.id === withdrawnOffer.id ? withdrawnOffer : item))
				: prev.data;
			return { ...prev, data: [newOffer, ...updated] };
		});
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
							const isSubmitted = offer.status === 'SUBMITTED';
							const isAccepted = offer.status === 'ACCEPTED';
							const isExpanded = selectedOfferDetail?.offer.id === offer.id;
							const canRenegotiate =
								offer.status === 'SUBMITTED' ||
								offer.status === 'REJECTED' ||
								offer.status === 'WITHDRAWN';

							return (
								<li
									key={offer.id}
									className={`sr-offer-card${isSubmitted ? ' sr-offer-card-pending' : ''}${isAccepted ? ' sr-offer-card-accepted' : ''}${offer.status === 'REJECTED' ? ' sr-offer-card-rejected' : ''}${offer.status === 'WITHDRAWN' || offer.status === 'CANCELLED' ? ' sr-offer-card-inactive' : ''}${isExpanded ? ' role-card-expanded' : ''}`}
								>
									<div className="sr-offer-card-top">
										<div>
											<span className="client-request-id">
												Oferta #{offer.id} • Zlecenie #{offer.serviceRequestId}
											</span>
											<p className="sr-offer-price">
												{formatPln(offer.priceMinor)}
											</p>
										</div>
										<span
											className={`sr-offer-badge sr-offer-badge-${OFFER_STATUS_TONES[offer.status]}`}
										>
											{OFFER_STATUS_LABELS[offer.status]}
										</span>
									</div>

									<dl className="sr-offer-meta">
										<div className="sr-offer-meta-item">
											<dt>Proponowany termin:</dt>
											<dd>{formatDateTime(offer.proposedStart)}</dd>
										</div>
										{offer.estimatedDurationMinutes != null && (
											<div className="sr-offer-meta-item">
												<dt>Przewidywany czas:</dt>
												<dd>
													{formatDurationMinutes(
														offer.estimatedDurationMinutes
													)}
												</dd>
											</div>
										)}
										<div className="sr-offer-meta-item">
											<dt>Złożono:</dt>
											<dd>{formatDateTime(offer.submittedAt)}</dd>
										</div>
										{offer.decidedAt && (
											<div className="sr-offer-meta-item">
												<dt>Decyzja:</dt>
												<dd>
													{formatDateTime(offer.decidedAt)}
													{offer.decidedVia
														? ` (${DECISION_CHANNEL_LABELS[offer.decidedVia]})`
														: ''}
												</dd>
											</div>
										)}
									</dl>

									{offer.message && (
										<div className="sr-offer-message">
											<p className="sr-offer-message-label">Twoja wiadomość:</p>
											<p className="sr-offer-message-text">{offer.message}</p>
										</div>
									)}

									{isExpanded && selectedOfferDetail && (
										<section
											className="role-card-expanded-body"
											aria-label="Szczegóły wybranej oferty"
										>
											{selectedOfferDetail.listing ? (
												<div className="role-highlight-box">
													<p>
														<strong>Zgłoszenie:</strong>{' '}
														{categoryNameById.get(
															selectedOfferDetail.listing.categoryId
														) ??
															`Kategoria #${selectedOfferDetail.listing.categoryId}`}{' '}
														•{' '}
														{locationByDistrictId.get(
															selectedOfferDetail.listing.districtId
														) ??
															`Dzielnica #${selectedOfferDetail.listing.districtId}`}
													</p>
													<p>{selectedOfferDetail.listing.description}</p>
													{selectedOfferDetail.listing.estimateMinMinor !=
														null &&
														selectedOfferDetail.listing
															.estimateMaxMinor != null && (
															<p>
																<strong>Wycena wstępna:</strong>{' '}
																{formatPln(
																	selectedOfferDetail.listing
																		.estimateMinMinor
																)}{' '}
																–{' '}
																{formatPln(
																	selectedOfferDetail.listing
																		.estimateMaxMinor
																)}
															</p>
														)}
												</div>
											) : (
												selectedOfferDetail.requestClosedNote && (
													<p className="sr-assignment-info-note">
														{selectedOfferDetail.requestClosedNote}
													</p>
												)
											)}
										</section>
									)}

									<div className="role-card-actions">
										<button
											type="button"
											className="cc-btn cc-btn-secondary"
											disabled={!isExpanded && isLoadingDetail}
											onClick={() => void handleToggleOfferDetails(offer.id)}
										>
											{isExpanded ? 'Zamknij podgląd' : 'Szczegóły zlecenia'}
										</button>
										{isSubmitted && (
											<button
												type="button"
												className="cc-btn cc-btn-danger"
												onClick={() => setOfferToWithdraw(offer)}
											>
												Wycofaj ofertę
											</button>
										)}
										{canRenegotiate && (
											<button
												type="button"
												className="cc-btn cc-btn-primary"
												onClick={() => void handleOpenNegotiation(offer)}
											>
												{isSubmitted ? 'Negocjuj ofertę' : 'Złóż kontrofertę'}
											</button>
										)}
										{isAccepted && (
											<button
												type="button"
												className="cc-btn cc-btn-primary"
												onClick={onOpenAssignments}
											>
												Przejdź do realizacji →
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
				confirmLabel={isWithdrawing ? 'Wycofywanie...' : 'Tak, wycofaj ofertę'}
				tone="danger"
				isSubmitting={isWithdrawing}
				onConfirm={() => void handleConfirmWithdraw()}
				onCancel={() => setOfferToWithdraw(null)}
			/>
		</div>
	);
}

export default ContractorOffersView;
