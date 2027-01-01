import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { ApiError, SERVER_CONNECTION_ERROR, getErrorMessage } from '@/lib/api-client';
import {
	assignmentsKeys,
	cancelClientAssignment,
	submitQualityConfirmation,
	submitWorkConfirmation,
	useClientAcceptedOffer,
	useClientAssignment,
	useClientComplaint,
} from '../api/assignments-api';
import type { AssignmentActionType } from '../api/assignments-api';
import { ASSIGNMENT_STATUS_LABELS, ASSIGNMENT_STATUS_TONES } from '../utils/constants';
import { AssignmentActionModal } from './assignment-action-modal';
import { AssignmentComplaintBox } from './assignment-complaint-box';
import { AssignmentOfferBox } from './assignment-offer-box';
import { AssignmentSummaryCard } from './assignment-summary-card';

const LOAD_ASSIGNMENT_ERROR = 'Nie udało się pobrać szczegółów realizacji. Spróbuj ponownie.';
const LOAD_COMPLAINT_ERROR = 'Nie udało się pobrać szczegółów reklamacji. Spróbuj ponownie.';
const LOAD_OFFER_ERROR = 'Nie udało się pobrać szczegółów zaakceptowanej oferty.';

const cancelReasonSchema = z
	.string()
	.trim()
	.min(1, 'Podaj powód anulowania realizacji.')
	.max(1000, 'Powód anulowania może mieć maksymalnie 1000 znaków.');

const complaintDescriptionSchema = z
	.string()
	.trim()
	.min(1, 'Opisz problem, abyśmy mogli otworzyć reklamację.')
	.max(2000, 'Opis reklamacji może mieć maksymalnie 2000 znaków.');

export interface ServiceRequestAssignmentProps {
	serviceRequestId: number;
	reloadKey?: number;
	onAssignmentChanged: () => void;
}

function mapLoadError(error: unknown, fallback: string): string | null {
	if (!error) {
		return null;
	}
	if (error instanceof ApiError && error.status === 0) {
		return SERVER_CONNECTION_ERROR;
	}
	return fallback;
}

export function ServiceRequestAssignment({
	serviceRequestId,
	reloadKey = 0,
	onAssignmentChanged,
}: ServiceRequestAssignmentProps) {
	const queryClient = useQueryClient();

	const assignmentQuery = useClientAssignment(serviceRequestId, reloadKey);
	const assignment = assignmentQuery.data ?? null;
	const assignmentOfferId = assignment?.offerId ?? null;
	const shouldLoadComplaint = assignment?.status === 'DISPUTED';

	const offerQuery = useClientAcceptedOffer(serviceRequestId, assignmentOfferId, reloadKey);
	const complaintQuery = useClientComplaint(serviceRequestId, shouldLoadComplaint, reloadKey);

	const [pendingAction, setPendingAction] = useState<AssignmentActionType | null>(null);
	const [textInput, setTextInput] = useState('');
	const [actionError, setActionError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [statusMessage, setStatusMessage] = useState<string | null>(null);

	const openActionModal = (action: AssignmentActionType) => {
		setTextInput('');
		setActionError(null);
		setPendingAction(action);
	};

	const closeActionModal = () => {
		if (isSubmitting) {
			return;
		}
		setPendingAction(null);
		setActionError(null);
	};

	const handleConfirmAction = async () => {
		if (!pendingAction) {
			return;
		}
		if (pendingAction === 'cancel') {
			const parsed = cancelReasonSchema.safeParse(textInput);
			if (!parsed.success) {
				setActionError(parsed.error.issues[0]?.message ?? 'Nieprawidłowy powód.');
				return;
			}
		}
		if (pendingAction === 'quality-dispute') {
			const parsed = complaintDescriptionSchema.safeParse(textInput);
			if (!parsed.success) {
				setActionError(parsed.error.issues[0]?.message ?? 'Nieprawidłowy opis.');
				return;
			}
		}

		setActionError(null);
		setIsSubmitting(true);
		const trimmedText = textInput.trim();
		const assignmentKey = assignmentsKeys.client(serviceRequestId, reloadKey);

		try {
			let feedback = '';
			switch (pendingAction) {
				case 'work-yes': {
					const updated = await submitWorkConfirmation(serviceRequestId, {
						workDone: true,
					});
					queryClient.setQueryData(assignmentKey, updated);
					feedback =
						'Dziękujemy! Praca została potwierdzona — teraz możesz ocenić jej jakość.';
					break;
				}
				case 'work-no': {
					const updated = await submitWorkConfirmation(serviceRequestId, {
						workDone: false,
					});
					queryClient.setQueryData(assignmentKey, updated);
					feedback =
						'Zgłoszenie zostało zapisane i przekazane do weryfikacji konsultanta.';
					break;
				}
				case 'quality-ok': {
					const updated = await submitQualityConfirmation(serviceRequestId, {
						qualityOk: true,
					});
					queryClient.setQueryData(assignmentKey, updated);
					feedback = 'Dziękujemy za ocenę! Zlecenie zostało zakończone.';
					break;
				}
				case 'quality-dispute': {
					const updated = await submitQualityConfirmation(serviceRequestId, {
						qualityOk: false,
						complaintDescription: trimmedText,
					});
					queryClient.setQueryData(assignmentKey, updated);
					await queryClient.invalidateQueries({
						queryKey: assignmentsKeys.clientComplaint(serviceRequestId, reloadKey),
					});
					feedback = 'Reklamacja została zgłoszona. Nasz konsultant zajmie się sprawą.';
					break;
				}
				case 'cancel': {
					await cancelClientAssignment(serviceRequestId, { reason: trimmedText });
					queryClient.setQueryData(assignmentKey, null);
					feedback = 'Realizacja została anulowana. Zlecenie wróciło do otwartych.';
					break;
				}
			}

			setPendingAction(null);
			setTextInput('');
			setStatusMessage(feedback);
			onAssignmentChanged();
		} catch (err) {
			setActionError(getErrorMessage(err, 'Nie udało się wykonać tej operacji.'));
		} finally {
			setIsSubmitting(false);
		}
	};

	const isLoading = assignmentQuery.isPending;
	const error = mapLoadError(assignmentQuery.error, LOAD_ASSIGNMENT_ERROR);
	const acceptedOffer = assignmentOfferId != null ? (offerQuery.data ?? null) : null;
	const isLoadingOffer = assignmentOfferId != null && offerQuery.isPending;
	const offerError =
		assignmentOfferId != null ? mapLoadError(offerQuery.error, LOAD_OFFER_ERROR) : null;
	const complaint = complaintQuery.data ?? null;
	const isLoadingComplaint = shouldLoadComplaint && complaintQuery.isPending;
	const complaintError = shouldLoadComplaint
		? mapLoadError(complaintQuery.error, LOAD_COMPLAINT_ERROR)
		: null;

	if (!isLoading && !error && !assignment) {
		return null;
	}

	const canConfirmWork =
		assignment != null &&
		(assignment.status === 'ASSIGNED' || assignment.status === 'IN_PROGRESS');
	const canCancelAssignment =
		assignment != null && assignment.status === 'ASSIGNED' && assignment.finishedAt == null;
	const showCancelUnavailableNote = canConfirmWork && !canCancelAssignment;
	const canConfirmQuality = assignment?.status === 'WORK_CONFIRMED';

	return (
		<section className="sr-assignment-section" aria-labelledby="sr-assignment-heading">
			<div className="sr-assignment-header">
				<h3 id="sr-assignment-heading" className="sr-assignment-heading">
					Realizacja zlecenia
				</h3>
				{assignment && (
					<span
						className={`sr-assignment-badge sr-assignment-badge-${ASSIGNMENT_STATUS_TONES[assignment.status]}`}
					>
						{ASSIGNMENT_STATUS_LABELS[assignment.status]}
					</span>
				)}
			</div>

			{statusMessage && (
				<div className="sr-assignment-success" role="status">
					{statusMessage}
				</div>
			)}

			{isLoading && <p className="sr-assignment-state">Ładowanie informacji o realizacji...</p>}

			{!isLoading && error && (
				<div className="sr-assignment-error" role="alert">
					<p>{error}</p>
					<button
						type="button"
						className="sr-assignment-retry-btn"
						onClick={() => void assignmentQuery.refetch()}
					>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && assignment && (
				<>
					<AssignmentSummaryCard assignment={assignment} />

					{(isLoadingOffer || offerError || acceptedOffer) && (
						<AssignmentOfferBox
							offerId={assignment.offerId}
							offer={acceptedOffer}
							isLoading={isLoadingOffer}
							error={offerError}
							onRetry={() => void offerQuery.refetch()}
							variant="client"
						/>
					)}

					{canConfirmWork && (
						<div className="sr-assignment-action-box">
							<h4 className="sr-assignment-action-title">
								Potwierdzenie wykonania pracy
							</h4>
							<p className="sr-assignment-action-text">
								Po wizycie wykonawcy potwierdź, czy umówiona praca została wykonana.
							</p>
							<div className="sr-assignment-action-buttons">
								<button
									type="button"
									className="sr-assignment-btn-danger-secondary"
									onClick={() => openActionModal('work-no')}
								>
									Nie, praca nie została wykonana
								</button>
								<button
									type="button"
									className="sr-assignment-btn-confirm"
									onClick={() => openActionModal('work-yes')}
								>
									Tak, praca została wykonana
								</button>
							</div>
						</div>
					)}

					{canConfirmQuality && (
						<div className="sr-assignment-action-box">
							<h4 className="sr-assignment-action-title">Ocena jakości usługi</h4>
							<p className="sr-assignment-action-text">
								Sprawdź, czy wszystko zostało wykonane prawidłowo i nie wymaga
								poprawek.
							</p>
							<div className="sr-assignment-action-buttons">
								<button
									type="button"
									className="sr-assignment-btn-danger-secondary"
									onClick={() => openActionModal('quality-dispute')}
								>
									Zgłoś reklamację
								</button>
								<button
									type="button"
									className="sr-assignment-btn-confirm"
									onClick={() => openActionModal('quality-ok')}
								>
									Wszystko w porządku — zakończ zlecenie
								</button>
							</div>
						</div>
					)}

					{shouldLoadComplaint && (
						<AssignmentComplaintBox
							complaint={complaint}
							isLoading={isLoadingComplaint}
							error={complaintError}
							onRetry={() => void complaintQuery.refetch()}
						/>
					)}

					{canCancelAssignment && (
						<div className="sr-assignment-cancel-box">
							<div>
								<p className="sr-assignment-cancel-title">
									Rezygnacja z wybranego wykonawcy
								</p>
								<p className="sr-assignment-cancel-text">
									Możesz anulować tę realizację przed rozpoczęciem wizyty.
									Zlecenie wróci wtedy do puli otwartych zleceń.
								</p>
							</div>
							<button
								type="button"
								className="sr-assignment-cancel-btn"
								onClick={() => openActionModal('cancel')}
							>
								Anuluj realizację
							</button>
						</div>
					)}

					{showCancelUnavailableNote && (
						<p className="sr-assignment-info-note">
							Wizyta została już rozpoczęta lub zakończona przez wykonawcę —
							samodzielne anulowanie realizacji nie jest już dostępne. W razie
							problemu zgłoś go w potwierdzeniu wykonania powyżej lub skontaktuj się
							z infolinią.
						</p>
					)}
				</>
			)}

			<AssignmentActionModal
				action={pendingAction}
				textInput={textInput}
				onTextInputChange={setTextInput}
				error={actionError}
				isSubmitting={isSubmitting}
				onConfirm={() => void handleConfirmAction()}
				onCancel={closeActionModal}
			/>
		</section>
	);
}
