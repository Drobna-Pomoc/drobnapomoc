import { useState } from 'react';
import { useAssignmentTracking } from '../../hooks/useAssignmentTracking';
import type { AssignmentActionType } from '../../hooks/useAssignmentTracking';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	ASSIGNMENT_STATUS_LABELS,
	ASSIGNMENT_STATUS_TONES,
} from '../../utils/serviceRequests';
import { validateTextLength } from '../../utils/validators';
import AssignmentComplaintCard from '../cards/AssignmentComplaintCard';
import AssignmentSummaryCard from '../cards/AssignmentSummaryCard';
import ConfirmModal from '../common/ConfirmModal';
import './ServiceRequestAssignment.css';

interface ServiceRequestAssignmentProps {
	serviceRequestId: number;
	reloadKey: number;
	onAssignmentChanged: () => void;
}

function getModalConfig(
	action: AssignmentActionType | null,
	isSubmitting: boolean
): {
	title: string;
	description: string;
	confirmLabel: string;
	tone: 'primary' | 'danger';
} {
	switch (action) {
		case 'work-yes':
			return {
				title: 'Potwierdzić wykonanie pracy?',
				description:
					'Potwierdzasz, że wykonawca wykonał umówioną pracę. Decyzja jest nieodwracalna — w kolejnym kroku będziesz mógł ocenić jakość usługi.',
				confirmLabel: isSubmitting ? 'Zapisywanie...' : 'Tak, potwierdzam',
				tone: 'primary',
			};
		case 'work-no':
			return {
				title: 'Zgłosić, że praca nie została wykonana?',
				description:
					'Sprawa zostanie przekazana do weryfikacji przez naszego konsultanta. Decyzji nie będzie można zmienić.',
				confirmLabel: isSubmitting ? 'Wysyłanie...' : 'Potwierdź zgłoszenie',
				tone: 'danger',
			};
		case 'quality-ok':
			return {
				title: 'Zakończyć zlecenie bez uwag?',
				description:
					'Potwierdzasz, że usługa została wykonana prawidłowo i nie wymaga poprawek. Zlecenie zostanie oznaczone jako zakończone.',
				confirmLabel: isSubmitting ? 'Zapisywanie...' : 'Potwierdź i zakończ',
				tone: 'primary',
			};
		case 'quality-dispute':
			return {
				title: 'Zgłosić reklamację do usługi?',
				description:
					'Opisz, co zostało wykonane nieprawidłowo. Na podstawie opisu automatycznie otworzymy reklamację, którą zajmie się nasz konsultant.',
				confirmLabel: isSubmitting ? 'Wysyłanie...' : 'Wyślij reklamację',
				tone: 'danger',
			};
		case 'cancel':
			return {
				title: 'Anulować wybraną realizację?',
				description:
					'Anulowanie realizacji odwoła wizytę tego wykonawcy. Twoje zlecenie wróci do puli otwartych zleceń, aby inni wykonawcy mogli złożyć oferty.',
				confirmLabel: isSubmitting ? 'Anulowanie...' : 'Potwierdź anulowanie',
				tone: 'danger',
			};
		default:
			return { title: '', description: '', confirmLabel: '', tone: 'primary' };
	}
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
	const modalConfig = getModalConfig(pendingAction, isSubmitting);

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

			<ConfirmModal
				isOpen={pendingAction !== null}
				title={modalConfig.title}
				description={modalConfig.description}
				confirmLabel={modalConfig.confirmLabel}
				cancelLabel="Wróć"
				tone={modalConfig.tone}
				isSubmitting={isSubmitting}
				onConfirm={handleConfirmAction}
				onCancel={closeActionModal}
			>
				{actionError && (
					<p className="sr-assignment-modal-error" role="alert">
						{actionError}
					</p>
				)}
				{pendingAction === 'cancel' && (
					<div className="sr-assignment-modal-field">
						<label htmlFor="sr-assignment-reason" className="sr-assignment-modal-label">
							Powód anulowania realizacji:
						</label>
						<textarea
							id="sr-assignment-reason"
							className="sr-assignment-modal-textarea"
							rows={3}
							value={textInput}
							onChange={(e) => setTextInput(e.target.value)}
							placeholder="Np. wykonawca nie może przyjechać w umówionym terminie..."
							disabled={isSubmitting}
						/>
					</div>
				)}
				{pendingAction === 'quality-dispute' && (
					<div className="sr-assignment-modal-field">
						<label
							htmlFor="sr-complaint-description"
							className="sr-assignment-modal-label"
						>
							Opis problemu / reklamacji:
						</label>
						<textarea
							id="sr-complaint-description"
							className="sr-assignment-modal-textarea"
							rows={4}
							value={textInput}
							onChange={(e) => setTextInput(e.target.value)}
							placeholder="Opisz dokładnie, co wymaga poprawy lub zostało wykonane nieprawidłowo..."
							disabled={isSubmitting}
						/>
					</div>
				)}
			</ConfirmModal>
		</section>
	);
}

export default ServiceRequestAssignment;
