import { useCallback, useEffect, useState } from 'react';
import type { Assignment, AssignmentStatus } from '../../api/generated/assignments-model';
import { useAsyncData } from '../../hooks/useAsyncData';
import type { AssignmentActionType } from '../../hooks/useAssignmentTracking';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	cancelAdminAssignment,
	confirmAdminQuality,
	confirmAdminWork,
	fetchAdminAssignment,
	fetchAdminAssignments,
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
import AssignmentSummaryCard from '../cards/AssignmentSummaryCard';
import PaginationBar from '../common/PaginationBar';
import AssignmentActionModal from './AssignmentActionModal';

interface AdminAssignmentsViewProps {
	categoryNameById: Map<number, string>;
	locationByDistrictId: Map<number, string>;
	initialStatusFilter?: 'ALL' | AssignmentStatus;
	initialAssignmentId?: number | null;
	onClearInitialAssignmentId?: () => void;
	onInspectServiceRequest?: (serviceRequestId: number) => void;
	heading?: string;
	lead?: string;
}

const PAGE_SIZE = 10;

function AdminAssignmentsView({
	categoryNameById,
	locationByDistrictId,
	initialStatusFilter = 'ALL',
	initialAssignmentId,
	onClearInitialAssignmentId,
	onInspectServiceRequest,
	heading = 'Realizacje (Admin)',
	lead = 'Monitoruj wszystkie realizacje, rejestruj potwierdzenia P1/P2 w imieniu klienta oraz anuluj problematyczne zlecenia.',
}: AdminAssignmentsViewProps) {
	const [statusFilter, setStatusFilter] = useState<'ALL' | AssignmentStatus>(
		initialStatusFilter
	);
	const [assignmentIdQuery, setAssignmentIdQuery] = useState('');
	const [page, setPage] = useState(0);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);

	const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
	const [pendingAction, setPendingAction] = useState<{
		assignment: Assignment;
		action: AssignmentActionType;
	} | null>(null);
	const [textInput, setTextInput] = useState('');
	const [actionError, setActionError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const fetchAssignmentsPage = useCallback(
		() =>
			fetchAdminAssignments({
				...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
				page,
				size: PAGE_SIZE,
			}),
		[page, statusFilter]
	);

	const {
		data: assignmentList,
		setData: setAssignmentList,
		isLoading,
		error,
		forceReload: reloadAssignments,
	} = useAsyncData(fetchAssignmentsPage);

	const assignments = assignmentList?.data ?? [];
	const pageInfo = assignmentList?.page ?? null;
	const isSelectedInList =
		selectedAssignment != null &&
		assignments.some((a) => a.id === selectedAssignment.id);

	const handleInspectAssignment = async (assignmentId: number, toggle = false) => {
		if (toggle && selectedAssignment?.id === assignmentId) {
			setSelectedAssignment(null);
			return;
		}
		setFeedback(null);
		try {
			const fresh = await fetchAdminAssignment(assignmentId);
			setSelectedAssignment(fresh);
			setAssignmentList((prev) =>
				prev
					? {
							...prev,
							data: prev.data.map((a) => (a.id === fresh.id ? fresh : a)),
						}
					: prev
			);
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		}
	};

	const handleLookupByAssignmentId = async () => {
		const id = Number(assignmentIdQuery.trim());
		if (!Number.isInteger(id) || id < 1) {
			setFeedback({ tone: 'error', message: 'Podaj poprawny identyfikator realizacji.' });
			return;
		}
		await handleInspectAssignment(id);
	};

	useEffect(() => {
		if (initialAssignmentId == null) {
			return;
		}
		let isIgnored = false;
		async function loadInitial() {
			try {
				const fresh = await fetchAdminAssignment(initialAssignmentId!);
				if (!isIgnored) {
					setSelectedAssignment(fresh);
				}
			} catch (err) {
				if (!isIgnored) {
					setFeedback({ tone: 'error', message: getErrorMessage(err) });
				}
			} finally {
				if (!isIgnored) {
					onClearInitialAssignmentId?.();
				}
			}
		}
		void loadInitial();
		return () => {
			isIgnored = true;
		};
	}, [initialAssignmentId, onClearInitialAssignmentId]);

	const openActionModal = (assignment: Assignment, action: AssignmentActionType) => {
		setTextInput('');
		setActionError(null);
		setPendingAction({ assignment, action });
	};

	const handleConfirmAction = async () => {
		if (!pendingAction) {
			return;
		}
		const { assignment, action } = pendingAction;

		if (action === 'cancel') {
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
		if (action === 'quality-dispute') {
			const validationError = validateTextLength(textInput, {
				emptyMessage: 'Podaj opis reklamacji.',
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
			let updated: Assignment;
			let message = '';

			switch (action) {
				case 'work-yes':
					updated = await confirmAdminWork(assignment.id, { workDone: true });
					message = `Zapisano pozytywne potwierdzenie wykonania (P1) dla realizacji #${assignment.id}.`;
					break;
				case 'work-no':
					updated = await confirmAdminWork(assignment.id, { workDone: false });
					message = `Zapisano negatywne P1 dla realizacji #${assignment.id} — przekazano do weryfikacji.`;
					break;
				case 'quality-ok':
					updated = await confirmAdminQuality(assignment.id, { qualityOk: true });
					message = `Zapisano pozytywną ocenę jakości (P2) dla realizacji #${assignment.id}.`;
					break;
				case 'quality-dispute':
					updated = await confirmAdminQuality(assignment.id, {
						qualityOk: false,
						complaintDescription: textInput.trim(),
					});
					message = `Zgłoszono reklamację (P2) dla realizacji #${assignment.id}.`;
					break;
				case 'cancel':
					updated = await cancelAdminAssignment(assignment.id, {
						reason: textInput.trim(),
					});
					message = `Realizacja #${assignment.id} została anulowana.`;
					break;
			}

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
			setPendingAction(null);
			setTextInput('');
			setFeedback({ tone: 'success', message });
		} catch (err) {
			setActionError(getErrorMessage(err));
		} finally {
			setIsSubmitting(false);
		}
	};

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

			<div className="client-filters" role="region" aria-label="Filtry realizacji">
				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-assign-status">
						Status realizacji:
					</label>
					<select
						id="admin-assign-status"
						className="client-filter-select"
						value={statusFilter}
						onChange={(e) => {
							setStatusFilter(e.target.value as 'ALL' | AssignmentStatus);
							setPage(0);
						}}
					>
						<option value="ALL">Wszystkie statusy</option>
						{ASSIGNMENT_STATUSES.map((status) => (
							<option key={status} value={status}>
								{ASSIGNMENT_STATUS_LABELS[status]}
							</option>
						))}
					</select>
				</div>

				<div className="role-inline-lookup">
					<div className="client-filter-field">
						<label className="client-filter-label" htmlFor="admin-assign-id">
							Znajdź realizację po ID:
						</label>
						<input
							id="admin-assign-id"
							type="number"
							min={1}
							className="role-filter-input"
							placeholder="np. 900"
							value={assignmentIdQuery}
							onChange={(e) => setAssignmentIdQuery(e.target.value)}
						/>
					</div>
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => void handleLookupByAssignmentId()}
					>
						Pokaż realizację
					</button>
				</div>
			</div>

			{selectedAssignment && !isSelectedInList && (
				<section
					className="role-detail-panel"
					aria-label={`Szczegóły realizacji #${selectedAssignment.id}`}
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

					<p className="sr-details-description">{selectedAssignment.description}</p>

					<AssignmentSummaryCard assignment={selectedAssignment} />

					{selectedAssignment.client && (
						<dl className="sr-details-grid">
							<div className="sr-details-item">
								<dt>Klient</dt>
								<dd>{formatClientName(selectedAssignment.client)}</dd>
							</div>
							<div className="sr-details-item">
								<dt>Telefon klienta</dt>
								<dd>
									<a
										href={`tel:${selectedAssignment.client.phone}`}
										className="sr-assignment-phone-link"
									>
										{selectedAssignment.client.phone}
									</a>
								</dd>
							</div>
							<div className="sr-details-item sr-details-item-full">
								<dt>Adres klienta</dt>
								<dd>
									{formatClientAddress(
										selectedAssignment.client,
										locationByDistrictId.get(
											selectedAssignment.client.districtId
										)
									)}
								</dd>
							</div>
							{selectedAssignment.cancelReason && (
								<div className="sr-details-item sr-details-item-full">
									<dt>Powód anulowania</dt>
									<dd>{selectedAssignment.cancelReason}</dd>
								</div>
							)}
						</dl>
					)}

					<div className="role-card-actions">
						{onInspectServiceRequest && (
							<button
								type="button"
								className="cc-btn cc-btn-secondary"
								onClick={() =>
									onInspectServiceRequest(selectedAssignment.serviceRequestId)
								}
							>
								Zobacz zlecenie #{selectedAssignment.serviceRequestId}
							</button>
						)}
						{(selectedAssignment.status === 'ASSIGNED' ||
							selectedAssignment.status === 'IN_PROGRESS') && (
							<>
								<button
									type="button"
									className="sr-assignment-btn-danger-secondary"
									onClick={() => openActionModal(selectedAssignment, 'work-no')}
								>
									P1: Praca niewykonana
								</button>
								<button
									type="button"
									className="sr-assignment-btn-confirm"
									onClick={() => openActionModal(selectedAssignment, 'work-yes')}
								>
									P1: Potwierdź wykonanie
								</button>
							</>
						)}
						{selectedAssignment.status === 'WORK_CONFIRMED' && (
							<>
								<button
									type="button"
									className="sr-assignment-btn-danger-secondary"
									onClick={() =>
										openActionModal(selectedAssignment, 'quality-dispute')
									}
								>
									P2: Otwórz reklamację
								</button>
								<button
									type="button"
									className="sr-assignment-btn-confirm"
									onClick={() =>
										openActionModal(selectedAssignment, 'quality-ok')
									}
								>
									P2: Jakość OK (zakończ)
								</button>
							</>
						)}
						{(selectedAssignment.status === 'ASSIGNED' ||
							selectedAssignment.status === 'IN_PROGRESS' ||
							selectedAssignment.status === 'UNDER_REVIEW') && (
							<button
								type="button"
								className="sr-assignment-cancel-btn"
								onClick={() => openActionModal(selectedAssignment, 'cancel')}
							>
								Anuluj realizację
							</button>
						)}
					</div>
				</section>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie realizacji...</p>}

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
					<p>Brak realizacji spełniających wybrane kryteria.</p>
				</div>
			)}

			{!isLoading && !error && assignments.length > 0 && (
				<>
					<ul className="client-request-list">
						{assignments.map((assignment) => {
							const isExpanded = selectedAssignment?.id === assignment.id;
							const detail =
								isExpanded && selectedAssignment ? selectedAssignment : assignment;
							const categoryName =
								categoryNameById.get(detail.categoryId) ??
								`Kategoria #${detail.categoryId}`;
							const canConfirmWork =
								detail.status === 'ASSIGNED' || detail.status === 'IN_PROGRESS';
							const canConfirmQuality = detail.status === 'WORK_CONFIRMED';
							const canCancel =
								detail.status === 'ASSIGNED' ||
								detail.status === 'IN_PROGRESS' ||
								detail.status === 'UNDER_REVIEW';

							return (
								<li
									key={detail.id}
									className={`client-request-card${isExpanded ? ' role-card-expanded' : ''}`}
								>
									<div className="client-request-card-top">
										<div className="client-request-title-group">
											<span className="client-request-id">
												Realizacja #{detail.id} • Zlecenie #
												{detail.serviceRequestId}
											</span>
											<h3 className="client-request-category">{categoryName}</h3>
										</div>
										<span
											className={`sr-assignment-badge sr-assignment-badge-${ASSIGNMENT_STATUS_TONES[detail.status]}`}
										>
											{ASSIGNMENT_STATUS_LABELS[detail.status]}
										</span>
									</div>

									<p className="client-request-description">
										{detail.description}
									</p>

									{isExpanded ? (
										<section
											className="role-card-expanded-body"
											aria-label={`Szczegóły realizacji #${detail.id}`}
										>
											<AssignmentSummaryCard assignment={detail} />

											{detail.client && (
												<dl className="sr-details-grid">
													<div className="sr-details-item">
														<dt>Klient</dt>
														<dd>{formatClientName(detail.client)}</dd>
													</div>
													<div className="sr-details-item">
														<dt>Telefon klienta</dt>
														<dd>
															<a
																href={`tel:${detail.client.phone}`}
																className="sr-assignment-phone-link"
															>
																{detail.client.phone}
															</a>
														</dd>
													</div>
													<div className="sr-details-item sr-details-item-full">
														<dt>Adres klienta</dt>
														<dd>
															{formatClientAddress(
																detail.client,
																locationByDistrictId.get(
																	detail.client.districtId
																)
															)}
														</dd>
													</div>
													{detail.cancelReason && (
														<div className="sr-details-item sr-details-item-full">
															<dt>Powód anulowania</dt>
															<dd>{detail.cancelReason}</dd>
														</div>
													)}
												</dl>
											)}
										</section>
									) : (
										<dl className="client-request-meta">
											<div className="client-request-meta-item">
												<dt>Wykonawca:</dt>
												<dd>
													{formatClientName(detail.contractor)} (
													{detail.contractor.phone})
												</dd>
											</div>
											{detail.client && (
												<div className="client-request-meta-item">
													<dt>Klient:</dt>
													<dd>
														{formatClientName(detail.client)} (
														{detail.client.phone})
													</dd>
												</div>
											)}
											<div className="client-request-meta-item">
												<dt>Termin wizyty:</dt>
												<dd>{formatDateTime(detail.scheduledStart)}</dd>
											</div>
											<div className="client-request-meta-item">
												<dt>Cena:</dt>
												<dd>{formatPln(detail.priceMinor)}</dd>
											</div>
										</dl>
									)}

									<div className="role-card-actions">
										<button
											type="button"
											className="cc-btn cc-btn-secondary"
											onClick={() =>
												void handleInspectAssignment(detail.id, true)
											}
										>
											{isExpanded ? 'Zamknij szczegóły' : 'Szczegóły'}
										</button>
										{isExpanded && onInspectServiceRequest && (
											<button
												type="button"
												className="cc-btn cc-btn-secondary"
												onClick={() =>
													onInspectServiceRequest(detail.serviceRequestId)
												}
											>
												Zobacz zlecenie #{detail.serviceRequestId}
											</button>
										)}
										{canConfirmWork &&
											(isExpanded ? (
												<>
													<button
														type="button"
														className="sr-assignment-btn-danger-secondary"
														onClick={() =>
															openActionModal(detail, 'work-no')
														}
													>
														P1: Praca niewykonana
													</button>
													<button
														type="button"
														className="sr-assignment-btn-confirm"
														onClick={() =>
															openActionModal(detail, 'work-yes')
														}
													>
														P1: Potwierdź wykonanie
													</button>
												</>
											) : (
												<button
													type="button"
													className="cc-btn cc-btn-primary"
													onClick={() =>
														openActionModal(detail, 'work-yes')
													}
												>
													P1: Praca wykonana
												</button>
											))}
										{canConfirmQuality &&
											(isExpanded ? (
												<>
													<button
														type="button"
														className="sr-assignment-btn-danger-secondary"
														onClick={() =>
															openActionModal(
																detail,
																'quality-dispute'
															)
														}
													>
														P2: Otwórz reklamację
													</button>
													<button
														type="button"
														className="sr-assignment-btn-confirm"
														onClick={() =>
															openActionModal(detail, 'quality-ok')
														}
													>
														P2: Jakość OK (zakończ)
													</button>
												</>
											) : (
												<button
													type="button"
													className="cc-btn cc-btn-primary"
													onClick={() =>
														openActionModal(detail, 'quality-ok')
													}
												>
													P2: Jakość OK
												</button>
											))}
										{canCancel && (
											<button
												type="button"
												className={
													isExpanded
														? 'sr-assignment-cancel-btn'
														: 'cc-btn cc-btn-danger'
												}
												onClick={() => openActionModal(detail, 'cancel')}
											>
												{isExpanded ? 'Anuluj realizację' : 'Anuluj'}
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

			<AssignmentActionModal
				action={pendingAction?.action ?? null}
				textInput={textInput}
				onTextInputChange={setTextInput}
				error={actionError}
				isSubmitting={isSubmitting}
				onConfirm={() => void handleConfirmAction()}
				onCancel={() => {
					if (!isSubmitting) {
						setPendingAction(null);
						setActionError(null);
					}
				}}
			/>
		</div>
	);
}

export default AdminAssignmentsView;
