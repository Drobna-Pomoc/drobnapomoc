import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import type { CreateOfferInput, Offer } from '@/api/generated/offers-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { DateTimePicker, getFirstFormError } from '@/components/ui/form';
import { getErrorMessage } from '@/lib/api-client';
import {
	formatDateTime,
	formatMinorToPlnInput,
	formatPln,
	parsePlnToMinor,
	toLocalDateTimePickerValue,
} from '@/utils/format';
import { useNegotiateOffer } from '../api/offers-api';
import type { OfferProposalTarget } from '../utils/constants';

export interface OfferProposalModalProps {
	target: OfferProposalTarget | null;
	onClose: () => void;
	onSubmitted: (result: { withdrawnOffer?: Offer; newOffer: Offer }) => void;
}

const offerProposalSchema = z.object({
	pricePln: z
		.string()
		.refine(
			(v) => {
				const minor = parsePlnToMinor(v);
				return minor != null && minor > 0;
			},
			'Podaj poprawną cenę w złotych (większą od 0, np. 120 lub 120,50).'
		),
	proposedStart: z
		.string()
		.min(1, 'Wybierz proponowany termin i godzinę wizyty.')
		.refine((v) => {
			const dt = new Date(v);
			return !Number.isNaN(dt.getTime()) && dt.getTime() > Date.now();
		}, 'Proponowany termin wizyty musi być w przyszłości.'),
	estimatedDurationMinutes: z.string().refine((v) => {
		const trimmed = v.trim();
		if (!trimmed) {
			return true;
		}
		const n = Number(trimmed);
		return Number.isInteger(n) && n >= 1 && n <= 1440;
	}, 'Przewidywany czas pracy musi wynosić od 1 do 1440 minut.'),
	message: z
		.string()
		.refine(
			(v) => v.trim().length <= 1000,
			'Wiadomość do klienta może mieć maksymalnie 1000 znaków.'
		),
});

type OfferProposalFormValues = z.infer<typeof offerProposalSchema>;

const OFFER_FIELD_ORDER = [
	'pricePln',
	'proposedStart',
	'estimatedDurationMinutes',
	'message',
] as const;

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
	const negotiateMutation = useNegotiateOffer();
	const seedOffer = target.activeOffer ?? target.previousOffer;
	const isNegotiatingActive = Boolean(target.activeOffer);
	const [serverError, setServerError] = useState<string | null>(null);
	const [canUsePreferredStart] = useState(
		() =>
			Boolean(target.preferredFrom) && new Date(target.preferredFrom!).getTime() > Date.now()
	);

	const {
		register,
		control,
		setValue,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<OfferProposalFormValues>({
		resolver: zodResolver(offerProposalSchema),
		defaultValues: {
			pricePln: getDefaultPrice(target),
			proposedStart: getDefaultProposedStart(target),
			estimatedDurationMinutes:
				seedOffer?.estimatedDurationMinutes != null
					? String(seedOffer.estimatedDurationMinutes)
					: '',
			message: seedOffer?.message ?? '',
		},
	});

	const hasEstimate = target.estimateMinMinor != null && target.estimateMaxMinor != null;

	const onValidSubmit = async (values: OfferProposalFormValues) => {
		const priceMinor = parsePlnToMinor(values.pricePln)!;
		const trimmedDuration = values.estimatedDurationMinutes.trim();
		const trimmedMessage = values.message.trim();

		const payload: CreateOfferInput = {
			priceMinor,
			proposedStart: new Date(values.proposedStart).toISOString(),
			...(trimmedDuration ? { estimatedDurationMinutes: Number(trimmedDuration) } : {}),
			...(trimmedMessage ? { message: trimmedMessage } : {}),
		};

		setServerError(null);
		try {
			const result = await negotiateMutation.mutateAsync({
				serviceRequestId: target.serviceRequestId,
				existingActiveOfferId: target.activeOffer?.id ?? null,
				input: payload,
			});
			onSubmitted(result);
		} catch (err) {
			setServerError(getErrorMessage(err));
		}
	};

	const modalTitle = isNegotiatingActive
		? `Negocjuj ofertę — Zlecenie #${target.serviceRequestId}`
		: target.previousOffer
			? `Złóż kontrofertę — Zlecenie #${target.serviceRequestId}`
			: `Weź zlecenie #${target.serviceRequestId} — Złóż ofertę`;

	const displayError = serverError ?? getFirstFormError(errors, OFFER_FIELD_ORDER);
	const busy = isSubmitting || negotiateMutation.isPending;

	return (
		<ConfirmModal
			isOpen
			title={modalTitle}
			description={`${target.categoryName}${target.location ? ` • ${target.location}` : ''}`}
			confirmLabel={
				busy
					? 'Wysyłanie...'
					: isNegotiatingActive
						? 'Wycofaj obecną i wyślij nową ofertę'
						: 'Wyślij ofertę'
			}
			cancelLabel="Anuluj"
			tone="primary"
			isSubmitting={busy}
			onConfirm={() => void handleSubmit(onValidSubmit)()}
			onCancel={onClose}
		>
			<div className="role-modal-form">
				{isNegotiatingActive && target.activeOffer && (
					<div className="role-warning-box">
						<p>
							<strong>Aktywna oferta:</strong>{' '}
							{formatPln(target.activeOffer.priceMinor)} •{' '}
							{formatDateTime(target.activeOffer.proposedStart)}
						</p>
						<p>
							Oferty są niezmienne — wysłanie nowej propozycji automatycznie wycofa
							Twoją poprzednią aktywną ofertę i prześle klientowi zaktualizowane
							warunki.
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
								{formatPln(target.estimateMinMinor!)} –{' '}
								{formatPln(target.estimateMaxMinor!)}
							</p>
						)}
						{(target.preferredFrom || target.preferredTo) && (
							<p>
								<strong>Preferowany termin klienta:</strong>{' '}
								{target.preferredFrom
									? formatDateTime(target.preferredFrom)
									: 'dowolny'}{' '}
								–{' '}
								{target.preferredTo ? formatDateTime(target.preferredTo) : 'dowolny'}
							</p>
						)}
					</div>
				)}

				{displayError && (
					<p className="sr-details-modal-error" role="alert">
						{displayError}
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
						{...register('pricePln')}
					/>
					{hasEstimate && (
						<div className="role-quick-pills" style={{ marginTop: '8px' }}>
							<button
								type="button"
								className="role-pill-btn"
								onClick={() =>
									setValue('pricePln', formatMinorToPlnInput(target.estimateMinMinor!))
								}
							>
								Min: {formatPln(target.estimateMinMinor!)}
							</button>
							<button
								type="button"
								className="role-pill-btn"
								onClick={() =>
									setValue(
										'pricePln',
										formatMinorToPlnInput(
											Math.round(
												(target.estimateMinMinor! +
													target.estimateMaxMinor!) /
													2
											)
										)
									)
								}
							>
								Środek wyceny
							</button>
							<button
								type="button"
								className="role-pill-btn"
								onClick={() =>
									setValue('pricePln', formatMinorToPlnInput(target.estimateMaxMinor!))
								}
							>
								Maks: {formatPln(target.estimateMaxMinor!)}
							</button>
						</div>
					)}
				</div>

				<div>
					<Controller
						control={control}
						name="proposedStart"
						render={({ field }) => (
							<DateTimePicker
								id="offer-proposed-start"
								label="Proponowany termin wizyty *"
								value={field.value}
								onChange={field.onChange}
							/>
						)}
					/>
					{canUsePreferredStart && (
						<div className="role-quick-pills" style={{ marginTop: '8px' }}>
							<button
								type="button"
								className="role-pill-btn"
								onClick={() =>
									setValue(
										'proposedStart',
										toLocalDateTimePickerValue(target.preferredFrom!)
									)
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
						{...register('estimatedDurationMinutes')}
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
						{...register('message')}
					/>
				</div>
			</div>
		</ConfirmModal>
	);
}

export function OfferProposalModal({
	target,
	onClose,
	onSubmitted,
}: OfferProposalModalProps) {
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
