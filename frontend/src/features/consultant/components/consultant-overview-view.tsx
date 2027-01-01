import type { AssignmentStatus } from '@/api/generated/assignments-model';
import type { ComplaintStatus } from '@/api/generated/complaints-model';
import type { ContractorVerificationStatus } from '@/api/generated/contractors-model';
import type { ServiceRequestStatus } from '@/api/generated/service-requests-model';
import { getErrorMessage } from '@/lib/api-client';
import { useDictionaries } from '@/lib/dictionaries';
import { formatClientName, formatDateTime } from '@/utils/format';
import { useConsultantQueueSummary } from '../api/consultant-api';

export interface ConsultantOverviewViewProps {
	categoryNameById?: Map<number, string>;
	onOpenServiceRequests: (status?: 'ALL' | ServiceRequestStatus) => void;
	onOpenNewRequest: () => void;
	onOpenOffers: () => void;
	onOpenAssignments: (status?: 'ALL' | AssignmentStatus) => void;
	onOpenAssignmentDetail: (assignmentId: number) => void;
	onOpenComplaints: (status?: 'ALL' | ComplaintStatus) => void;
	onOpenComplaintDetail: (complaintId: number) => void;
	onOpenContractors: (status?: 'ALL' | ContractorVerificationStatus) => void;
	onOpenContractorDetail: (accountId: number) => void;
	onOpenConsents: () => void;
}

export function ConsultantOverviewView({
	categoryNameById: categoryNameByIdProp,
	onOpenServiceRequests,
	onOpenNewRequest,
	onOpenOffers,
	onOpenAssignments,
	onOpenAssignmentDetail,
	onOpenComplaints,
	onOpenComplaintDetail,
	onOpenContractors,
	onOpenContractorDetail,
	onOpenConsents,
}: ConsultantOverviewViewProps) {
	const dictionaries = useDictionaries();
	const categoryNameById = categoryNameByIdProp ?? dictionaries.categoryNameById;

	const summaryQuery = useConsultantQueueSummary();
	const summary = summaryQuery.data ?? null;
	const isLoading = summaryQuery.isPending;
	const error = summaryQuery.error ? getErrorMessage(summaryQuery.error) : null;

	const hasUrgentItems = Boolean(
		summary &&
			(summary.urgentAssignments.length > 0 ||
				summary.openComplaints.length > 0 ||
				summary.pendingContractors.length > 0)
	);

	return (
		<div className="role-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">Przegląd kolejki konsultanta</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						Podsumowanie spraw wymagających kontaktu telefonicznego, potwierdzeń P1/P2,
						rozpatrzenia reklamacji i weryfikacji wykonawców.
					</p>
				</div>
				<div className="client-panel-header-actions">
					{!isLoading && (
						<button
							type="button"
							className="client-refresh-btn"
							onClick={() => void summaryQuery.refetch()}
						>
							Odśwież
						</button>
					)}
				</div>
			</div>

			<div className="consultant-quick-actions" aria-label="Szybkie akcje konsultanta">
				<button
					type="button"
					className="cc-btn cc-btn-primary"
					onClick={onOpenNewRequest}
				>
					Nowe zgłoszenie dla klienta
				</button>
				<button
					type="button"
					className="cc-btn cc-btn-secondary"
					onClick={onOpenOffers}
				>
					Przegląd ofert
				</button>
				<button
					type="button"
					className="cc-btn cc-btn-secondary"
					onClick={onOpenConsents}
				>
					Rejestr zgód RODO
				</button>
			</div>

			{isLoading && <p className="client-panel-state">Ładowanie kolejki spraw...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button
						type="button"
						className="client-action-btn"
						onClick={() => void summaryQuery.refetch()}
					>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && summary && (
				<>
					<div
						className="consultant-kpi-grid"
						role="region"
						aria-label="Podsumowanie kolejki"
					>
						<button
							type="button"
							className="consultant-kpi-card consultant-kpi-card-danger"
							onClick={() => onOpenAssignments('UNDER_REVIEW')}
						>
							<span className="consultant-kpi-label">Do weryfikacji (P1)</span>
							<span className="consultant-kpi-value">
								{summary.underReviewAssignmentsCount}
							</span>
							<span className="consultant-kpi-hint">
								Realizacje po negatywnym P1
							</span>
						</button>

						<button
							type="button"
							className="consultant-kpi-card consultant-kpi-card-danger"
							onClick={() => onOpenComplaints('OPEN')}
						>
							<span className="consultant-kpi-label">Otwarte reklamacje</span>
							<span className="consultant-kpi-value">
								{summary.openComplaintsCount}
							</span>
							<span className="consultant-kpi-hint">
								W trakcie rozpatrywania: {summary.inReviewComplaintsCount}
							</span>
						</button>

						<button
							type="button"
							className="consultant-kpi-card consultant-kpi-card-warning"
							onClick={() => onOpenContractors('PENDING')}
						>
							<span className="consultant-kpi-label">Wnioski wykonawców</span>
							<span className="consultant-kpi-value">
								{summary.pendingContractorsCount}
							</span>
							<span className="consultant-kpi-hint">Oczekujące na weryfikację</span>
						</button>

						<button
							type="button"
							className="consultant-kpi-card consultant-kpi-card-warning"
							onClick={() => onOpenAssignments('WORK_CONFIRMED')}
						>
							<span className="consultant-kpi-label">Czeka na ocenę (P2)</span>
							<span className="consultant-kpi-value">
								{summary.awaitingQualityAssignmentsCount}
							</span>
							<span className="consultant-kpi-hint">
								Potwierdzone wykonanie pracy
							</span>
						</button>

						<button
							type="button"
							className="consultant-kpi-card consultant-kpi-card-info"
							onClick={() => onOpenServiceRequests('ALL')}
						>
							<span className="consultant-kpi-label">Otwarte zgłoszenia</span>
							<span className="consultant-kpi-value">
								{summary.openRequestsCount}
							</span>
							<span className="consultant-kpi-hint">
								W weryfikacji konsultanta: {summary.underReviewRequestsCount}
							</span>
						</button>
					</div>

					{!hasUrgentItems && (
						<div className="role-highlight-box" role="status">
							<strong>Wszystkie pilne kolejki są puste.</strong>
							<span>
								Brak otwartych reklamacji, realizacji wymagających interwencji po P1
								oraz oczekujących wniosków wykonawców.
							</span>
						</div>
					)}

					{summary.urgentAssignments.length > 0 && (
						<section
							className="consultant-queue-section"
							aria-labelledby="consultant-urgent-assignments"
						>
							<div className="consultant-queue-header">
								<h3
									id="consultant-urgent-assignments"
									className="consultant-queue-heading"
								>
									Realizacje do weryfikacji po negatywnym P1 (
									{summary.underReviewAssignmentsCount})
								</h3>
								<button
									type="button"
									className="cc-btn cc-btn-secondary"
									onClick={() => onOpenAssignments('UNDER_REVIEW')}
								>
									Zobacz wszystkie
								</button>
							</div>
							<ul className="consultant-queue-list">
								{summary.urgentAssignments.map((assignment) => (
									<li key={assignment.id} className="consultant-queue-item">
										<div className="consultant-queue-item-body">
											<span className="client-request-id">
												Realizacja #{assignment.id} • Zlecenie #
												{assignment.serviceRequestId}
											</span>
											<p className="consultant-queue-item-title">
												{categoryNameById.get(assignment.categoryId) ??
													`Kategoria #${assignment.categoryId}`}
											</p>
											<p className="consultant-queue-item-meta">
												Wykonawca: {formatClientName(assignment.contractor)}
												{assignment.client
													? ` • Klient: ${formatClientName(assignment.client)} (${assignment.client.phone})`
													: ''}
											</p>
										</div>
										<button
											type="button"
											className="cc-btn cc-btn-primary"
											onClick={() => onOpenAssignmentDetail(assignment.id)}
										>
											Otwórz realizację #{assignment.id}
										</button>
									</li>
								))}
							</ul>
						</section>
					)}

					{summary.openComplaints.length > 0 && (
						<section
							className="consultant-queue-section"
							aria-labelledby="consultant-open-complaints"
						>
							<div className="consultant-queue-header">
								<h3
									id="consultant-open-complaints"
									className="consultant-queue-heading"
								>
									Otwarte reklamacje ({summary.openComplaintsCount})
								</h3>
								<button
									type="button"
									className="cc-btn cc-btn-secondary"
									onClick={() => onOpenComplaints('OPEN')}
								>
									Zobacz wszystkie
								</button>
							</div>
							<ul className="consultant-queue-list">
								{summary.openComplaints.map((complaint) => (
									<li key={complaint.id} className="consultant-queue-item">
										<div className="consultant-queue-item-body">
											<span className="client-request-id">
												Reklamacja #{complaint.id} • Realizacja #
												{complaint.assignmentId}
											</span>
											<p className="consultant-queue-item-title">
												{complaint.description}
											</p>
											<p className="consultant-queue-item-meta">
												Otwarto: {formatDateTime(complaint.openedAt)} •
												Zlecenie #{complaint.serviceRequestId}
											</p>
										</div>
										<button
											type="button"
											className="cc-btn cc-btn-primary"
											onClick={() => onOpenComplaintDetail(complaint.id)}
										>
											Rozpatrz reklamację #{complaint.id}
										</button>
									</li>
								))}
							</ul>
						</section>
					)}

					{summary.pendingContractors.length > 0 && (
						<section
							className="consultant-queue-section"
							aria-labelledby="consultant-pending-contractors"
						>
							<div className="consultant-queue-header">
								<h3
									id="consultant-pending-contractors"
									className="consultant-queue-heading"
								>
									Wnioski wykonawców do weryfikacji (
									{summary.pendingContractorsCount})
								</h3>
								<button
									type="button"
									className="cc-btn cc-btn-secondary"
									onClick={() => onOpenContractors('PENDING')}
								>
									Zobacz wszystkie
								</button>
							</div>
							<ul className="consultant-queue-list">
								{summary.pendingContractors.map((contractor) => (
									<li
										key={contractor.account.id}
										className="consultant-queue-item"
									>
										<div className="consultant-queue-item-body">
											<span className="client-request-id">
												Konto #{contractor.account.id}
											</span>
											<p className="consultant-queue-item-title">
												{formatClientName(contractor.account)}
											</p>
											<p className="consultant-queue-item-meta">
												{contractor.account.phone} • Złożono:{' '}
												{formatDateTime(contractor.submittedAt)}
											</p>
										</div>
										<button
											type="button"
											className="cc-btn cc-btn-primary"
											onClick={() =>
												onOpenContractorDetail(contractor.account.id)
											}
										>
											Zweryfikuj profil
										</button>
									</li>
								))}
							</ul>
						</section>
					)}
				</>
			)}
		</div>
	);
}
