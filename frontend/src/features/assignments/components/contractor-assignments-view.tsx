import { useMemo, useState } from 'react';
import type { Assignment, AssignmentStatus } from '@/api/generated/assignments-model';
import type { ServiceCategory } from '@/api/generated/dictionaries-model';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { getErrorMessage } from '@/lib/api-client';
import { useDictionaries } from '@/lib/dictionaries';
import {
	fetchMyContractorAssignment,
	useCancelContractorAssignment,
	useContractorAssignments,
	useContractorComplaintDetail,
	useContractorOfferDetail,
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
	const [pendingCancelAssignment, setPendingCancelAssignment] = useState<Assignment | null>(null);

	const assignmentsQuery = useContractorAssignments({ page, size: PAGE_SIZE });
	const offerQuery = useContractorOfferDetail(selectedAssignment?.offerId ?? null);
	const complaintQuery = useContractorComplaintDetail(
		selectedAssignment?.id ?? null,
		selectedAssignment?.status === 'DISPUTED'
	);

	const selectedOffer = offerQuery.data ?? null;
	const isLoadingOffer = offerQuery.isFetching;
	const offerError = offerQuery.error ? getErrorMessage(offerQuery.error) : null;
	const complaint = complaintQuery.data ?? null;
	const isLoadingComplaint = complaintQuery.isFetching;
	const complaintError = complaintQuery.error ? getErrorMessage(complaintQuery.error) : null;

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

	const handleSelectAssignment = async (assignment: Assignment) => {
		setFeedback(null);
		try {
			const fresh = await fetchMyContractorAssignment(assignment.id);
			setSelectedAssignment(fresh);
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

	const handleConfirmCancel = async (reason: string) => {
		if (!pendingCancelAssignment) {
			return;
		}
		const updated = await cancelMutation.mutateAsync({
			assignmentId: pendingCancelAssignment.id,
			input: { reason },
		});
		if (selectedAssignment?.id === updated.id) {
			setSelectedAssignment(updated);
		}
		setPendingCancelAssignment(null);
		setFeedback({
			tone: 'success',
			message: `Realizacja #${updated.id} została anulowana. Zlecenie wróciło do puli otwartych zgłoszeń.`,
		});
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
									onRetryOffer={() => void offerQuery.refetch()}
									onRetryComplaint={() => void complaintQuery.refetch()}
									onStartVisit={(item) => void handleStartVisit(item)}
									onFinishVisit={(item) => void handleFinishVisit(item)}
									onRequestCancel={(item) => setPendingCancelAssignment(item)}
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
				isSubmitting={isSubmittingAction}
				onConfirm={handleConfirmCancel}
				onCancel={() => {
					if (!isSubmittingAction) {
						setPendingCancelAssignment(null);
					}
				}}
			/>
		</div>
	);
}
