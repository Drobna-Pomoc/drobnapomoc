import { useEffect, useState } from 'react';
import {
	acceptLinkOffer,
	listLinkOffers,
	rejectLinkOffer,
} from '../../api/generated/offers';
import type { LinkOffer } from '../../api/generated/offers-model';
import {
	formatDateTime,
	formatDurationMinutes,
	formatPln,
} from '../../utils/serviceRequests';
import ConfirmModal from '../common/ConfirmModal';
import {
	LINK_SERVER_ERROR,
	extractLinkErrorMessage,
	getCsrfHeaders,
} from './linkApiUtils';

interface ReviewOffersLinkViewProps {
	token: string;
	onLinkExpired: () => void;
}

type OfferModalState = {
	action: 'accept' | 'reject';
	offer: LinkOffer;
} | null;

function ReviewOffersLinkView({ token, onLinkExpired }: ReviewOffersLinkViewProps) {
	const [offers, setOffers] = useState<LinkOffer[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [actionError, setActionError] = useState<string | null>(null);
	const [statusMessage, setStatusMessage] = useState<string | null>(null);
	const [acceptedOffer, setAcceptedOffer] = useState<LinkOffer | null>(null);
	const [modalState, setModalState] = useState<OfferModalState>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		let cancelled = false;

		void listLinkOffers(token)
			.then((res) => {
				if (cancelled) {
					return;
				}
				if (res.status === 410) {
					onLinkExpired();
					return;
				}
				if (res.status === 200) {
					setOffers(res.data.data);
				} else {
					setLoadError('Nie udało się pobrać listy ofert.');
				}
			})
			.catch(() => {
				if (!cancelled) {
					setLoadError(LINK_SERVER_ERROR);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setIsLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [token, reloadKey, onLinkExpired]);

	const handleReload = () => {
		setIsLoading(true);
		setLoadError(null);
		setReloadKey((prev) => prev + 1);
	};

	const handleConfirmAction = async () => {
		if (!modalState) {
			return;
		}
		const { action, offer } = modalState;
		setActionError(null);
		setStatusMessage(null);
		setIsSubmitting(true);

		try {
			const headers = getCsrfHeaders();
			const res =
				action === 'accept'
					? await acceptLinkOffer(token, offer.id, { headers })
					: await rejectLinkOffer(token, offer.id, { headers });

			if (res.status === 410) {
				setModalState(null);
				onLinkExpired();
				return;
			}

			if (res.status === 200) {
				setModalState(null);
				if (action === 'accept') {
					setAcceptedOffer(res.data);
				} else {
					setOffers((prev) => prev.filter((item) => item.id !== offer.id));
					setStatusMessage(
						`Oferta od wykonawcy ${offer.contractor.firstName} została odrzucona.`
					);
				}
			} else if (res.status >= 500) {
				setModalState(null);
				setActionError(LINK_SERVER_ERROR);
			} else {
				setModalState(null);
				setActionError(
					extractLinkErrorMessage(
						res.data,
						action === 'accept'
							? 'Nie udało się zaakceptować oferty.'
							: 'Nie udało się odrzucić oferty.'
					)
				);
			}
		} catch {
			setModalState(null);
			setActionError(LINK_SERVER_ERROR);
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isLoading) {
		return (
			<section className="al-card">
				<p className="al-loading">Ładowanie ofert wykonawców...</p>
			</section>
		);
	}

	if (loadError) {
		return (
			<section className="al-card al-card-error" role="alert">
				<h1 className="al-title">Nie udało się wczytać ofert</h1>
				<p className="al-subtitle">{loadError}</p>
				<div className="al-actions">
					<button type="button" className="al-btn al-btn-secondary" onClick={handleReload}>
						Spróbuj ponownie
					</button>
				</div>
			</section>
		);
	}

	if (acceptedOffer) {
		return (
			<section className="al-card al-card-success" role="status">
				<p className="al-eyebrow">Oferta zaakceptowana</p>
				<h1 className="al-title">Wybrano wykonawcę: {acceptedOffer.contractor.firstName}</h1>
				<p className="al-subtitle">
					Dziękujemy za wybór oferty. Odrzuciliśmy pozostałe oferty i wysłaliśmy
					wykonawcy dane potrzebne do wizyty.
				</p>
				<dl className="al-meta-grid">
					<div className="al-meta-item">
						<dt>Ustalona cena</dt>
						<dd>{formatPln(acceptedOffer.priceMinor)}</dd>
					</div>
					<div className="al-meta-item">
						<dt>Planowany termin wizyty</dt>
						<dd>{formatDateTime(acceptedOffer.proposedStart)}</dd>
					</div>
				</dl>
				<div className="al-help-box">
					Za chwilę otrzymasz SMS z <strong>4-cyfrowym kodem wizyty</strong>. Poproś o
					ten kod wykonawcę przy drzwiach.
				</div>
			</section>
		);
	}

	return (
		<section className="al-card">
			<div>
				<p className="al-eyebrow">Wybór wykonawcy</p>
				<h1 className="al-title">Oferty wykonawców</h1>
				<p className="al-subtitle">
					Zapoznaj się z propozycjami wykonawców i wybierz najdogodniejszą ofertę.
				</p>
			</div>

			{actionError && (
				<p className="al-alert al-alert-error" role="alert">
					{actionError}
				</p>
			)}

			{statusMessage && (
				<p className="al-alert al-alert-info" role="status">
					{statusMessage}
				</p>
			)}

			{offers.length === 0 ? (
				<div className="al-help-box">
					Obecnie nie ma żadnych oczekujących ofert do tego zlecenia. Gdy pojawi się nowa
					oferta, wyślemy kolejną wiadomość SMS.
				</div>
			) : (
				<ul className="al-offer-list">
					{offers.map((offer) => (
						<li key={offer.id} className="al-offer-card">
							<div className="al-header-row">
								<div>
									<p className="al-eyebrow">Wykonawca</p>
									<h2 className="al-section-title">
										{offer.contractor.firstName}
									</h2>
								</div>
								<p className="al-offer-price">{formatPln(offer.priceMinor)}</p>
							</div>

							<dl className="al-meta-grid">
								<div className="al-meta-item">
									<dt>Proponowany termin</dt>
									<dd>{formatDateTime(offer.proposedStart)}</dd>
								</div>
								{offer.estimatedDurationMinutes != null && (
									<div className="al-meta-item">
										<dt>Przewidywany czas</dt>
										<dd>
											{formatDurationMinutes(offer.estimatedDurationMinutes)}
										</dd>
									</div>
								)}
							</dl>

							{offer.message && (
								<p className="al-offer-message">{offer.message}</p>
							)}

							<div className="al-actions">
								<button
									type="button"
									className="al-btn al-btn-danger"
									onClick={() => setModalState({ action: 'reject', offer })}
								>
									Odrzuć
								</button>
								<button
									type="button"
									className="al-btn al-btn-primary"
									onClick={() => setModalState({ action: 'accept', offer })}
								>
									Zaakceptuj ofertę
								</button>
							</div>
						</li>
					))}
				</ul>
			)}

			<ConfirmModal
				isOpen={modalState != null}
				title={
					modalState?.action === 'accept'
						? 'Zaakceptować wybraną ofertę?'
						: 'Odrzucić tę ofertę?'
				}
				description={
					modalState
						? modalState.action === 'accept'
							? `Czy na pewno chcesz wybrać ofertę wykonawcy ${modalState.offer.contractor.firstName} za ${formatPln(modalState.offer.priceMinor)} (${formatDateTime(modalState.offer.proposedStart)})?`
							: `Czy na pewno chcesz odrzucić ofertę wykonawcy ${modalState.offer.contractor.firstName}? Pozostałe oferty pozostaną dostępne.`
						: undefined
				}
				confirmLabel={
					isSubmitting
						? 'Zapisywanie...'
						: modalState?.action === 'accept'
							? 'Tak, zaakceptuj ofertę'
							: 'Tak, odrzuć ofertę'
				}
				tone={modalState?.action === 'accept' ? 'primary' : 'danger'}
				isSubmitting={isSubmitting}
				onConfirm={handleConfirmAction}
				onCancel={() => setModalState(null)}
			/>
		</section>
	);
}

export default ReviewOffersLinkView;
