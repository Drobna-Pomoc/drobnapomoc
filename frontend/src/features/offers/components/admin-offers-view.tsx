import { useState } from 'react';
import type { Offer, OfferStatus } from '@/api/generated/offers-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getErrorMessage } from '@/lib/api-client';
import { formatDateTime, formatPln } from '@/utils/format';
import {
	fetchAdminOffer,
	useAdminOfferDecision,
	useAdminOffers,
} from '../api/offers-api';
import { OFFER_STATUSES, OFFER_STATUS_LABELS } from '../utils/constants';
import { AdminOfferCard } from './admin-offer-card';

export interface AdminOffersViewProps {
	onInspectServiceRequest: (serviceRequestId: number) => void;
	heading?: string;
	lead?: string;
}

export function AdminOffersView({
	onInspectServiceRequest,
	heading = 'Oferty (Admin)',
	lead = 'Monitoruj oferty wykonawców ze wszystkich zgłoszeń oraz podejmuj decyzje w imieniu klientów.',
}: AdminOffersViewProps) {
	const decisionMutation = useAdminOfferDecision();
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

	const { offers, isLoading, error, reload: reloadOffers } = useAdminOffers(activeRequestIdLookup);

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
		setFeedback(null);
		try {
			const updated = await decisionMutation.mutateAsync({
				type,
				serviceRequestId: offer.serviceRequestId,
				offerId: offer.id,
			});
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
		}
	};

	const filteredOffers =
		statusFilter === 'ALL' ? offers : offers.filter((offer) => offer.status === statusFilter);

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
						<h3 className="client-request-category">Podgląd oferty #{inspectedOffer.id}</h3>
						<button
							type="button"
							className="cc-btn cc-btn-secondary"
							onClick={() => setInspectedOffer(null)}
						>
							Zamknij
						</button>
					</div>
					<ul className="sr-offer-list">
						<AdminOfferCard
							offer={inspectedOffer}
							inspectLabel={`Otwórz zlecenie #${inspectedOffer.serviceRequestId}`}
							acceptLabel="Zaakceptuj w imieniu klienta"
							onInspectServiceRequest={onInspectServiceRequest}
							onDecision={(type, offer) => setPendingDecision({ type, offer })}
						/>
					</ul>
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
					{filteredOffers.map((offer) => (
						<AdminOfferCard
							key={offer.id}
							offer={offer}
							onInspectServiceRequest={onInspectServiceRequest}
							onDecision={(type, item) => setPendingDecision({ type, offer: item })}
						/>
					))}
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
					decisionMutation.isPending
						? 'Zapisywanie...'
						: pendingDecision?.type === 'accept'
							? 'Zaakceptuj ofertę'
							: 'Odrzuć ofertę'
				}
				tone={pendingDecision?.type === 'reject' ? 'danger' : 'primary'}
				isSubmitting={decisionMutation.isPending}
				onConfirm={() => void handleConfirmDecision()}
				onCancel={() => {
					if (!decisionMutation.isPending) {
						setPendingDecision(null);
					}
				}}
			/>
		</div>
	);
}
