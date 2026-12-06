import { useCallback, useEffect, useState } from 'react';
import type {
	Complaint,
	ComplaintDecision,
	ComplaintStatus,
} from '../../api/generated/complaints-model';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	closeAdminComplaint,
	fetchAdminComplaint,
	fetchAdminComplaints,
	startAdminComplaintReview,
} from '../../services/complaintsService';
import {
	COMPLAINT_DECISION_LABELS,
	COMPLAINT_STATUSES,
	COMPLAINT_STATUS_LABELS,
	COMPLAINT_STATUS_TONES,
	formatDateTime,
} from '../../utils/serviceRequests';
import { validateTextLength } from '../../utils/validators';
import ConfirmModal from '../common/ConfirmModal';
import PaginationBar from '../common/PaginationBar';

interface AdminComplaintsViewProps {
	initialStatusFilter?: 'ALL' | ComplaintStatus;
	initialComplaintId?: number | null;
	onClearInitialComplaintId?: () => void;
	onInspectServiceRequest?: (serviceRequestId: number) => void;
	heading?: string;
	lead?: string;
}

const PAGE_SIZE = 10;

function AdminComplaintsView({
	initialStatusFilter = 'ALL',
	initialComplaintId,
	onClearInitialComplaintId,
	onInspectServiceRequest,
	heading = 'Reklamacje (Admin)',
	lead = 'Rozpatruj reklamacje otwarte po negatywnej ocenie jakości (P2) i zapisuj ostateczne decyzje.',
}: AdminComplaintsViewProps) {
	const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>(initialStatusFilter);
	const [complaintIdQuery, setComplaintIdQuery] = useState('');
	const [page, setPage] = useState(0);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);

	const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
	const [complaintToClose, setComplaintToClose] = useState<Complaint | null>(null);
	const [decision, setDecision] = useState<ComplaintDecision>('UPHELD');
	const [decisionNote, setDecisionNote] = useState('');
	const [modalError, setModalError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const fetchComplaintsPage = useCallback(
		() =>
			fetchAdminComplaints({
				...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
				page,
				size: PAGE_SIZE,
			}),
		[page, statusFilter]
	);

	const {
		data: complaintList,
		setData: setComplaintList,
		isLoading,
		error,
		forceReload: reloadComplaints,
	} = useAsyncData(fetchComplaintsPage);

	const complaints = complaintList?.data ?? [];
	const pageInfo = complaintList?.page ?? null;
	const isSelectedInList =
		selectedComplaint != null && complaints.some((c) => c.id === selectedComplaint.id);

	const handleInspectComplaint = async (complaintId: number, toggle = false) => {
		if (toggle && selectedComplaint?.id === complaintId) {
			setSelectedComplaint(null);
			return;
		}
		setFeedback(null);
		try {
			const fresh = await fetchAdminComplaint(complaintId);
			setSelectedComplaint(fresh);
			setComplaintList((prev) =>
				prev
					? {
							...prev,
							data: prev.data.map((c) => (c.id === fresh.id ? fresh : c)),
						}
					: prev
			);
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		}
	};

	const handleLookupByComplaintId = async () => {
		const id = Number(complaintIdQuery.trim());
		if (!Number.isInteger(id) || id < 1) {
			setFeedback({ tone: 'error', message: 'Podaj poprawny identyfikator reklamacji.' });
			return;
		}
		await handleInspectComplaint(id);
	};

	useEffect(() => {
		if (initialComplaintId == null) {
			return;
		}
		let isIgnored = false;
		async function loadInitial() {
			try {
				const fresh = await fetchAdminComplaint(initialComplaintId!);
				if (!isIgnored) {
					setSelectedComplaint(fresh);
				}
			} catch (err) {
				if (!isIgnored) {
					setFeedback({ tone: 'error', message: getErrorMessage(err) });
				}
			} finally {
				if (!isIgnored) {
					onClearInitialComplaintId?.();
				}
			}
		}
		void loadInitial();
		return () => {
			isIgnored = true;
		};
	}, [initialComplaintId, onClearInitialComplaintId]);

	const handleStartReview = async (complaint: Complaint) => {
		setFeedback(null);
		setIsSubmitting(true);
		try {
			const updated = await startAdminComplaintReview(complaint.id);
			setComplaintList((prev) =>
				prev
					? {
							...prev,
							data: prev.data.map((c) => (c.id === updated.id ? updated : c)),
						}
					: prev
			);
			if (selectedComplaint?.id === updated.id) {
				setSelectedComplaint(updated);
			}
			setFeedback({
				tone: 'success',
				message: `Rozpoczęto rozpatrywanie reklamacji #${updated.id}.`,
			});
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setIsSubmitting(false);
		}
	};

	const openCloseModal = (complaint: Complaint) => {
		setDecision('UPHELD');
		setDecisionNote('');
		setModalError(null);
		setComplaintToClose(complaint);
	};

	const handleConfirmClose = async () => {
		if (!complaintToClose) {
			return;
		}
		const validationError = validateTextLength(decisionNote, {
			emptyMessage: 'Podaj uzasadnienie decyzji.',
			maxLength: 2000,
			maxMessage: 'Uzasadnienie może mieć maksymalnie 2000 znaków.',
		});
		if (validationError) {
			setModalError(validationError);
			return;
		}

		setModalError(null);
		setIsSubmitting(true);
		try {
			const updated = await closeAdminComplaint(complaintToClose.id, {
				decision,
				decisionNote: decisionNote.trim(),
			});
			setComplaintList((prev) =>
				prev
					? {
							...prev,
							data: prev.data.map((c) => (c.id === updated.id ? updated : c)),
						}
					: prev
			);
			if (selectedComplaint?.id === updated.id) {
				setSelectedComplaint(updated);
			}
			setComplaintToClose(null);
			setDecisionNote('');
			setFeedback({
				tone: 'success',
				message: `Reklamacja #${updated.id} została zamknięta (${COMPLAINT_DECISION_LABELS[updated.decision!]}).`,
			});
		} catch (err) {
			setModalError(getErrorMessage(err));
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
							onClick={reloadComplaints}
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

			<div className="client-filters" role="region" aria-label="Filtry reklamacji">
				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-complaints-status">
						Status reklamacji:
					</label>
					<select
						id="admin-complaints-status"
						className="client-filter-select"
						value={statusFilter}
						onChange={(e) => {
							setStatusFilter(e.target.value as 'ALL' | ComplaintStatus);
							setPage(0);
						}}
					>
						<option value="ALL">Wszystkie statusy</option>
						{COMPLAINT_STATUSES.map((status) => (
							<option key={status} value={status}>
								{COMPLAINT_STATUS_LABELS[status]}
							</option>
						))}
					</select>
				</div>

				<div className="role-inline-lookup">
					<div className="client-filter-field">
						<label className="client-filter-label" htmlFor="admin-complaints-id">
							Znajdź reklamację po ID:
						</label>
						<input
							id="admin-complaints-id"
							type="number"
							min={1}
							className="role-filter-input"
							placeholder="np. 128"
							value={complaintIdQuery}
							onChange={(e) => setComplaintIdQuery(e.target.value)}
						/>
					</div>
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => void handleLookupByComplaintId()}
					>
						Pokaż reklamację
					</button>
				</div>
			</div>

			{selectedComplaint && !isSelectedInList && (
				<section
					className="role-detail-panel"
					aria-label={`Szczegóły reklamacji #${selectedComplaint.id}`}
				>
					<div className="role-detail-header">
						<div>
							<span className="client-request-id">
								Reklamacja #{selectedComplaint.id} • Realizacja #
								{selectedComplaint.assignmentId}
							</span>
							<h3 className="client-request-category">
								Zlecenie #{selectedComplaint.serviceRequestId} • Wykonawca #
								{selectedComplaint.contractorId}
							</h3>
						</div>
						<div className="role-card-badge-group">
							<span
								className={`sr-assignment-badge sr-assignment-badge-${COMPLAINT_STATUS_TONES[selectedComplaint.status]}`}
							>
								{COMPLAINT_STATUS_LABELS[selectedComplaint.status]}
							</span>
							<button
								type="button"
								className="cc-btn cc-btn-secondary"
								onClick={() => setSelectedComplaint(null)}
							>
								Zamknij szczegóły
							</button>
						</div>
					</div>

					<p className="sr-complaint-description">{selectedComplaint.description}</p>

					<dl className="sr-assignment-grid">
						<div className="sr-assignment-item">
							<dt>Data otwarcia</dt>
							<dd>{formatDateTime(selectedComplaint.openedAt)}</dd>
						</div>
						{selectedComplaint.handledBy != null && (
							<div className="sr-assignment-item">
								<dt>Prowadzący (ID)</dt>
								<dd>#{selectedComplaint.handledBy}</dd>
							</div>
						)}
						{selectedComplaint.decision && (
							<div className="sr-assignment-item">
								<dt>Decyzja</dt>
								<dd className="sr-complaint-decision">
									{COMPLAINT_DECISION_LABELS[selectedComplaint.decision]}
								</dd>
							</div>
						)}
						{selectedComplaint.closedAt && (
							<div className="sr-assignment-item">
								<dt>Data zamknięcia</dt>
								<dd>{formatDateTime(selectedComplaint.closedAt)}</dd>
							</div>
						)}
						{selectedComplaint.decisionNote && (
							<div className="sr-assignment-item sr-assignment-item-full">
								<dt>Uzasadnienie decyzji</dt>
								<dd>{selectedComplaint.decisionNote}</dd>
							</div>
						)}
					</dl>

					{onInspectServiceRequest && (
						<div className="role-card-actions">
							<button
								type="button"
								className="cc-btn cc-btn-secondary"
								onClick={() =>
									onInspectServiceRequest(selectedComplaint.serviceRequestId)
								}
							>
								Zobacz zlecenie #{selectedComplaint.serviceRequestId}
							</button>
						</div>
					)}
				</section>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie reklamacji...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button
						type="button"
						className="client-action-btn"
						onClick={reloadComplaints}
					>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && complaints.length === 0 && (
				<div className="client-panel-empty">
					<p>Brak reklamacji spełniających wybrane kryteria.</p>
				</div>
			)}

			{!isLoading && !error && complaints.length > 0 && (
				<>
					<ul className="client-request-list">
						{complaints.map((complaint) => {
							const isExpanded = selectedComplaint?.id === complaint.id;
							const detail =
								isExpanded && selectedComplaint ? selectedComplaint : complaint;

							return (
								<li
									key={detail.id}
									className={`sr-complaint-card${isExpanded ? ' role-card-expanded' : ''}`}
								>
									<div className="sr-complaint-header">
										<div>
											<span className="client-request-id">
												Reklamacja #{detail.id} • Realizacja #
												{detail.assignmentId} • Zlecenie #
												{detail.serviceRequestId}
											</span>
											<h3 className="sr-complaint-heading">
												Wykonawca #{detail.contractorId}
											</h3>
										</div>
										<span
											className={`sr-assignment-badge sr-assignment-badge-${COMPLAINT_STATUS_TONES[detail.status]}`}
										>
											{COMPLAINT_STATUS_LABELS[detail.status]}
										</span>
									</div>

									<p className="sr-complaint-description">{detail.description}</p>

									<dl className="client-request-meta">
										<div className="client-request-meta-item">
											<dt>Otwarto:</dt>
											<dd>{formatDateTime(detail.openedAt)}</dd>
										</div>
										{detail.decision && (
											<div className="client-request-meta-item">
												<dt>Decyzja:</dt>
												<dd>{COMPLAINT_DECISION_LABELS[detail.decision]}</dd>
											</div>
										)}
										{detail.decisionNote && (
											<div className="client-request-meta-item cc-meta-full">
												<dt>Uzasadnienie:</dt>
												<dd>{detail.decisionNote}</dd>
											</div>
										)}
									</dl>

									{isExpanded && (
										<section
											className="role-card-expanded-body"
											aria-label={`Szczegóły reklamacji #${detail.id}`}
										>
											<dl className="sr-assignment-grid">
												<div className="sr-assignment-item">
													<dt>Prowadzący (ID)</dt>
													<dd>
														{detail.handledBy != null
															? `#${detail.handledBy}`
															: 'Nieprzypisany'}
													</dd>
												</div>
												{detail.closedAt && (
													<div className="sr-assignment-item">
														<dt>Data zamknięcia</dt>
														<dd>{formatDateTime(detail.closedAt)}</dd>
													</div>
												)}
											</dl>
										</section>
									)}

									<div className="role-card-actions">
										<button
											type="button"
											className="cc-btn cc-btn-secondary"
											onClick={() =>
												void handleInspectComplaint(detail.id, true)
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
										{detail.status === 'OPEN' && (
											<button
												type="button"
												className="cc-btn cc-btn-secondary"
												disabled={isSubmitting}
												onClick={() => void handleStartReview(detail)}
											>
												Rozpocznij rozpatrywanie
											</button>
										)}
										{detail.status !== 'CLOSED' && (
											<button
												type="button"
												className="cc-btn cc-btn-primary"
												onClick={() => openCloseModal(detail)}
											>
												Zamknij reklamację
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
						itemLabel="reklamacji"
					/>
				</>
			)}

			<ConfirmModal
				isOpen={complaintToClose != null}
				title={
					complaintToClose
						? `Zamknąć reklamację #${complaintToClose.id}?`
						: 'Zamknąć reklamację?'
				}
				description="Wybierz ostateczną decyzję oraz wpisz uzasadnienie dla klienta i wykonawcy."
				confirmLabel={isSubmitting ? 'Zamykanie...' : 'Zapisz decyzję i zamknij'}
				tone="primary"
				isSubmitting={isSubmitting}
				onConfirm={() => void handleConfirmClose()}
				onCancel={() => {
					if (!isSubmitting) {
						setComplaintToClose(null);
						setModalError(null);
					}
				}}
			>
				<div className="role-modal-form">
					<div className="sr-field">
						<label className="sr-label" htmlFor="admin-complaint-decision">
							Decyzja *
						</label>
						<select
							id="admin-complaint-decision"
							className="client-filter-select"
							value={decision}
							onChange={(e) => setDecision(e.target.value as ComplaintDecision)}
						>
							<option value="UPHELD">
								{COMPLAINT_DECISION_LABELS.UPHELD} (na korzyść klienta)
							</option>
							<option value="REJECTED">
								{COMPLAINT_DECISION_LABELS.REJECTED} (na korzyść wykonawcy)
							</option>
						</select>
					</div>

					<div className="sr-details-modal-field">
						<label
							className="sr-details-modal-label"
							htmlFor="admin-complaint-decision-note"
						>
							Uzasadnienie decyzji *
						</label>
						<textarea
							id="admin-complaint-decision-note"
							className="sr-details-modal-textarea"
							rows={3}
							maxLength={2000}
							placeholder="Np. Po rozmowie z obiema stronami reklamacja została uznana..."
							value={decisionNote}
							onChange={(e) => setDecisionNote(e.target.value)}
						/>
					</div>

					{modalError && (
						<p className="sr-details-modal-error" role="alert">
							{modalError}
						</p>
					)}
				</div>
			</ConfirmModal>
		</div>
	);
}

export default AdminComplaintsView;
