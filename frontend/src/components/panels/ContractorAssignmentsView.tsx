import { useCallback, useMemo, useState } from 'react';
import type { Assignment, AssignmentStatus } from '../../api/generated/assignments-model';
import type { Complaint } from '../../api/generated/complaints-model';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	cancelContractorAssignment,
	fetchContractorAssignmentComplaint,
	fetchMyContractorAssignment,
	fetchMyContractorAssignments,
	finishContractorAssignment,
	startContractorAssignment,
} from '../../services/assignmentsService';
import {
	ASSIGNMENT_STATUSES,
	ASSIGNMENT_STATUS_LABELS,
	ASSIGNMENT_STATUS_TONES,
	formatClientAddress,
	formatClientName,
	formatDateTime,
	formatPln,
} from '../../utils/serviceRequests';
import { validateTextLength } from '../../utils/validators';
import AssignmentComplaintCard from '../cards/AssignmentComplaintCard';
import ConfirmModal from '../common/ConfirmModal';
import PaginationBar from '../common/PaginationBar';

interface ContractorAssignmentsViewProps {
	categoryNameById: Map<number, string>;
	locationByDistrictId: Map<number, string>;
}

const PAGE_SIZE = 10;

function formatVisitCode(code: string): string {
	return code.split('').join(' ');
}

function ContractorAssignmentsView({
	categoryNameById,
	locationByDistrictId,
}: ContractorAssignmentsViewProps) {
	const [statusFilter, setStatusFilter] = useState<'ALL' | AssignmentStatus>('ALL');
	const [page, setPage] = useState(0);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);

	const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
	const [complaint, setComplaint] = useState<Complaint | null>(null);
	const [isLoadingComplaint, setIsLoadingComplaint] = useState(false);
	const [complaintError, setComplaintError] = useState<string | null>(null);

	const [pendingCancelAssignment, setPendingCancelAssignment] = useState<Assignment | null>(null);
	const [cancelReason, setCancelReason] = useState('');
	const [cancelError, setCancelError] = useState<string | null>(null);
	const [isSubmittingAction, setIsSubmittingAction] = useState(false);

	const fetchAssignmentsPage = useCallback(
		() => fetchMyContractorAssignments({ page, size: PAGE_SIZE }),
		[page]
	);

	const {
		data: assignmentList,
		setData: setAssignmentList,
		isLoading,
		error,
		forceReload: reloadAssignments,
	} = useAsyncData(fetchAssignmentsPage);

	const assignments = useMemo(() => assignmentList?.data ?? [], [assignmentList]);
	const pageInfo = assignmentList?.page ?? null;

	const loadComplaintForAssignment = async (assignmentId: number) => {
		setIsLoadingComplaint(true);
		setComplaintError(null);
		try {
			const loaded = await fetchContractorAssignmentComplaint(assignmentId);
			setComplaint(loaded);
		} catch (err) {
			setComplaintError(getErrorMessage(err));
		} finally {
			setIsLoadingComplaint(false);
		}
	};

	const handleSelectAssignment = async (assignment: Assignment) => {
		setFeedback(null);
		setComplaint(null);
		setComplaintError(null);
		try {
			const fresh = await fetchMyContractorAssignment(assignment.id);
			setSelectedAssignment(fresh);
			if (fresh.status === 'DISPUTED') {
				void loadComplaintForAssignment(fresh.id);
			}
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		}
	};

	const updateAssignmentInState = (updated: Assignment) => {
		setAssignmentList((prev) =>
			prev
				? {
						...prev,
						data: prev.data.map((item) => (item.id === updated.id ? updated : item)),
					}
				: prev
		);
		if (selectedAssignment?.id === updated.id) {
			setSelectedAssignment(updated);
		}
	};

	const handleStartVisit = async (assignment: Assignment) => {
		setFeedback(null);
		setIsSubmittingAction(true);
		try {
			const updated = await startContractorAssignment(assignment.id);
			updateAssignmentInState(updated);
			setFeedback({
				tone: 'success',
				message: `Wizyta dla realizacji #${updated.id} została rozpoczęta.`,
			});
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setIsSubmittingAction(false);
		}
	};

	const handleFinishVisit = async (assignment: Assignment) => {
		setFeedback(null);
		setIsSubmittingAction(true);
		try {
			const updated = await finishContractorAssignment(assignment.id);
			updateAssignmentInState(updated);
			setFeedback({
				tone: 'success',
				message: `Zakończenie pracy dla realizacji #${updated.id} zostało zgłoszone. Klient otrzymał SMS z linkiem do potwierdzenia (P1).`,
			});
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setIsSubmittingAction(false);
		}
	};

	const handleConfirmCancel = async () => {
		if (!pendingCancelAssignment) {
			return;
		}
		const validationError = validateTextLength(cancelReason, {
			emptyMessage: 'Podaj powód rezygnacji z realizacji.',
			maxLength: 1000,
			maxMessage: 'Powód rezygnacji może mieć maksymalnie 1000 znaków.',
		});
		if (validationError) {
			setCancelError(validationError);
			return;
		}

		setCancelError(null);
		setIsSubmittingAction(true);
		try {
			const updated = await cancelContractorAssignment(pendingCancelAssignment.id, {
				reason: cancelReason.trim(),
			});
			updateAssignmentInState(updated);
			setPendingCancelAssignment(null);
			setCancelReason('');
			setFeedback({
				tone: 'success',
				message: `Realizacja #${updated.id} została anulowana. Zlecenie wróciło do puli otwartych zgłoszeń.`,
			});
		} catch (err) {
			setCancelError(getErrorMessage(err));
		} finally {
			setIsSubmittingAction(false);
		}
	};

	const filteredAssignments =
		statusFilter === 'ALL'
			? assignments
			: assignments.filter((item) => item.status === statusFilter);

	return (
		<div className="role-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">Moje realizacje</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						Zarządzaj przyjętymi zleceniami, sprawdzaj kod wizyty, dane kontaktowe klienta
						i postęp potwierdzeń P1/P2.
					</p>
				</div>
				<div className="client-panel-header-actions">
					{!isLoading && (
						<button
							type="button"
							className="client-refresh-btn"
							onClick={reloadAssignments}
						>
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

			{assignments.length > 0 && (
				<div className="client-filters" role="region" aria-label="Filtry realizacji">
					<div className="client-filter-field">
						<label className="client-filter-label" htmlFor="contractor-assign-status">
							Status realizacji:
						</label>
						<select
							id="contractor-assign-status"
							className="client-filter-select"
							value={statusFilter}
							onChange={(e) =>
								setStatusFilter(e.target.value as 'ALL' | AssignmentStatus)
							}
						>
							<option value="ALL">Wszystkie statusy</option>
							{ASSIGNMENT_STATUSES.map((status) => (
								<option key={status} value={status}>
									{ASSIGNMENT_STATUS_LABELS[status]}
								</option>
							))}
						</select>
					</div>
				</div>
			)}

			{selectedAssignment && (
				<section
					className="role-detail-panel"
					aria-label="Szczegóły wybranej realizacji"
				>
					<div className="role-detail-header">
						<div>
							<span className="client-request-id">
								Realizacja #{selectedAssignment.id} • Zlecenie #
								{selectedAssignment.serviceRequestId}
							</span>
							<h3 className="client-request-category">
								{categoryNameById.get(selectedAssignment.categoryId) ??
									`Kategoria #${selectedAssignment.categoryId}`}
							</h3>
						</div>
						<div className="role-card-badge-group">
							<span
								className={`sr-assignment-badge sr-assignment-badge-${ASSIGNMENT_STATUS_TONES[selectedAssignment.status]}`}
							>
								{ASSIGNMENT_STATUS_LABELS[selectedAssignment.status]}
							</span>
							<button
								type="button"
								className="cc-btn cc-btn-secondary"
								onClick={() => setSelectedAssignment(null)}
							>
								Zamknij szczegóły
							</button>
						</div>
					</div>

					{selectedAssignment.visitCode &&
						(selectedAssignment.status === 'ASSIGNED' ||
							selectedAssignment.status === 'IN_PROGRESS') && (
							<div className="sr-visit-code-box" aria-label="Kod wizyty">
								<p className="sr-visit-code-label">Twój kod wizyty</p>
								<p className="sr-visit-code-value">
									{formatVisitCode(selectedAssignment.visitCode)}
								</p>
								<p className="sr-visit-code-help">
									Podaj ten kod klientowi przy drzwiach, aby potwierdzić swoją
									tożsamość przed rozpoczęciem pracy.
								</p>
							</div>
						)}

					<p className="sr-details-description">{selectedAssignment.description}</p>

					<dl className="sr-assignment-grid">
						<div className="sr-assignment-item">
							<dt>Zaplanowany termin</dt>
							<dd>{formatDateTime(selectedAssignment.scheduledStart)}</dd>
						</div>
						<div className="sr-assignment-item">
							<dt>Uzgodniona cena</dt>
							<dd className="sr-assignment-price">
								{formatPln(selectedAssignment.priceMinor)}
							</dd>
						</div>
						{selectedAssignment.client && (
							<>
								<div className="sr-assignment-item">
									<dt>Klient</dt>
									<dd>{formatClientName(selectedAssignment.client)}</dd>
								</div>
								<div className="sr-assignment-item">
									<dt>Telefon do klienta</dt>
									<dd>
										<a
											href={`tel:${selectedAssignment.client.phone}`}
											className="sr-assignment-phone-link"
										>
											{selectedAssignment.client.phone}
										</a>
									</dd>
								</div>
								<div className="sr-assignment-item sr-assignment-item-full">
									<dt>Adres wizyty</dt>
									<dd>
										{formatClientAddress(
											selectedAssignment.client,
											locationByDistrictId.get(
												selectedAssignment.client.districtId
											)
										)}
									</dd>
								</div>
							</>
						)}
						{selectedAssignment.startedAt && (
							<div className="sr-assignment-item">
								<dt>Rozpoczęto wizytę</dt>
								<dd>{formatDateTime(selectedAssignment.startedAt)}</dd>
							</div>
						)}
						{selectedAssignment.finishedAt && (
							<div className="sr-assignment-item">
								<dt>Zgłoszono zakończenie</dt>
								<dd>{formatDateTime(selectedAssignment.finishedAt)}</dd>
							</div>
						)}
						{selectedAssignment.workDone != null && selectedAssignment.workDoneAt && (
							<div className="sr-assignment-item">
								<dt>Potwierdzenie wykonania (P1)</dt>
								<dd>
									{selectedAssignment.workDone
										? 'Tak, praca wykonana'
										: 'Nie, zgłoszono do weryfikacji'}{' '}
									({formatDateTime(selectedAssignment.workDoneAt)})
								</dd>
							</div>
						)}
						{selectedAssignment.qualityOk != null && selectedAssignment.qualityAt && (
							<div className="sr-assignment-item">
								<dt>Ocena jakości (P2)</dt>
								<dd>
									{selectedAssignment.qualityOk
										? 'Bez uwag'
										: 'Zgłoszono reklamację'}{' '}
									({formatDateTime(selectedAssignment.qualityAt)})
								</dd>
							</div>
						)}
						{selectedAssignment.cancelReason && (
							<div className="sr-assignment-item sr-assignment-item-full">
								<dt>Powód anulowania</dt>
								<dd>{selectedAssignment.cancelReason}</dd>
							</div>
						)}
					</dl>

					{(selectedAssignment.status === 'DISPUTED' || complaint || complaintError) && (
						<AssignmentComplaintCard
							complaint={complaint}
							isLoading={isLoadingComplaint}
							error={complaintError}
							onRetry={() => void loadComplaintForAssignment(selectedAssignment.id)}
						/>
					)}
				</section>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie Twoich realizacji...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button
						type="button"
						className="client-action-btn"
						onClick={reloadAssignments}
					>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && assignments.length === 0 && (
				<div className="client-panel-empty">
					<p>Nie masz jeszcze żadnych przypisanych realizacji.</p>
				</div>
			)}

			{!isLoading && !error && assignments.length > 0 && filteredAssignments.length === 0 && (
				<div className="client-panel-empty">
					<p>Brak realizacji o wybranym statusie.</p>
					<button
						type="button"
						className="client-action-btn"
						onClick={() => setStatusFilter('ALL')}
					>
						Pokaż wszystkie
					</button>
				</div>
			)}

			{!isLoading && !error && filteredAssignments.length > 0 && (
				<>
					<ul className="client-request-list">
						{filteredAssignments.map((assignment) => {
							const canStart = assignment.status === 'ASSIGNED';
							const canFinish =
								(assignment.status === 'ASSIGNED' ||
									assignment.status === 'IN_PROGRESS') &&
								assignment.finishedAt == null;
							const canCancel =
								assignment.status === 'ASSIGNED' ||
								assignment.status === 'IN_PROGRESS';
							const categoryName =
								categoryNameById.get(assignment.categoryId) ??
								`Kategoria #${assignment.categoryId}`;

							return (
								<li key={assignment.id} className="client-request-card">
									<div className="client-request-card-top">
										<div className="client-request-title-group">
											<span className="client-request-id">
												Realizacja #{assignment.id} • Zlecenie #
												{assignment.serviceRequestId}
											</span>
											<h3 className="client-request-category">{categoryName}</h3>
										</div>
										<span
											className={`sr-assignment-badge sr-assignment-badge-${ASSIGNMENT_STATUS_TONES[assignment.status]}`}
										>
											{ASSIGNMENT_STATUS_LABELS[assignment.status]}
										</span>
									</div>

									<p className="client-request-description">
										{assignment.description}
									</p>

									<dl className="client-request-meta">
										<div className="client-request-meta-item">
											<dt>Termin wizyty:</dt>
											<dd>{formatDateTime(assignment.scheduledStart)}</dd>
										</div>
										<div className="client-request-meta-item">
											<dt>Cena:</dt>
											<dd>{formatPln(assignment.priceMinor)}</dd>
										</div>
										{assignment.client && (
											<>
												<div className="client-request-meta-item">
													<dt>Klient:</dt>
													<dd>
														{formatClientName(assignment.client)} (
														{assignment.client.phone})
													</dd>
												</div>
												<div className="client-request-meta-item">
													<dt>Adres:</dt>
													<dd>
														{formatClientAddress(
															assignment.client,
															locationByDistrictId.get(
																assignment.client.districtId
															)
														)}
													</dd>
												</div>
											</>
										)}
										{assignment.visitCode &&
											(assignment.status === 'ASSIGNED' ||
												assignment.status === 'IN_PROGRESS') && (
												<div className="client-request-meta-item">
													<dt>Kod wizyty:</dt>
													<dd>
														<strong>{assignment.visitCode}</strong>
													</dd>
												</div>
											)}
									</dl>

									<div className="role-card-actions">
										<button
											type="button"
											className="cc-btn cc-btn-secondary"
											onClick={() => void handleSelectAssignment(assignment)}
										>
											Szczegóły
										</button>
										{canStart && (
											<button
												type="button"
												className="cc-btn cc-btn-primary"
												disabled={isSubmittingAction}
												onClick={() => void handleStartVisit(assignment)}
											>
												Rozpocznij wizytę
											</button>
										)}
										{canFinish && (
											<button
												type="button"
												className="cc-btn cc-btn-primary"
												disabled={isSubmittingAction}
												onClick={() => void handleFinishVisit(assignment)}
											>
												Zakończ wizytę
											</button>
										)}
										{canCancel && (
											<button
												type="button"
												className="cc-btn cc-btn-danger"
												disabled={isSubmittingAction}
												onClick={() => {
													setCancelReason('');
													setCancelError(null);
													setPendingCancelAssignment(assignment);
												}}
											>
												Anuluj realizację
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
						itemLabel="realizacji"
					/>
				</>
			)}

			<ConfirmModal
				isOpen={pendingCancelAssignment != null}
				title="Zrezygnować z realizacji?"
				description={
					pendingCancelAssignment
						? `Czy na pewno chcesz anulować realizację #${pendingCancelAssignment.id}? Zlecenie wróci na giełdę otwartych zgłoszeń.`
						: undefined
				}
				confirmLabel={isSubmittingAction ? 'Anulowanie...' : 'Potwierdź rezygnację'}
				tone="danger"
				isSubmitting={isSubmittingAction}
				onConfirm={() => void handleConfirmCancel()}
				onCancel={() => {
					if (!isSubmittingAction) {
						setPendingCancelAssignment(null);
						setCancelError(null);
					}
				}}
			>
				<div className="sr-assignment-modal-field">
					<label className="sr-assignment-modal-label" htmlFor="contractor-cancel-reason">
						Powód rezygnacji *
					</label>
					<textarea
						id="contractor-cancel-reason"
						className="sr-assignment-modal-textarea"
						rows={3}
						maxLength={1000}
						placeholder="Opisz krótko powód rezygnacji..."
						value={cancelReason}
						onChange={(e) => setCancelReason(e.target.value)}
					/>
					{cancelError && (
						<p className="sr-assignment-modal-error" role="alert">
							{cancelError}
						</p>
					)}
				</div>
			</ConfirmModal>
		</div>
	);
}

export default ContractorAssignmentsView;
