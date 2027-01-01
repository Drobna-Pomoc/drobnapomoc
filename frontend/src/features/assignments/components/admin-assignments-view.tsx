import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type {
	Assignment,
	AssignmentList,
	AssignmentStatus,
} from '@/api/generated/assignments-model';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { getErrorMessage } from '@/lib/api-client';
import { useDictionaries } from '@/lib/dictionaries';
import {
	assignmentsKeys,
	cancelAdminAssignment,
	confirmAdminQuality,
	confirmAdminWork,
	fetchAdminAssignment,
	useAdminAssignments,
} from '../api/assignments-api';
import type { AssignmentActionType } from '../api/assignments-api';
import { ASSIGNMENT_STATUSES, ASSIGNMENT_STATUS_LABELS } from '../utils/constants';
import { AdminAssignmentCard } from './admin-assignment-card';
import { AdminAssignmentDetailPanel } from './admin-assignment-detail-panel';
import { AssignmentActionModal } from './assignment-action-modal';

const PAGE_SIZE = 10;

const cancelReasonSchema = z
	.string()
	.trim()
	.min(1, 'Podaj powód anulowania realizacji.')
	.max(1000, 'Powód anulowania może mieć maksymalnie 1000 znaków.');

const complaintDescriptionSchema = z
	.string()
	.trim()
	.min(1, 'Podaj opis reklamacji.')
	.max(2000, 'Opis reklamacji może mieć maksymalnie 2000 znaków.');

export interface AdminAssignmentsViewProps {
	categoryNameById?: Map<number, string>;
	locationByDistrictId?: Map<number, string>;
	initialStatusFilter?: 'ALL' | AssignmentStatus;
	initialAssignmentId?: number | null;
	onClearInitialAssignmentId?: () => void;
	onInspectServiceRequest?: (serviceRequestId: number) => void;
	heading?: string;
	lead?: string;
}

export function AdminAssignmentsView({
	categoryNameById: categoryNameByIdProp,
	locationByDistrictId: locationByDistrictIdProp,
	initialStatusFilter = 'ALL',
	initialAssignmentId,
	onClearInitialAssignmentId,
	onInspectServiceRequest,
	heading = 'Realizacje (Admin)',
	lead = 'Monitoruj wszystkie realizacje, rejestruj potwierdzenia P1/P2 w imieniu klienta oraz anuluj problematyczne zlecenia.',
}: AdminAssignmentsViewProps) {
	const queryClient = useQueryClient();
	const dictionaries = useDictionaries();
	const categoryNameById = categoryNameByIdProp ?? dictionaries.categoryNameById;
	const locationByDistrictId = locationByDistrictIdProp ?? dictionaries.locationByDistrictId;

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

	const queryParams = {
		...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
		page,
		size: PAGE_SIZE,
	};
	const assignmentsQuery = useAdminAssignments(queryParams);
	const assignments = assignmentsQuery.data?.data ?? [];
	const pageInfo = assignmentsQuery.data?.page ?? null;
	const isLoading = assignmentsQuery.isPending;
	const error = assignmentsQuery.error ? getErrorMessage(assignmentsQuery.error) : null;

	const isSelectedInList =
		selectedAssignment != null && assignments.some((a) => a.id === selectedAssignment.id);

	const updateAssignmentInCache = (updated: Assignment) => {
		queryClient.setQueriesData<AssignmentList>(
			{ queryKey: [...assignmentsKeys.all, 'admin-list'] },
			(prev) =>
				prev
					? {
							...prev,
							data: prev.data.map((item) =>
								item.id === updated.id ? updated : item
							),
						}
					: prev
		);
	};

	const handleInspectAssignment = async (assignmentId: number, toggle = false) => {
		if (toggle && selectedAssignment?.id === assignmentId) {
			setSelectedAssignment(null);
			return;
		}
		setFeedback(null);
		try {
			const fresh = await fetchAdminAssignment(assignmentId);
			setSelectedAssignment(fresh);
			updateAssignmentInCache(fresh);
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
			const parsed = cancelReasonSchema.safeParse(textInput);
			if (!parsed.success) {
				setActionError(
					parsed.error.issues[0]?.message ?? 'Podaj powód anulowania realizacji.'
				);
				return;
			}
		}
		if (action === 'quality-dispute') {
			const parsed = complaintDescriptionSchema.safeParse(textInput);
			if (!parsed.success) {
				setActionError(parsed.error.issues[0]?.message ?? 'Podaj opis reklamacji.');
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

			updateAssignmentInCache(updated);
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
				<AdminAssignmentDetailPanel
					assignment={selectedAssignment}
					categoryName={
						categoryNameById.get(selectedAssignment.categoryId) ??
						`Kategoria #${selectedAssignment.categoryId}`
					}
					locationByDistrictId={locationByDistrictId}
					onClose={() => setSelectedAssignment(null)}
					onInspectServiceRequest={onInspectServiceRequest}
					onOpenAction={openActionModal}
				/>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie realizacji...</p>}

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

							return (
								<AdminAssignmentCard
									key={detail.id}
									assignment={detail}
									categoryName={categoryName}
									locationByDistrictId={locationByDistrictId}
									isExpanded={isExpanded}
									onToggleInspect={(id) => void handleInspectAssignment(id, true)}
									onInspectServiceRequest={onInspectServiceRequest}
									onOpenAction={openActionModal}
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
