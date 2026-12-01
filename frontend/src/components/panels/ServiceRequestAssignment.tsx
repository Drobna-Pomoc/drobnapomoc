import { useState, useEffect } from 'react';
import { getCsrfToken } from '../../api/csrf';
import {
	cancelMyServiceRequestAssignment,
	confirmQualityOnMyServiceRequest,
	confirmWorkOnMyServiceRequest,
	getMyServiceRequestAssignment,
} from '../../api/generated/assignments';
import type { Assignment } from '../../api/generated/assignments-model';
import { getMyServiceRequestComplaint } from '../../api/generated/complaints';
import type { Complaint } from '../../api/generated/complaints-model';
import {
	ASSIGNMENT_STATUS_LABELS,
	ASSIGNMENT_STATUS_TONES,
	COMPLAINT_DECISION_LABELS,
	COMPLAINT_STATUS_LABELS,
	COMPLAINT_STATUS_TONES,
	formatClientName,
	formatDateTime,
	formatPln,
} from '../../utils/serviceRequests';
import ConfirmModal from '../common/ConfirmModal';
import './ServiceRequestAssignment.css';

interface ServiceRequestAssignmentProps {
	serviceRequestId: number;
	reloadKey: number;
	onAssignmentChanged: () => void;
}

type PendingAction =
	| { type: 'work-yes' }
	| { type: 'work-no' }
	| { type: 'quality-ok' }
	| { type: 'quality-dispute' }
	| { type: 'cancel' };

const SERVER_CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';
const LOAD_ASSIGNMENT_ERROR = 'Nie udało się pobrać szczegółów realizacji. Spróbuj ponownie.';
const LOAD_COMPLAINT_ERROR = 'Nie udało się pobrać szczegółów reklamacji. Spróbuj ponownie.';

function formatVisitCode(code: string): string {
	return code.split('').join(' ');
}

function getModalConfig(
	action: PendingAction | null,
	isSubmitting: boolean
): {
	title: string;
	description: string;
	confirmLabel: string;
	tone: 'primary' | 'danger';
} {
	if (!action) {
		return { title: '', description: '', confirmLabel: '', tone: 'primary' };
	}
	switch (action.type) {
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
	}
}

function ServiceRequestAssignment({
	serviceRequestId,
	reloadKey,
	onAssignmentChanged,
}: ServiceRequestAssignmentProps) {
	const [assignment, setAssignment] = useState<Assignment | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [localReloadKey, setLocalReloadKey] = useState(0);

	const [complaint, setComplaint] = useState<Complaint | null>(null);
	const [isLoadingComplaint, setIsLoadingComplaint] = useState(false);
	const [complaintError, setComplaintError] = useState<string | null>(null);
	const [complaintReloadKey, setComplaintReloadKey] = useState(0);

	const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
	const [textInput, setTextInput] = useState('');
	const [actionError, setActionError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [statusMessage, setStatusMessage] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		void getMyServiceRequestAssignment(serviceRequestId)
			.then((response) => {
				if (cancelled) {
					return;
				}
				if (response.status === 200) {
					setAssignment(response.data);
					setError(null);
				} else if (response.status === 404) {
					setAssignment(null);
					setError(null);
				} else {
					setError(LOAD_ASSIGNMENT_ERROR);
				}
			})
			.catch(() => {
				if (!cancelled) {
					setError(SERVER_CONNECTION_ERROR);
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
	}, [serviceRequestId, reloadKey, localReloadKey]);

	const shouldLoadComplaint = assignment?.status === 'DISPUTED';

	useEffect(() => {
		if (!shouldLoadComplaint) {
			return;
		}
		let cancelled = false;

		void getMyServiceRequestComplaint(serviceRequestId)
			.then((response) => {
				if (cancelled) {
					return;
				}
				if (response.status === 200) {
					setComplaint(response.data);
					setComplaintError(null);
				} else if (response.status === 404) {
					setComplaint(null);
					setComplaintError(null);
				} else {
					setComplaintError(LOAD_COMPLAINT_ERROR);
				}
			})
			.catch(() => {
				if (!cancelled) {
					setComplaintError(SERVER_CONNECTION_ERROR);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setIsLoadingComplaint(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [serviceRequestId, shouldLoadComplaint, reloadKey, complaintReloadKey]);

	const handleRetryAssignment = () => {
		setIsLoading(true);
		setError(null);
		setLocalReloadKey((prev) => prev + 1);
	};

	const handleRetryComplaint = () => {
		setIsLoadingComplaint(true);
		setComplaintError(null);
		setComplaintReloadKey((prev) => prev + 1);
	};

	const openActionModal = (action: PendingAction) => {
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
		const trimmedText = textInput.trim();
		if (pendingAction.type === 'cancel') {
			if (!trimmedText) {
				setActionError('Podaj powód anulowania realizacji.');
				return;
			}
			if (trimmedText.length > 1000) {
				setActionError('Powód anulowania może mieć maksymalnie 1000 znaków.');
				return;
			}
		}
		if (pendingAction.type === 'quality-dispute') {
			if (!trimmedText) {
				setActionError('Opisz problem, abyśmy mogli otworzyć reklamację.');
				return;
			}
			if (trimmedText.length > 2000) {
				setActionError('Opis reklamacji może mieć maksymalnie 2000 znaków.');
				return;
			}
		}

		setActionError(null);
		setIsSubmitting(true);

		const csrfToken = getCsrfToken();
		const headers: Record<string, string> = csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};

		try {
			let response;
			switch (pendingAction.type) {
				case 'work-yes':
					response = await confirmWorkOnMyServiceRequest(
						serviceRequestId,
						{ workDone: true },
						{ headers }
					);
					break;
				case 'work-no':
					response = await confirmWorkOnMyServiceRequest(
						serviceRequestId,
						{ workDone: false },
						{ headers }
					);
					break;
				case 'quality-ok':
					response = await confirmQualityOnMyServiceRequest(
						serviceRequestId,
						{ qualityOk: true },
						{ headers }
					);
					break;
				case 'quality-dispute':
					response = await confirmQualityOnMyServiceRequest(
						serviceRequestId,
						{ qualityOk: false, complaintDescription: trimmedText },
						{ headers }
					);
					break;
				case 'cancel':
					response = await cancelMyServiceRequestAssignment(
						serviceRequestId,
						{ reason: trimmedText },
						{ headers }
					);
					break;
			}

			if (response.status === 200) {
				setPendingAction(null);
				setTextInput('');
				if (pendingAction.type === 'cancel') {
					setAssignment(null);
					setStatusMessage('Realizacja została anulowana. Zlecenie wróciło do otwartych.');
				} else {
					setAssignment(response.data);
					if (pendingAction.type === 'work-yes') {
						setStatusMessage(
							'Dziękujemy! Praca została potwierdzona — teraz możesz ocenić jej jakość.'
						);
					} else if (pendingAction.type === 'work-no') {
						setStatusMessage(
							'Zgłoszenie zostało zapisane i przekazane do weryfikacji konsultanta.'
						);
					} else if (pendingAction.type === 'quality-ok') {
						setStatusMessage('Dziękujemy za ocenę! Zlecenie zostało zakończone.');
					} else {
						setIsLoadingComplaint(true);
						setComplaintReloadKey((prev) => prev + 1);
						setStatusMessage(
							'Reklamacja została zgłoszona. Nasz konsultant zajmie się sprawą.'
						);
					}
				}
				onAssignmentChanged();
			} else if (response.status >= 500) {
				setActionError(SERVER_CONNECTION_ERROR);
			} else {
				const firstFieldError =
					'errors' in response.data ? response.data.errors?.[0]?.message : undefined;
				setActionError(
					firstFieldError ||
						response.data.message ||
						'Nie udało się wykonać tej operacji.'
				);
			}
		} catch {
			setActionError(SERVER_CONNECTION_ERROR);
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
	const showVisitCode =
		assignment?.visitCode != null &&
		(assignment.status === 'ASSIGNED' || assignment.status === 'IN_PROGRESS');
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
						onClick={handleRetryAssignment}
					>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && assignment && (
				<>
					{showVisitCode && assignment.visitCode && (
						<div className="sr-visit-code-box" aria-label="Kod wizyty">
							<p className="sr-visit-code-label">Kod wizyty</p>
							<p className="sr-visit-code-value">
								{formatVisitCode(assignment.visitCode)}
							</p>
							<p className="sr-visit-code-help">
								Poproś wykonawcę o podanie tego kodu przy drzwiach, aby potwierdzić
								jego tożsamość.
							</p>
						</div>
					)}

					<dl className="sr-assignment-grid">
						<div className="sr-assignment-item">
							<dt>Wykonawca</dt>
							<dd>{formatClientName(assignment.contractor)}</dd>
						</div>
						<div className="sr-assignment-item">
							<dt>Telefon do wykonawcy</dt>
							<dd>
								<a
									href={`tel:${assignment.contractor.phone}`}
									className="sr-assignment-phone-link"
								>
									{assignment.contractor.phone}
								</a>
							</dd>
						</div>
						<div className="sr-assignment-item">
							<dt>Zaplanowany termin</dt>
							<dd>{formatDateTime(assignment.scheduledStart)}</dd>
						</div>
						<div className="sr-assignment-item">
							<dt>Uzgodniona cena</dt>
							<dd className="sr-assignment-price">
								{formatPln(assignment.priceMinor)}
							</dd>
						</div>
						{assignment.startedAt && (
							<div className="sr-assignment-item">
								<dt>Rozpoczęto wizytę</dt>
								<dd>{formatDateTime(assignment.startedAt)}</dd>
							</div>
						)}
						{assignment.finishedAt && (
							<div className="sr-assignment-item">
								<dt>Wykonawca zgłosił zakończenie</dt>
								<dd>{formatDateTime(assignment.finishedAt)}</dd>
							</div>
						)}
						{assignment.workDone != null && assignment.workDoneAt && (
							<div className="sr-assignment-item">
								<dt>Potwierdzenie wykonania (P1)</dt>
								<dd>
									{assignment.workDone
										? 'Tak, praca wykonana'
										: 'Nie, zgłoszono do weryfikacji'}{' '}
									({formatDateTime(assignment.workDoneAt)})
								</dd>
							</div>
						)}
						{assignment.qualityOk != null && assignment.qualityAt && (
							<div className="sr-assignment-item">
								<dt>Ocena jakości (P2)</dt>
								<dd>
									{assignment.qualityOk
										? 'Bez uwag'
										: 'Zgłoszono reklamację'}{' '}
									({formatDateTime(assignment.qualityAt)})
								</dd>
							</div>
						)}
					</dl>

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
									onClick={() => openActionModal({ type: 'work-no' })}
								>
									Nie, praca nie została wykonana
								</button>
								<button
									type="button"
									className="sr-assignment-btn-confirm"
									onClick={() => openActionModal({ type: 'work-yes' })}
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
									onClick={() => openActionModal({ type: 'quality-dispute' })}
								>
									Zgłoś reklamację
								</button>
								<button
									type="button"
									className="sr-assignment-btn-confirm"
									onClick={() => openActionModal({ type: 'quality-ok' })}
								>
									Wszystko w porządku — zakończ zlecenie
								</button>
							</div>
						</div>
					)}

					{shouldLoadComplaint && (
						<div className="sr-complaint-card" aria-labelledby="sr-complaint-heading">
							<div className="sr-complaint-header">
								<h4 id="sr-complaint-heading" className="sr-complaint-heading">
									{complaint ? `Reklamacja #${complaint.id}` : 'Reklamacja'}
								</h4>
								{complaint && (
									<span
										className={`sr-assignment-badge sr-assignment-badge-${COMPLAINT_STATUS_TONES[complaint.status]}`}
									>
										{COMPLAINT_STATUS_LABELS[complaint.status]}
									</span>
								)}
							</div>

							{isLoadingComplaint && (
								<p className="sr-assignment-state">Ładowanie reklamacji...</p>
							)}

							{!isLoadingComplaint && complaintError && (
								<div className="sr-assignment-error" role="alert">
									<p>{complaintError}</p>
									<button
										type="button"
										className="sr-assignment-retry-btn"
										onClick={handleRetryComplaint}
									>
										Spróbuj ponownie
									</button>
								</div>
							)}

							{!isLoadingComplaint && !complaintError && complaint && (
								<>
									<p className="sr-complaint-description">
										{complaint.description}
									</p>
									<dl className="sr-assignment-grid">
										<div className="sr-assignment-item">
											<dt>Data zgłoszenia</dt>
											<dd>{formatDateTime(complaint.openedAt)}</dd>
										</div>
										{complaint.decision && (
											<div className="sr-assignment-item">
												<dt>Decyzja konsultanta</dt>
												<dd className="sr-complaint-decision">
													{COMPLAINT_DECISION_LABELS[complaint.decision]}
												</dd>
											</div>
										)}
										{complaint.closedAt && (
											<div className="sr-assignment-item">
												<dt>Data zamknięcia</dt>
												<dd>{formatDateTime(complaint.closedAt)}</dd>
											</div>
										)}
										{complaint.decisionNote && (
											<div className="sr-assignment-item sr-assignment-item-full">
												<dt>Uzasadnienie decyzji</dt>
												<dd>{complaint.decisionNote}</dd>
											</div>
										)}
									</dl>
								</>
							)}
						</div>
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
								onClick={() => openActionModal({ type: 'cancel' })}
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
				{pendingAction?.type === 'cancel' && (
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
				{pendingAction?.type === 'quality-dispute' && (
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
