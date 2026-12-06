import { useCallback, useState } from 'react';
import type { Offer, OfferStatus } from '../../api/generated/offers-model';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getErrorMessage } from '../../services/apiHelpers';
import { fetchAdminServiceRequests } from '../../services/contractorRequestsService';
import {
	acceptAdminOffer,
	fetchAdminOffer,
	fetchAdminServiceRequestOffers,
	rejectAdminOffer,
} from '../../services/offersService';
import {
	DECISION_CHANNEL_LABELS,
	OFFER_STATUSES,
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
	formatClientName,
	formatDateTime,
	formatDurationMinutes,
	formatPln,
} from '../../utils/serviceRequests';
import ConfirmModal from '../common/ConfirmModal';

interface AdminOffersViewProps {
	onInspectServiceRequest: (serviceRequestId: number) => void;
	heading?: string;
	lead?: string;
}

function AdminOffersView({
	onInspectServiceRequest,
	heading = 'Oferty (Admin)',
	lead = 'Monitoruj oferty wykonawców ze wszystkich zgłoszeń oraz podejmuj decyzje w imieniu klientów.',
}: AdminOffersViewProps) {
	const [statusFilter, setStatusFilter] = useState<'ALL' | OfferStatus>('ALL');
	const [requestIdQuery, setRequestIdQuery] = useState('');
	const [activeRequestIdLookup, setActiveRequestIdLookup] = useState<number | null>(null);
	const [offerIdQuery, setOfferIdQuery] = useState('');

	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);
	const [inspectedOffer, setInspectedOffer] = useState<Offer | null>(null);
	const [pendingDecision, setPendingDecision] = useState<{
		type: 'accept' | 'reject';
		offer: Offer;
	} | null>(null);
	const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);

	const fetchOffers = useCallback(async () => {
		if (activeRequestIdLookup != null) {
			return fetchAdminServiceRequestOffers(activeRequestIdLookup);
		}
		const requestsRes = await fetchAdminServiceRequests({ size: 20 });
		const offerLists = await Promise.all(
			requestsRes.data.map((req) =>
				fetchAdminServiceRequestOffers(req.id).catch(() => [] as Offer[])
			)
		);
		return offerLists
			.flat()
			.sort(
				(a, b) =>
					new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
			);
	}, [activeRequestIdLookup]);

	const {
		data: offersData,
		setData: setOffersData,
		isLoading,
		error,
		forceReload: reloadOffers,
	} = useAsyncData(fetchOffers);

	const offers = offersData ?? [];

	const handleLookupByRequest = () => {
		const id = Number(requestIdQuery.trim());
		if (!Number.isInteger(id) || id < 1) {
			setFeedback({ tone: 'error', message: 'Podaj poprawny identyfikator zgłoszenia.' });
			return;
		}
		setFeedback(null);
		setStatusFilter('ALL');
		if (activeRequestIdLookup === id) {
			reloadOffers();
		} else {
			setActiveRequestIdLookup(id);
		}
	};

	const handleLookupByOfferId = async () => {
		const id = Number(offerIdQuery.trim());
		if (!Number.isInteger(id) || id < 1) {
			setFeedback({ tone: 'error', message: 'Podaj poprawny identyfikator oferty.' });
			return;
		}
		setFeedback(null);
		try {
			const offer = await fetchAdminOffer(id);
			setInspectedOffer(offer);
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		}
	};

	const handleConfirmDecision = async () => {
		if (!pendingDecision) {
			return;
		}
		const { type, offer } = pendingDecision;
		setIsSubmittingDecision(true);
		setFeedback(null);
		try {
			const updated =
				type === 'accept'
					? await acceptAdminOffer(offer.serviceRequestId, offer.id)
					: await rejectAdminOffer(offer.serviceRequestId, offer.id);

			setOffersData((prev) =>
				(prev ?? []).map((item) => {
					if (item.id === updated.id) {
						return updated;
					}
					if (
						type === 'accept' &&
						item.serviceRequestId === updated.serviceRequestId &&
						item.status === 'SUBMITTED'
					) {
						return { ...item, status: 'REJECTED' };
					}
					return item;
				})
			);
			if (inspectedOffer?.id === updated.id) {
				setInspectedOffer(updated);
			}
			setPendingDecision(null);
			setFeedback({
				tone: 'success',
				message:
					type === 'accept'
						? `Oferta #${updated.id} została zaakceptowana w imieniu klienta.`
						: `Oferta #${updated.id} została odrzucona w imieniu klienta.`,
			});
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
			setPendingDecision(null);
		} finally {
			setIsSubmittingDecision(false);
		}
	};

	const filteredOffers =
		statusFilter === 'ALL'
			? offers
			: offers.filter((offer) => offer.status === statusFilter);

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
							onClick={() => {
								setRequestIdQuery('');
								if (activeRequestIdLookup != null) {
									setActiveRequestIdLookup(null);
								} else {
									reloadOffers();
								}
							}}
						>
							Odśwież wszystkie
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

			<div className="client-filters" role="region" aria-label="Wyszukiwanie i filtry ofert">
				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-offers-status">
						Status oferty:
					</label>
					<select
						id="admin-offers-status"
						className="client-filter-select"
						value={statusFilter}
						onChange={(e) => setStatusFilter(e.target.value as 'ALL' | OfferStatus)}
					>
						<option value="ALL">Wszystkie statusy</option>
						{OFFER_STATUSES.map((status) => (
							<option key={status} value={status}>
								{OFFER_STATUS_LABELS[status]}
							</option>
						))}
					</select>
				</div>

				<div className="role-inline-lookup">
					<div className="client-filter-field">
						<label className="client-filter-label" htmlFor="admin-offers-req-id">
							Oferty dla zgłoszenia ID:
						</label>
						<input
							id="admin-offers-req-id"
							type="number"
							min={1}
							className="role-filter-input"
							placeholder="np. 1024"
							value={requestIdQuery}
							onChange={(e) => setRequestIdQuery(e.target.value)}
						/>
					</div>
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={handleLookupByRequest}
					>
						Pobierz oferty
					</button>
				</div>

				<div className="role-inline-lookup">
					<div className="client-filter-field">
						<label className="client-filter-label" htmlFor="admin-offers-offer-id">
							Znajdź ofertę po ID:
						</label>
						<input
							id="admin-offers-offer-id"
							type="number"
							min={1}
							className="role-filter-input"
							placeholder="np. 512"
							value={offerIdQuery}
							onChange={(e) => setOfferIdQuery(e.target.value)}
						/>
					</div>
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => void handleLookupByOfferId()}
					>
						Pokaż ofertę
					</button>
				</div>
			</div>

			{inspectedOffer && (
				<section className="role-detail-panel" aria-label="Podgląd pojedynczej oferty">
					<div className="role-detail-header">
						<div>
							<span className="client-request-id">
								Oferta #{inspectedOffer.id} • Zlecenie #
								{inspectedOffer.serviceRequestId}
							</span>
							<h3 className="client-request-category">
								{formatClientName(inspectedOffer.contractor)} —{' '}
								{formatPln(inspectedOffer.priceMinor)}
							</h3>
						</div>
						<div className="role-card-badge-group">
							<span
								className={`sr-offer-badge sr-offer-badge-${OFFER_STATUS_TONES[inspectedOffer.status]}`}
							>
								{OFFER_STATUS_LABELS[inspectedOffer.status]}
							</span>
							<button
								type="button"
								className="cc-btn cc-btn-secondary"
								onClick={() => setInspectedOffer(null)}
							>
								Zamknij
							</button>
						</div>
					</div>

					<dl className="sr-offer-meta">
						<div className="sr-offer-meta-item">
							<dt>Termin wizyty:</dt>
							<dd>{formatDateTime(inspectedOffer.proposedStart)}</dd>
						</div>
						{inspectedOffer.estimatedDurationMinutes != null && (
							<div className="sr-offer-meta-item">
								<dt>Czas pracy:</dt>
								<dd>
									{formatDurationMinutes(inspectedOffer.estimatedDurationMinutes)}
								</dd>
							</div>
						)}
						<div className="sr-offer-meta-item">
							<dt>Złożono:</dt>
							<dd>{formatDateTime(inspectedOffer.submittedAt)}</dd>
						</div>
						{inspectedOffer.decidedAt && (
							<div className="sr-offer-meta-item">
								<dt>Decyzja:</dt>
								<dd>
									{formatDateTime(inspectedOffer.decidedAt)}
									{inspectedOffer.decidedVia
										? ` (${DECISION_CHANNEL_LABELS[inspectedOffer.decidedVia]})`
										: ''}
								</dd>
							</div>
						)}
					</dl>

					{inspectedOffer.message && (
						<div className="sr-offer-message">
							<p className="sr-offer-message-label">Wiadomość wykonawcy:</p>
							<p className="sr-offer-message-text">{inspectedOffer.message}</p>
						</div>
					)}

					<div className="role-card-actions">
						<button
							type="button"
							className="cc-btn cc-btn-secondary"
							onClick={() => onInspectServiceRequest(inspectedOffer.serviceRequestId)}
						>
							Otwórz zlecenie #{inspectedOffer.serviceRequestId}
						</button>
						{inspectedOffer.status === 'SUBMITTED' && (
							<>
								<button
									type="button"
									className="cc-btn cc-btn-danger"
									onClick={() =>
										setPendingDecision({ type: 'reject', offer: inspectedOffer })
									}
								>
									Odrzuć
								</button>
								<button
									type="button"
									className="cc-btn cc-btn-primary"
									onClick={() =>
										setPendingDecision({ type: 'accept', offer: inspectedOffer })
									}
								>
									Zaakceptuj w imieniu klienta
								</button>
							</>
						)}
					</div>
				</section>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie ofert...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button type="button" className="client-action-btn" onClick={reloadOffers}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && filteredOffers.length === 0 && (
				<div className="client-panel-empty">
					<p>Brak ofert spełniających wybrane kryteria.</p>
				</div>
			)}

			{!isLoading && !error && filteredOffers.length > 0 && (
				<ul className="client-request-list">
					{filteredOffers.map((offer) => {
						const isSubmitted = offer.status === 'SUBMITTED';
						return (
							<li
								key={offer.id}
								className={`sr-offer-card${isSubmitted ? ' sr-offer-card-pending' : ''}${offer.status === 'ACCEPTED' ? ' sr-offer-card-accepted' : ''}${offer.status === 'REJECTED' ? ' sr-offer-card-rejected' : ''}`}
							>
								<div className="sr-offer-card-top">
									<div>
										<span className="client-request-id">
											Oferta #{offer.id} • Zlecenie #{offer.serviceRequestId}
										</span>
										<p className="sr-offer-contractor">
											{formatClientName(offer.contractor)}
										</p>
										<p className="sr-offer-price">{formatPln(offer.priceMinor)}</p>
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
										<p className="sr-offer-message-label">
											Wiadomość wykonawcy:
										</p>
										<p className="sr-offer-message-text">{offer.message}</p>
									</div>
								)}

								<div className="role-card-actions">
									<button
										type="button"
										className="cc-btn cc-btn-secondary"
										onClick={() =>
											void fetchAdminOffer(offer.id)
												.then(setInspectedOffer)
												.catch((err) =>
													setFeedback({
														tone: 'error',
														message: getErrorMessage(err),
													})
												)
										}
									>
										Szczegóły oferty
									</button>
									<button
										type="button"
										className="cc-btn cc-btn-secondary"
										onClick={() =>
											onInspectServiceRequest(offer.serviceRequestId)
										}
									>
										Zobacz zlecenie #{offer.serviceRequestId}
									</button>
									{isSubmitted && (
										<>
											<button
												type="button"
												className="cc-btn cc-btn-danger"
												onClick={() =>
													setPendingDecision({ type: 'reject', offer })
												}
											>
												Odrzuć
											</button>
											<button
												type="button"
												className="cc-btn cc-btn-primary"
												onClick={() =>
													setPendingDecision({ type: 'accept', offer })
												}
											>
												Zaakceptuj ofertę
											</button>
										</>
									)}
								</div>
							</li>
						);
					})}
				</ul>
			)}

			<ConfirmModal
				isOpen={pendingDecision != null}
				title={
					pendingDecision?.type === 'accept'
						? `Zaakceptować ofertę #${pendingDecision.offer.id} w imieniu klienta?`
						: `Odrzucić ofertę #${pendingDecision?.offer.id} w imieniu klienta?`
				}
				description={
					pendingDecision?.type === 'accept'
						? `Cena: ${formatPln(pendingDecision.offer.priceMinor)}, termin: ${formatDateTime(pendingDecision.offer.proposedStart)}. Pozostałe złożone oferty zostaną odrzucone.`
						: 'Odrzucenie oferty pozostawi zgłoszenie otwarte dla innych wykonawców.'
				}
				confirmLabel={
					isSubmittingDecision
						? 'Zapisywanie...'
						: pendingDecision?.type === 'accept'
							? 'Zaakceptuj ofertę'
							: 'Odrzuć ofertę'
				}
				tone={pendingDecision?.type === 'reject' ? 'danger' : 'primary'}
				isSubmitting={isSubmittingDecision}
				onConfirm={() => void handleConfirmDecision()}
				onCancel={() => {
					if (!isSubmittingDecision) {
						setPendingDecision(null);
					}
				}}
			/>
		</div>
	);
}

export default AdminOffersView;
