import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type {
	Complaint,
	ComplaintList,
	ComplaintStatus,
} from '@/api/generated/complaints-model';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { getErrorMessage } from '@/lib/api-client';
import {
	complaintsKeys,
	fetchAdminComplaint,
	useAdminComplaints,
	useStartComplaintReview,
} from '../api/complaints-api';
import {
	COMPLAINT_DECISION_LABELS,
	COMPLAINT_STATUSES,
	COMPLAINT_STATUS_LABELS,
} from '../utils/constants';
import { CloseComplaintModal } from './close-complaint-modal';
import { ComplaintCard } from './complaint-card';
import { ComplaintDetailPanel } from './complaint-detail-panel';

export interface AdminComplaintsViewProps {
	initialStatusFilter?: 'ALL' | ComplaintStatus;
	initialComplaintId?: number | null;
	onClearInitialComplaintId?: () => void;
	onInspectServiceRequest?: (serviceRequestId: number) => void;
	heading?: string;
	lead?: string;
}

const PAGE_SIZE = 10;

export function AdminComplaintsView({
	initialStatusFilter = 'ALL',
	initialComplaintId,
	onClearInitialComplaintId,
	onInspectServiceRequest,
	heading = 'Reklamacje (Admin)',
	lead = 'Rozpatruj reklamacje otwarte po negatywnej ocenie jakości (P2) i zapisuj ostateczne decyzje.',
}: AdminComplaintsViewProps) {
	const queryClient = useQueryClient();
	const startReviewMutation = useStartComplaintReview();
	const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>(
		initialStatusFilter
	);
	const [complaintIdQuery, setComplaintIdQuery] = useState('');
	const [page, setPage] = useState(0);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);
	const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
	const [complaintToClose, setComplaintToClose] = useState<Complaint | null>(null);

	const {
		data: complaintList,
		isLoading,
		error,
		reload: reloadComplaints,
	} = useAdminComplaints({
		...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
		page,
		size: PAGE_SIZE,
	});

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
			queryClient.setQueriesData<ComplaintList>(
				{ queryKey: [...complaintsKeys.all, 'admin-list'] },
				(prev) =>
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
		try {
			const updated = await startReviewMutation.mutateAsync(complaint.id);
			if (selectedComplaint?.id === updated.id) {
				setSelectedComplaint(updated);
			}
			setFeedback({
				tone: 'success',
				message: `Rozpoczęto rozpatrywanie reklamacji #${updated.id}.`,
			});
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		}
	};

	const handleComplaintClosed = (updated: Complaint) => {
		if (selectedComplaint?.id === updated.id) {
			setSelectedComplaint(updated);
		}
		setComplaintToClose(null);
		setFeedback({
			tone: 'success',
			message: `Reklamacja #${updated.id} została zamknięta (${COMPLAINT_DECISION_LABELS[updated.decision!]}).`,
		});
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
				<ComplaintDetailPanel
					complaint={selectedComplaint}
					onClose={() => setSelectedComplaint(null)}
					onInspectServiceRequest={onInspectServiceRequest}
				/>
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
								<ComplaintCard
									key={detail.id}
									complaint={detail}
									isExpanded={isExpanded}
									isSubmitting={startReviewMutation.isPending}
									onToggleDetails={(id) => void handleInspectComplaint(id, true)}
									onStartReview={(c) => void handleStartReview(c)}
									onOpenCloseModal={setComplaintToClose}
									onInspectServiceRequest={onInspectServiceRequest}
								/>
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

			<CloseComplaintModal
				key={complaintToClose?.id ?? 'closed'}
				complaint={complaintToClose}
				onClose={() => setComplaintToClose(null)}
				onClosed={handleComplaintClosed}
			/>
		</div>
	);
}
