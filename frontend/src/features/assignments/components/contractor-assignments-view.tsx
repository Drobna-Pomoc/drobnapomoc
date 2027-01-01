import { useMemo, useState } from 'react';
import { z } from 'zod';
import type { Assignment, AssignmentStatus } from '@/api/generated/assignments-model';
import type { Complaint } from '@/api/generated/complaints-model';
import type { ServiceCategory } from '@/api/generated/dictionaries-model';
import type { Offer } from '@/api/generated/offers-model';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { getErrorMessage } from '@/lib/api-client';
import { useDictionaries } from '@/lib/dictionaries';
import {
	fetchContractorAssignmentComplaint,
	fetchContractorAssignmentOffer,
	fetchMyContractorAssignment,
	useCancelContractorAssignment,
	useContractorAssignments,
	useFinishContractorAssignment,
	useStartContractorAssignment,
} from '../api/assignments-api';
import {
	ACTIVE_ASSIGNMENT_STATUSES,
	HISTORICAL_ASSIGNMENT_STATUSES,
	isActiveAssignmentStatus,
} from '../utils/constants';
import { ContractorAssignmentCard } from './contractor-assignment-card';
import { ContractorAssignmentFilters } from './contractor-assignment-filters';
import { ContractorCancelAssignmentModal } from './contractor-cancel-assignment-modal';

const PAGE_SIZE = 50;

const cancelReasonSchema = z
	.string()
	.trim()
	.min(1, 'Podaj powód rezygnacji z realizacji.')
	.max(1000, 'Powód rezygnacji może mieć maksymalnie 1000 znaków.');

export interface ContractorAssignmentsViewProps {
	mode?: 'active' | 'history';
	categories?: ServiceCategory[];
	categoryNameById?: Map<number, string>;
	locationByDistrictId?: Map<number, string>;
	onOpenHistory?: () => void;
	onOpenActiveAssignments?: () => void;
}

export function ContractorAssignmentsView({
	mode = 'active',
	categories: categoriesProp,
	categoryNameById: categoryNameByIdProp,
	locationByDistrictId: locationByDistrictIdProp,
	onOpenHistory,
	onOpenActiveAssignments,
}: ContractorAssignmentsViewProps) {
	const isHistory = mode === 'history';
	const allowedStatuses = isHistory ? HISTORICAL_ASSIGNMENT_STATUSES : ACTIVE_ASSIGNMENT_STATUSES;

	const dictionaries = useDictionaries();
	const categories = categoriesProp ?? dictionaries.categories;
	const categoryNameById = categoryNameByIdProp ?? dictionaries.categoryNameById;
	const locationByDistrictId = locationByDistrictIdProp ?? dictionaries.locationByDistrictId;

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

	const assignmentsQuery = useContractorAssignments({ page, size: PAGE_SIZE });
	const startMutation = useStartContractorAssignment();
	const finishMutation = useFinishContractorAssignment();
	const cancelMutation = useCancelContractorAssignment();

	const isSubmittingAction =
		startMutation.isPending || finishMutation.isPending || cancelMutation.isPending;

	const assignments = useMemo(
		() => assignmentsQuery.data?.data ?? [],
		[assignmentsQuery.data]
	);
	const pageInfo = assignmentsQuery.data?.page ?? null;
	const isLoading = assignmentsQuery.isPending;
	const error = assignmentsQuery.error ? getErrorMessage(assignmentsQuery.error) : null;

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
			const loaded = await fetchContractorAssignmentOffer(offerId);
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

	const handleStartVisit = async (assignment: Assignment) => {
		setFeedback(null);
		try {
			const updated = await startMutation.mutateAsync(assignment.id);
			if (selectedAssignment?.id === updated.id) {
				setSelectedAssignment(updated);
			}
			setFeedback({
				tone: 'success',
				message: `Wizyta dla realizacji #${updated.id} została rozpoczęta.`,
			});
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		}
	};

	const handleFinishVisit = async (assignment: Assignment) => {
		setFeedback(null);
		try {
			const updated = await finishMutation.mutateAsync(assignment.id);
			if (selectedAssignment?.id === updated.id) {
				setSelectedAssignment(updated);
			}
			setFeedback({
				tone: 'success',
				message: `Zakończenie pracy dla realizacji #${updated.id} zostało zgłoszone. Klient otrzymał SMS z linkiem do potwierdzenia (P1).`,
			});
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		}
	};

	const handleConfirmCancel = async () => {
		if (!pendingCancelAssignment) {
			return;
		}
		const parsed = cancelReasonSchema.safeParse(cancelReason);
		if (!parsed.success) {
			setCancelError(parsed.error.issues[0]?.message ?? 'Podaj powód rezygnacji z realizacji.');
			return;
		}

		setCancelError(null);
		try {
			const updated = await cancelMutation.mutateAsync({
				assignmentId: pendingCancelAssignment.id,
				input: { reason: parsed.data },
			});
			if (selectedAssignment?.id === updated.id) {
				setSelectedAssignment(updated);
			}
			setPendingCancelAssignment(null);
			setCancelReason('');
			setFeedback({
				tone: 'success',
				message: `Realizacja #${updated.id} została anulowana. Zlecenie wróciło do puli otwartych zgłoszeń.`,
			});
		} catch (err) {
			setCancelError(getErrorMessage(err));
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
							onClick={() => void assignmentsQuery.refetch()}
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
				<ContractorAssignmentFilters
					isHistory={isHistory}
					allowedStatuses={allowedStatuses}
					statusFilter={effectiveStatusFilter}
					onStatusFilterChange={setStatusFilter}
					categories={categories}
					categoryFilter={categoryFilter}
					onCategoryFilterChange={setCategoryFilter}
					dateFrom={dateFrom}
					onDateFromChange={setDateFrom}
					dateTo={dateTo}
					onDateToChange={setDateTo}
					hasActiveFilters={hasActiveFilters}
					onClearFilters={handleClearFilters}
				/>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie Twoich realizacji...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button
						type="button"
						className="client-action-btn"
						onClick={() => void assignmentsQuery.refetch()}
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
							const categoryName =
								categoryNameById.get(displayedAssignment.categoryId) ??
								`Kategoria #${displayedAssignment.categoryId}`;

							return (
								<ContractorAssignmentCard
									key={displayedAssignment.id}
									assignment={displayedAssignment}
									categoryName={categoryName}
									locationByDistrictId={locationByDistrictId}
									isExpanded={isExpanded}
									isSubmittingAction={isSubmittingAction}
									selectedOffer={selectedOffer}
									isLoadingOffer={isLoadingOffer}
									offerError={offerError}
									complaint={complaint}
									isLoadingComplaint={isLoadingComplaint}
									complaintError={complaintError}
									onSelect={(item) => void handleSelectAssignment(item)}
									onClose={() => setSelectedAssignment(null)}
									onRetryOffer={(offerId) => void loadOfferForAssignment(offerId)}
									onRetryComplaint={(id) => void loadComplaintForAssignment(id)}
									onStartVisit={(item) => void handleStartVisit(item)}
									onFinishVisit={(item) => void handleFinishVisit(item)}
									onRequestCancel={(item) => {
										setCancelReason('');
										setCancelError(null);
										setPendingCancelAssignment(item);
									}}
								/>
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

			<ContractorCancelAssignmentModal
				assignment={pendingCancelAssignment}
				reason={cancelReason}
				onReasonChange={setCancelReason}
				error={cancelError}
				isSubmitting={isSubmittingAction}
				onConfirm={() => void handleConfirmCancel()}
				onCancel={() => {
					if (!isSubmittingAction) {
						setPendingCancelAssignment(null);
						setCancelError(null);
					}
				}}
			/>
		</div>
	);
}
