import { useState } from 'react';
import { useAssignmentTracking } from '../../hooks/useAssignmentTracking';
import type { AssignmentActionType } from '../../hooks/useAssignmentTracking';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	ASSIGNMENT_STATUS_LABELS,
	ASSIGNMENT_STATUS_TONES,
	DECISION_CHANNEL_LABELS,
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
	formatDateTime,
	formatDurationMinutes,
	formatPln,
} from '../../utils/serviceRequests';
import { validateTextLength } from '../../utils/validators';
import AssignmentComplaintCard from '../cards/AssignmentComplaintCard';
import AssignmentSummaryCard from '../cards/AssignmentSummaryCard';
import AssignmentActionModal from './AssignmentActionModal';
import './RolePanel.css';
import './ServiceRequestOffers.css';
import './ServiceRequestAssignment.css';

interface ServiceRequestAssignmentProps {
	serviceRequestId: number;
	reloadKey: number;
	onAssignmentChanged: () => void;
}

function ServiceRequestAssignment({
	serviceRequestId,
	reloadKey,
	onAssignmentChanged,
}: ServiceRequestAssignmentProps) {
	const {
		assignment,
		isLoading,
		error,
		retryAssignment,
		acceptedOffer,
		isLoadingOffer,
		offerError,
		retryOffer,
		shouldLoadComplaint,
		complaint,
		isLoadingComplaint,
		complaintError,
		retryComplaint,
		runAction,
	} = useAssignmentTracking(serviceRequestId, reloadKey);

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
			const validationError = validateTextLength(textInput, {
				emptyMessage: 'Podaj powód anulowania realizacji.',
				maxLength: 1000,
				maxMessage: 'Powód anulowania może mieć maksymalnie 1000 znaków.',
			});
			if (validationError) {
				setActionError(validationError);
				return;
			}
		}
		if (pendingAction === 'quality-dispute') {
			const validationError = validateTextLength(textInput, {
				emptyMessage: 'Opisz problem, abyśmy mogli otworzyć reklamację.',
				maxLength: 2000,
				maxMessage: 'Opis reklamacji może mieć maksymalnie 2000 znaków.',
			});
			if (validationError) {
				setActionError(validationError);
				return;
			}
		}

		setActionError(null);
		setIsSubmitting(true);
		try {
			const feedback = await runAction(pendingAction, textInput.trim());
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
						onClick={retryAssignment}
					>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && assignment && (
				<>
					<AssignmentSummaryCard assignment={assignment} />

					{(isLoadingOffer || offerError || acceptedOffer) && (
						<div className="role-highlight-box" aria-label="Powiązana oferta">
							<div className="role-detail-header">
								<h4 className="sr-offers-heading">
									Zaakceptowana oferta #{assignment.offerId}
								</h4>
								{acceptedOffer && (
									<span
										className={`sr-offer-badge sr-offer-badge-${OFFER_STATUS_TONES[acceptedOffer.status]}`}
									>
										{OFFER_STATUS_LABELS[acceptedOffer.status]}
									</span>
								)}
							</div>

							{isLoadingOffer && (
								<p className="sr-assignment-info-note">
									Ładowanie szczegółów zaakceptowanej oferty...
								</p>
							)}

							{!isLoadingOffer && offerError && (
								<div className="role-quick-pills" role="alert">
									<span>{offerError}</span>
									<button
										type="button"
										className="sr-assignment-retry-btn"
										onClick={retryOffer}
									>
										Spróbuj ponownie
									</button>
								</div>
							)}

							{!isLoadingOffer && !offerError && acceptedOffer && (
								<>
									<dl className="sr-offer-meta">
										<div className="sr-offer-meta-item">
											<dt>Cena z oferty:</dt>
											<dd>{formatPln(acceptedOffer.priceMinor)}</dd>
										</div>
										<div className="sr-offer-meta-item">
											<dt>Proponowany termin:</dt>
											<dd>{formatDateTime(acceptedOffer.proposedStart)}</dd>
										</div>
										{acceptedOffer.estimatedDurationMinutes != null && (
											<div className="sr-offer-meta-item">
												<dt>Przewidywany czas:</dt>
												<dd>
													{formatDurationMinutes(
														acceptedOffer.estimatedDurationMinutes
													)}
												</dd>
											</div>
										)}
										<div className="sr-offer-meta-item">
											<dt>Złożono:</dt>
											<dd>{formatDateTime(acceptedOffer.submittedAt)}</dd>
										</div>
										{acceptedOffer.decidedAt && (
											<div className="sr-offer-meta-item">
												<dt>Zaakceptowano:</dt>
												<dd>
													{formatDateTime(acceptedOffer.decidedAt)}
													{acceptedOffer.decidedVia
														? ` (${DECISION_CHANNEL_LABELS[acceptedOffer.decidedVia]})`
														: ''}
												</dd>
											</div>
										)}
									</dl>
									{acceptedOffer.message && (
										<div className="sr-offer-message">
											<p className="sr-offer-message-label">
												Wiadomość od wykonawcy:
											</p>
											<p className="sr-offer-message-text">
												{acceptedOffer.message}
											</p>
										</div>
									)}
								</>
							)}
						</div>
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
						<AssignmentComplaintCard
							complaint={complaint}
							isLoading={isLoadingComplaint}
							error={complaintError}
							onRetry={retryComplaint}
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
				onConfirm={handleConfirmAction}
				onCancel={closeActionModal}
			/>
		</section>
	);
}

export default ServiceRequestAssignment;
