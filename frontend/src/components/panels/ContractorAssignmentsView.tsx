import { useCallback, useMemo, useState } from 'react';
import type { Assignment, AssignmentStatus } from '../../api/generated/assignments-model';
import type { Complaint } from '../../api/generated/complaints-model';
import type { ServiceCategory } from '../../api/generated/dictionaries-model';
import type { Offer } from '../../api/generated/offers-model';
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
import { fetchMyOffer } from '../../services/offersService';
import {
	ACTIVE_ASSIGNMENT_STATUSES,
	ASSIGNMENT_STATUS_LABELS,
	ASSIGNMENT_STATUS_TONES,
	DECISION_CHANNEL_LABELS,
	HISTORICAL_ASSIGNMENT_STATUSES,
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
	formatClientAddress,
	formatClientName,
	formatDateTime,
	formatDurationMinutes,
	formatPln,
	isActiveAssignmentStatus,
} from '../../utils/serviceRequests';
import { validateTextLength } from '../../utils/validators';
import AssignmentComplaintCard from '../cards/AssignmentComplaintCard';
import ConfirmModal from '../common/ConfirmModal';
import PaginationBar from '../common/PaginationBar';

interface ContractorAssignmentsViewProps {
	mode?: 'active' | 'history';
	categories?: ServiceCategory[];
	categoryNameById: Map<number, string>;
	locationByDistrictId: Map<number, string>;
	onOpenHistory?: () => void;
	onOpenActiveAssignments?: () => void;
}

const PAGE_SIZE = 50;

function formatVisitCode(code: string): string {
	return code.split('').join(' ');
}

function ContractorAssignmentsView({
	mode = 'active',
	categories = [],
	categoryNameById,
	locationByDistrictId,
	onOpenHistory,
	onOpenActiveAssignments,
}: ContractorAssignmentsViewProps) {
	const isHistory = mode === 'history';
	const allowedStatuses = isHistory ? HISTORICAL_ASSIGNMENT_STATUSES : ACTIVE_ASSIGNMENT_STATUSES;

	const [statusFilter, setStatusFilter] = useState<'ALL' | AssignmentStatus>('ALL');
	const [categoryFilter, setCategoryFilter] = useState('');
	const [dateFrom, setDateFrom] = useState('');
	const [dateTo, setDateTo] = useState('');
	const [page, setPage] = useState(0);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);

	const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
	const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
	const [isLoadingOffer, setIsLoadingOffer] = useState(false);
	const [offerError, setOfferError] = useState<string | null>(null);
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

	const assignmentsInView = useMemo(
		() =>
			assignments.filter((item) =>
				isHistory
					? !isActiveAssignmentStatus(item.status)
					: isActiveAssignmentStatus(item.status)
			),
		[assignments, isHistory]
	);

	const loadOfferForAssignment = async (offerId: number) => {
		setIsLoadingOffer(true);
		setOfferError(null);
		try {
			const loaded = await fetchMyOffer(offerId);
			setSelectedOffer(loaded);
		} catch (err) {
			setOfferError(getErrorMessage(err));
		} finally {
			setIsLoadingOffer(false);
		}
	};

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
		setSelectedOffer(null);
		setOfferError(null);
		setComplaint(null);
		setComplaintError(null);
		try {
			const fresh = await fetchMyContractorAssignment(assignment.id);
			setSelectedAssignment(fresh);
			void loadOfferForAssignment(fresh.offerId);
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

	const effectiveStatusFilter =
		statusFilter !== 'ALL' && allowedStatuses.includes(statusFilter) ? statusFilter : 'ALL';
	const hasActiveFilters = Boolean(
		effectiveStatusFilter !== 'ALL' || categoryFilter || dateFrom || dateTo
	);

	const handleClearFilters = () => {
		setStatusFilter('ALL');
		setCategoryFilter('');
		setDateFrom('');
		setDateTo('');
	};

	const filteredAssignments = useMemo(
		() =>
			assignmentsInView.filter((item) => {
				if (effectiveStatusFilter !== 'ALL' && item.status !== effectiveStatusFilter) {
					return false;
				}
				if (categoryFilter && String(item.categoryId) !== categoryFilter) {
					return false;
				}
				const scheduledDay = item.scheduledStart.slice(0, 10);
				if (dateFrom && scheduledDay < dateFrom) {
					return false;
				}
				if (dateTo && scheduledDay > dateTo) {
					return false;
				}
				return true;
			}),
		[assignmentsInView, categoryFilter, dateFrom, dateTo, effectiveStatusFilter]
	);

	return (
		<div className="role-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">
						{isHistory ? 'Historia realizacji' : 'Moje realizacje'}
					</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						{isHistory
							? 'Przeglądaj zakończone i anulowane realizacje, oceny klientów (P1/P2) oraz powody anulowania.'
							: 'Zarządzaj przyjętymi zleceniami, sprawdzaj kod wizyty, dane kontaktowe klienta i postęp potwierdzeń P1/P2.'}
					</p>
				</div>
				<div className="client-panel-header-actions">
					{isHistory && onOpenActiveAssignments && (
						<button
							type="button"
							className="client-action-btn"
							onClick={onOpenActiveAssignments}
						>
							Moje realizacje
						</button>
					)}
					{!isHistory && onOpenHistory && (
						<button
							type="button"
							className="client-action-btn"
							onClick={onOpenHistory}
						>
							Historia realizacji
						</button>
					)}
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

			{!isLoading && !error && (
				<div
					className="client-filters"
					role="region"
					aria-label={isHistory ? 'Filtry historii realizacji' : 'Filtry realizacji'}
				>
					<div className="client-filter-field">
						<label
							className="client-filter-label"
							htmlFor={isHistory ? 'contractor-history-status' : 'contractor-assign-status'}
						>
							Status realizacji:
						</label>
						<select
							id={isHistory ? 'contractor-history-status' : 'contractor-assign-status'}
							className="client-filter-select"
							value={effectiveStatusFilter}
							onChange={(e) =>
								setStatusFilter(e.target.value as 'ALL' | AssignmentStatus)
							}
						>
							<option value="ALL">Wszystkie statusy</option>
							{allowedStatuses.map((status) => (
								<option key={status} value={status}>
									{ASSIGNMENT_STATUS_LABELS[status]}
								</option>
							))}
						</select>
					</div>

					{categories.length > 0 && (
						<div className="client-filter-field">
							<label
								className="client-filter-label"
								htmlFor={
									isHistory
										? 'contractor-history-category'
										: 'contractor-assign-category'
								}
							>
								Kategoria usługi:
							</label>
							<select
								id={
									isHistory
										? 'contractor-history-category'
										: 'contractor-assign-category'
								}
								className="client-filter-select"
								value={categoryFilter}
								onChange={(e) => setCategoryFilter(e.target.value)}
							>
								<option value="">Wszystkie kategorie</option>
								{categories.map((cat) => (
									<option key={cat.id} value={String(cat.id)}>
										{cat.name}
									</option>
								))}
							</select>
						</div>
					)}

					<div className="client-filter-field">
						<label
							className="client-filter-label"
							htmlFor={isHistory ? 'contractor-history-from' : 'contractor-assign-from'}
						>
							Termin od:
						</label>
						<input
							id={isHistory ? 'contractor-history-from' : 'contractor-assign-from'}
							type="date"
							className="role-filter-input"
							value={dateFrom}
							onChange={(e) => setDateFrom(e.target.value)}
						/>
					</div>

					<div className="client-filter-field">
						<label
							className="client-filter-label"
							htmlFor={isHistory ? 'contractor-history-to' : 'contractor-assign-to'}
						>
							Termin do:
						</label>
						<input
							id={isHistory ? 'contractor-history-to' : 'contractor-assign-to'}
							type="date"
							className="role-filter-input"
							value={dateTo}
							onChange={(e) => setDateTo(e.target.value)}
						/>
					</div>

					{hasActiveFilters && (
						<div className="role-filter-actions">
							<button
								type="button"
								className="cc-btn cc-btn-secondary"
								onClick={handleClearFilters}
							>
								Wyczyść filtry
							</button>
						</div>
					)}
				</div>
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

			{!isLoading && !error && assignmentsInView.length === 0 && (
				<div className="client-panel-empty">
					<p>
						{isHistory
							? 'Nie masz jeszcze żadnych zakończonych ani anulowanych realizacji.'
							: 'Nie masz obecnie żadnych aktywnych realizacji.'}
					</p>
					{isHistory && onOpenActiveAssignments && (
						<button
							type="button"
							className="client-action-btn"
							onClick={onOpenActiveAssignments}
						>
							Przejdź do aktualnych realizacji
						</button>
					)}
					{!isHistory && assignments.length > 0 && onOpenHistory && (
						<button
							type="button"
							className="client-action-btn"
							onClick={onOpenHistory}
						>
							Przejdź do historii realizacji
						</button>
					)}
				</div>
			)}

			{!isLoading &&
				!error &&
				assignmentsInView.length > 0 &&
				filteredAssignments.length === 0 && (
					<div className="client-panel-empty">
						<p>Brak realizacji spełniających wybrane kryteria.</p>
						<button
							type="button"
							className="client-action-btn"
							onClick={handleClearFilters}
						>
							Pokaż wszystkie
						</button>
					</div>
				)}

			{!isLoading && !error && filteredAssignments.length > 0 && (
				<>
					<ul className="client-request-list">
						{filteredAssignments.map((assignment) => {
							const isExpanded = selectedAssignment?.id === assignment.id;
							const displayedAssignment = isExpanded
								? selectedAssignment
								: assignment;
							const canStart = displayedAssignment.status === 'ASSIGNED';
							const canFinish =
								(displayedAssignment.status === 'ASSIGNED' ||
									displayedAssignment.status === 'IN_PROGRESS') &&
								displayedAssignment.finishedAt == null;
							const canCancel =
								displayedAssignment.status === 'ASSIGNED' ||
								displayedAssignment.status === 'IN_PROGRESS';
							const categoryName =
								categoryNameById.get(displayedAssignment.categoryId) ??
								`Kategoria #${displayedAssignment.categoryId}`;

							return (
								<li
									key={displayedAssignment.id}
									className={
										isExpanded
											? 'client-request-card role-detail-panel'
											: 'client-request-card'
									}
									aria-label={
										isExpanded
											? `Szczegóły realizacji #${displayedAssignment.id}`
											: undefined
									}
								>
									<div className="client-request-card-top">
										<div className="client-request-title-group">
											<span className="client-request-id">
												Realizacja #{displayedAssignment.id} • Zlecenie #
												{displayedAssignment.serviceRequestId}
											</span>
											<h3 className="client-request-category">{categoryName}</h3>
										</div>
										<div className="role-card-badge-group">
											<span
												className={`sr-assignment-badge sr-assignment-badge-${ASSIGNMENT_STATUS_TONES[displayedAssignment.status]}`}
											>
												{ASSIGNMENT_STATUS_LABELS[displayedAssignment.status]}
											</span>
											{isExpanded && (
												<button
													type="button"
													className="cc-btn cc-btn-secondary"
													onClick={() => setSelectedAssignment(null)}
												>
													Zamknij szczegóły
												</button>
											)}
										</div>
									</div>

									{isExpanded ? (
										<>
											{displayedAssignment.visitCode &&
												(displayedAssignment.status === 'ASSIGNED' ||
													displayedAssignment.status ===
														'IN_PROGRESS') && (
													<div
														className="sr-visit-code-box"
														aria-label="Kod wizyty"
													>
														<p className="sr-visit-code-label">
															Twój kod wizyty
														</p>
														<p className="sr-visit-code-value">
															{formatVisitCode(
																displayedAssignment.visitCode
															)}
														</p>
														<p className="sr-visit-code-help">
															Podaj ten kod klientowi przy drzwiach,
															aby potwierdzić swoją tożsamość przed
															rozpoczęciem pracy.
														</p>
													</div>
												)}

											<p className="sr-details-description">
												{displayedAssignment.description}
											</p>

											<dl className="sr-assignment-grid">
												<div className="sr-assignment-item">
													<dt>Zaplanowany termin</dt>
													<dd>
														{formatDateTime(
															displayedAssignment.scheduledStart
														)}
													</dd>
												</div>
												<div className="sr-assignment-item">
													<dt>Uzgodniona cena</dt>
													<dd className="sr-assignment-price">
														{formatPln(displayedAssignment.priceMinor)}
													</dd>
												</div>
												{displayedAssignment.client && (
													<>
														<div className="sr-assignment-item">
															<dt>Klient</dt>
															<dd>
																{formatClientName(
																	displayedAssignment.client
																)}
															</dd>
														</div>
														<div className="sr-assignment-item">
															<dt>Telefon do klienta</dt>
															<dd>
																<a
																	href={`tel:${displayedAssignment.client.phone}`}
																	className="sr-assignment-phone-link"
																>
																	{displayedAssignment.client.phone}
																</a>
															</dd>
														</div>
														<div className="sr-assignment-item sr-assignment-item-full">
															<dt>Adres wizyty</dt>
															<dd>
																{formatClientAddress(
																	displayedAssignment.client,
																	locationByDistrictId.get(
																		displayedAssignment.client
																			.districtId
																	)
																)}
															</dd>
														</div>
													</>
												)}
												{displayedAssignment.startedAt && (
													<div className="sr-assignment-item">
														<dt>Rozpoczęto wizytę</dt>
														<dd>
															{formatDateTime(
																displayedAssignment.startedAt
															)}
														</dd>
													</div>
												)}
												{displayedAssignment.finishedAt && (
													<div className="sr-assignment-item">
														<dt>Zgłoszono zakończenie</dt>
														<dd>
															{formatDateTime(
																displayedAssignment.finishedAt
															)}
														</dd>
													</div>
												)}
												{displayedAssignment.workDone != null &&
													displayedAssignment.workDoneAt && (
														<div className="sr-assignment-item">
															<dt>Potwierdzenie wykonania (P1)</dt>
															<dd>
																{displayedAssignment.workDone
																	? 'Tak, praca wykonana'
																	: 'Nie, zgłoszono do weryfikacji'}{' '}
																(
																{formatDateTime(
																	displayedAssignment.workDoneAt
																)}
																)
															</dd>
														</div>
													)}
												{displayedAssignment.qualityOk != null &&
													displayedAssignment.qualityAt && (
														<div className="sr-assignment-item">
															<dt>Ocena jakości (P2)</dt>
															<dd>
																{displayedAssignment.qualityOk
																	? 'Bez uwag'
																	: 'Zgłoszono reklamację'}{' '}
																(
																{formatDateTime(
																	displayedAssignment.qualityAt
																)}
																)
															</dd>
														</div>
													)}
												{displayedAssignment.cancelledAt && (
													<div className="sr-assignment-item">
														<dt>Anulowano</dt>
														<dd>
															{formatDateTime(
																displayedAssignment.cancelledAt
															)}
														</dd>
													</div>
												)}
												{displayedAssignment.cancelReason && (
													<div className="sr-assignment-item sr-assignment-item-full">
														<dt>Powód anulowania</dt>
														<dd>{displayedAssignment.cancelReason}</dd>
													</div>
												)}
											</dl>

											<div
												className="role-highlight-box"
												aria-label="Powiązana oferta"
											>
												<div className="role-detail-header">
													<h4 className="sr-offers-heading">
														Zaakceptowana oferta #
														{displayedAssignment.offerId}
													</h4>
													{selectedOffer && (
														<div className="role-card-badge-group">
															<span
																className={`sr-offer-badge sr-offer-badge-${OFFER_STATUS_TONES[selectedOffer.status]}`}
															>
																{
																	OFFER_STATUS_LABELS[
																		selectedOffer.status
																	]
																}
															</span>
															{displayedAssignment.status ===
																'COMPLETED' && (
																<span className="sr-assignment-badge sr-assignment-badge-success">
																	Realizacja zakończona
																</span>
															)}
															{displayedAssignment.status ===
																'CANCELLED' && (
																<span className="sr-assignment-badge sr-assignment-badge-neutral">
																	Realizacja anulowana
																</span>
															)}
														</div>
													)}
												</div>

												{isLoadingOffer && (
													<p className="sr-assignment-info-note">
														Ładowanie szczegółów oferty...
													</p>
												)}

												{!isLoadingOffer && offerError && (
													<div className="role-quick-pills" role="alert">
														<span>{offerError}</span>
														<button
															type="button"
															className="client-action-btn"
															onClick={() =>
																void loadOfferForAssignment(
																	displayedAssignment.offerId
																)
															}
														>
															Spróbuj ponownie
														</button>
													</div>
												)}

												{!isLoadingOffer && !offerError && selectedOffer && (
													<>
														<dl className="sr-offer-meta">
															<div className="sr-offer-meta-item">
																<dt>Cena z oferty:</dt>
																<dd>
																	{formatPln(
																		selectedOffer.priceMinor
																	)}
																</dd>
															</div>
															<div className="sr-offer-meta-item">
																<dt>Zaproponowany termin:</dt>
																<dd>
																	{formatDateTime(
																		selectedOffer.proposedStart
																	)}
																</dd>
															</div>
															{selectedOffer.estimatedDurationMinutes !=
																null && (
																<div className="sr-offer-meta-item">
																	<dt>Przewidywany czas:</dt>
																	<dd>
																		{formatDurationMinutes(
																			selectedOffer.estimatedDurationMinutes
																		)}
																	</dd>
																</div>
															)}
															<div className="sr-offer-meta-item">
																<dt>Złożono:</dt>
																<dd>
																	{formatDateTime(
																		selectedOffer.submittedAt
																	)}
																</dd>
															</div>
															{selectedOffer.decidedAt && (
																<div className="sr-offer-meta-item">
																	<dt>Zaakceptowano:</dt>
																	<dd>
																		{formatDateTime(
																			selectedOffer.decidedAt
																		)}
																		{selectedOffer.decidedVia
																			? ` (${DECISION_CHANNEL_LABELS[selectedOffer.decidedVia]})`
																			: ''}
																	</dd>
																</div>
															)}
														</dl>
														{selectedOffer.message && (
															<div className="sr-offer-message">
																<p className="sr-offer-message-label">
																	Twoja wiadomość z oferty:
																</p>
																<p className="sr-offer-message-text">
																	{selectedOffer.message}
																</p>
															</div>
														)}
													</>
												)}
											</div>

											{(displayedAssignment.status === 'DISPUTED' ||
												complaint ||
												complaintError) && (
												<AssignmentComplaintCard
													complaint={complaint}
													isLoading={isLoadingComplaint}
													error={complaintError}
													onRetry={() =>
														void loadComplaintForAssignment(
															displayedAssignment.id
														)
													}
												/>
											)}
										</>
									) : (
										<>
											<p className="client-request-description">
												{displayedAssignment.description}
											</p>

											<dl className="client-request-meta">
												<div className="client-request-meta-item">
													<dt>Termin wizyty:</dt>
													<dd>
														{formatDateTime(
															displayedAssignment.scheduledStart
														)}
													</dd>
												</div>
												<div className="client-request-meta-item">
													<dt>Cena:</dt>
													<dd>
														{formatPln(displayedAssignment.priceMinor)}
													</dd>
												</div>
												{displayedAssignment.client && (
													<>
														<div className="client-request-meta-item">
															<dt>Klient:</dt>
															<dd>
																{formatClientName(
																	displayedAssignment.client
																)}{' '}
																({displayedAssignment.client.phone})
															</dd>
														</div>
														<div className="client-request-meta-item">
															<dt>Adres:</dt>
															<dd>
																{formatClientAddress(
																	displayedAssignment.client,
																	locationByDistrictId.get(
																		displayedAssignment.client
																			.districtId
																	)
																)}
															</dd>
														</div>
													</>
												)}
												{displayedAssignment.visitCode &&
													(displayedAssignment.status === 'ASSIGNED' ||
														displayedAssignment.status ===
															'IN_PROGRESS') && (
														<div className="client-request-meta-item">
															<dt>Kod wizyty:</dt>
															<dd>
																<strong>
																	{displayedAssignment.visitCode}
																</strong>
															</dd>
														</div>
													)}
												{displayedAssignment.qualityOk != null &&
													displayedAssignment.qualityAt && (
														<div className="client-request-meta-item">
															<dt>Ocena jakości (P2):</dt>
															<dd>
																{displayedAssignment.qualityOk
																	? 'Bez uwag'
																	: 'Zgłoszono reklamację'}
															</dd>
														</div>
													)}
												{displayedAssignment.cancelledAt && (
													<div className="client-request-meta-item">
														<dt>Anulowano:</dt>
														<dd>
															{formatDateTime(
																displayedAssignment.cancelledAt
															)}
														</dd>
													</div>
												)}
												{displayedAssignment.cancelReason && (
													<div className="client-request-meta-item">
														<dt>Powód anulowania:</dt>
														<dd>{displayedAssignment.cancelReason}</dd>
													</div>
												)}
											</dl>
										</>
									)}

									<div className="role-card-actions">
										{!isExpanded && (
											<button
												type="button"
												className="cc-btn cc-btn-secondary"
												onClick={() =>
													void handleSelectAssignment(assignment)
												}
											>
												Szczegóły
											</button>
										)}
										{canStart && (
											<button
												type="button"
												className="cc-btn cc-btn-primary"
												disabled={isSubmittingAction}
												onClick={() =>
													void handleStartVisit(displayedAssignment)
												}
											>
												Rozpocznij wizytę
											</button>
										)}
										{canFinish && (
											<button
												type="button"
												className="cc-btn cc-btn-primary"
												disabled={isSubmittingAction}
												onClick={() =>
													void handleFinishVisit(displayedAssignment)
												}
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
													setPendingCancelAssignment(displayedAssignment);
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
