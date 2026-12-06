import { useState } from 'react';
import type { CreateOfferInput, Offer } from '../../api/generated/offers-model';
import { getErrorMessage } from '../../services/apiHelpers';
import { negotiateContractorOffer } from '../../services/offersService';
import {
	formatDateTime,
	formatMinorToPlnInput,
	formatPln,
	parsePlnToMinor,
	toLocalDateTimePickerValue,
} from '../../utils/serviceRequests';
import type { OfferProposalTarget } from '../../utils/serviceRequests';
import { validateOfferInput } from '../../utils/validators';
import ConfirmModal from '../common/ConfirmModal';
import DateTimePicker from '../forms/DateTimePicker';

interface OfferProposalModalProps {
	target: OfferProposalTarget | null;
	onClose: () => void;
	onSubmitted: (result: { withdrawnOffer?: Offer; newOffer: Offer }) => void;
}

function getDefaultPrice(target: OfferProposalTarget): string {
	const seed = target.activeOffer ?? target.previousOffer;
	if (seed) {
		return formatMinorToPlnInput(seed.priceMinor);
	}
	if (target.estimateMinMinor != null && target.estimateMaxMinor != null) {
		return formatMinorToPlnInput(
			Math.round((target.estimateMinMinor + target.estimateMaxMinor) / 2)
		);
	}
	return '';
}

function getDefaultProposedStart(target: OfferProposalTarget): string {
	const seed = target.activeOffer ?? target.previousOffer;
	if (seed) {
		const dt = new Date(seed.proposedStart);
		if (!Number.isNaN(dt.getTime()) && dt.getTime() > Date.now()) {
			return toLocalDateTimePickerValue(seed.proposedStart);
		}
	}
	if (target.preferredFrom) {
		const dt = new Date(target.preferredFrom);
		if (!Number.isNaN(dt.getTime()) && dt.getTime() > Date.now()) {
			return toLocalDateTimePickerValue(target.preferredFrom);
		}
	}
	return '';
}

function OfferProposalForm({
	target,
	onClose,
	onSubmitted,
}: {
	target: OfferProposalTarget;
	onClose: () => void;
	onSubmitted: (result: { withdrawnOffer?: Offer; newOffer: Offer }) => void;
}) {
	const seedOffer = target.activeOffer ?? target.previousOffer;
	const isNegotiatingActive = Boolean(target.activeOffer);

	const [pricePln, setPricePln] = useState(() => getDefaultPrice(target));
	const [proposedStart, setProposedStart] = useState(() => getDefaultProposedStart(target));
	const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(() =>
		seedOffer?.estimatedDurationMinutes != null ? String(seedOffer.estimatedDurationMinutes) : ''
	);
	const [message, setMessage] = useState(() => seedOffer?.message ?? '');
	const [canUsePreferredStart] = useState(
		() =>
			Boolean(target.preferredFrom) &&
			new Date(target.preferredFrom!).getTime() > Date.now()
	);
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const hasEstimate = target.estimateMinMinor != null && target.estimateMaxMinor != null;

	const handleSubmit = async () => {
		const validationError = validateOfferInput({
			pricePln,
			proposedStart,
			estimatedDurationMinutes,
			message,
		});
		if (validationError) {
			setError(validationError);
			return;
		}

		const priceMinor = parsePlnToMinor(pricePln)!;
		const trimmedDuration = estimatedDurationMinutes.trim();
		const trimmedMessage = message.trim();

		const payload: CreateOfferInput = {
			priceMinor,
			proposedStart: new Date(proposedStart).toISOString(),
			...(trimmedDuration ? { estimatedDurationMinutes: Number(trimmedDuration) } : {}),
			...(trimmedMessage ? { message: trimmedMessage } : {}),
		};

		setError(null);
		setIsSubmitting(true);
		try {
			const result = await negotiateContractorOffer(
				target.serviceRequestId,
				target.activeOffer?.id ?? null,
				payload
			);
			onSubmitted(result);
		} catch (err) {
			setError(getErrorMessage(err));
		} finally {
			setIsSubmitting(false);
		}
	};

	const modalTitle = isNegotiatingActive
		? `Negocjuj ofertę — Zlecenie #${target.serviceRequestId}`
		: target.previousOffer
			? `Złóż kontrofertę — Zlecenie #${target.serviceRequestId}`
			: `Weź zlecenie #${target.serviceRequestId} — Złóż ofertę`;

	return (
		<ConfirmModal
			isOpen
			title={modalTitle}
			description={`${target.categoryName}${target.location ? ` • ${target.location}` : ''}`}
			confirmLabel={
				isSubmitting
					? 'Wysyłanie...'
					: isNegotiatingActive
						? 'Wycofaj obecną i wyślij nową ofertę'
						: 'Wyślij ofertę'
			}
			cancelLabel="Anuluj"
			tone="primary"
			isSubmitting={isSubmitting}
			onConfirm={() => void handleSubmit()}
			onCancel={onClose}
		>
			<div className="role-modal-form">
				{isNegotiatingActive && target.activeOffer && (
					<div className="role-warning-box">
						<p>
							<strong>Aktywna oferta:</strong> {formatPln(target.activeOffer.priceMinor)} •{' '}
							{formatDateTime(target.activeOffer.proposedStart)}
						</p>
						<p>
							Oferty są niezmienne — wysłanie nowej propozycji automatycznie wycofa Twoją
							poprzednią aktywną ofertę i prześle klientowi zaktualizowane warunki.
						</p>
					</div>
				)}

				{!isNegotiatingActive && target.previousOffer && (
					<div className="role-highlight-box">
						<p>
							<strong>Poprzednia propozycja:</strong>{' '}
							{formatPln(target.previousOffer.priceMinor)} •{' '}
							{formatDateTime(target.previousOffer.proposedStart)}
						</p>
						<p>Dostosuj cenę, termin lub wiadomość i złóż nową ofertę.</p>
					</div>
				)}

				{(hasEstimate || target.preferredFrom || target.preferredTo) && (
					<div className="role-highlight-box">
						{hasEstimate && (
							<p>
								<strong>Wycena wstępna zlecenia:</strong>{' '}
								{formatPln(target.estimateMinMinor!)} – {formatPln(target.estimateMaxMinor!)}
							</p>
						)}
						{(target.preferredFrom || target.preferredTo) && (
							<p>
								<strong>Preferowany termin klienta:</strong>{' '}
								{target.preferredFrom ? formatDateTime(target.preferredFrom) : 'dowolny'} –{' '}
								{target.preferredTo ? formatDateTime(target.preferredTo) : 'dowolny'}
							</p>
						)}
					</div>
				)}

				{error && (
					<p className="sr-details-modal-error" role="alert">
						{error}
					</p>
				)}

				<div className="sr-field">
					<label className="sr-label" htmlFor="offer-price-pln">
						Proponowana cena (zł) *
					</label>
					<input
						id="offer-price-pln"
						type="text"
						inputMode="decimal"
						className="sr-input"
						placeholder="np. 120 lub 120,50"
						value={pricePln}
						onChange={(e) => setPricePln(e.target.value)}
					/>
					{hasEstimate && (
						<div className="role-quick-pills" style={{ marginTop: '8px' }}>
							<button
								type="button"
								className="role-pill-btn"
								onClick={() => setPricePln(formatMinorToPlnInput(target.estimateMinMinor!))}
							>
								Min: {formatPln(target.estimateMinMinor!)}
							</button>
							<button
								type="button"
								className="role-pill-btn"
								onClick={() =>
									setPricePln(
										formatMinorToPlnInput(
											Math.round((target.estimateMinMinor! + target.estimateMaxMinor!) / 2)
										)
									)
								}
							>
								Środek wyceny
							</button>
							<button
								type="button"
								className="role-pill-btn"
								onClick={() => setPricePln(formatMinorToPlnInput(target.estimateMaxMinor!))}
							>
								Maks: {formatPln(target.estimateMaxMinor!)}
							</button>
						</div>
					)}
				</div>

				<div>
					<DateTimePicker
						id="offer-proposed-start"
						label="Proponowany termin wizyty *"
						value={proposedStart}
						onChange={setProposedStart}
					/>
					{canUsePreferredStart && (
						<div className="role-quick-pills" style={{ marginTop: '8px' }}>
							<button
								type="button"
								className="role-pill-btn"
								onClick={() =>
									setProposedStart(toLocalDateTimePickerValue(target.preferredFrom!))
								}
							>
								Użyj preferowanego terminu klienta
							</button>
						</div>
					)}
				</div>

				<div className="sr-field">
					<label className="sr-label" htmlFor="offer-duration-minutes">
						Przewidywany czas pracy (minuty, opcjonalnie)
					</label>
					<input
						id="offer-duration-minutes"
						type="number"
						min={1}
						max={1440}
						className="sr-input"
						placeholder="np. 60"
						value={estimatedDurationMinutes}
						onChange={(e) => setEstimatedDurationMinutes(e.target.value)}
					/>
				</div>

				<div className="sr-details-modal-field">
					<label className="sr-details-modal-label" htmlFor="offer-negotiation-message">
						Wiadomość / warunki negocjacji dla klienta (opcjonalnie)
					</label>
					<textarea
						id="offer-negotiation-message"
						className="sr-details-modal-textarea"
						rows={3}
						maxLength={1000}
						placeholder="Np. Mogę przyjechać punktualnie z częściami zamiennymi, proponuję cenę wraz z dojazdem..."
						value={message}
						onChange={(e) => setMessage(e.target.value)}
					/>
				</div>
			</div>
		</ConfirmModal>
	);
}

function OfferProposalModal({ target, onClose, onSubmitted }: OfferProposalModalProps) {
	if (!target) {
		return null;
	}
	return (
		<OfferProposalForm
			key={`${target.serviceRequestId}-${target.activeOffer?.id ?? target.previousOffer?.id ?? 'new'}`}
			target={target}
			onClose={onClose}
			onSubmitted={onSubmitted}
		/>
	);
}

export default OfferProposalModal;
