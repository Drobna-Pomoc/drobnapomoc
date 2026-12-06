import { useCallback, useEffect, useState } from 'react';
import type {
	AdminContractorProfile,
	ContractorVerificationStatus,
} from '../../api/generated/contractors-model';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	approveAdminContractor,
	fetchAdminContractorProfile,
	fetchAdminContractors,
	rejectAdminContractor,
	suspendAdminContractor,
} from '../../services/contractorsService';
import {
	CONTRACTOR_VERIFICATION_STATUSES,
	CONTRACTOR_VERIFICATION_STATUS_LABELS,
	CONTRACTOR_VERIFICATION_STATUS_TONES,
	formatClientName,
	formatDateTime,
} from '../../utils/serviceRequests';
import { validateTextLength } from '../../utils/validators';
import ConfirmModal from '../common/ConfirmModal';
import PaginationBar from '../common/PaginationBar';

interface AdminContractorsViewProps {
	categoryNameById: Map<number, string>;
	locationByDistrictId: Map<number, string>;
	initialStatusFilter?: 'ALL' | ContractorVerificationStatus;
	initialAccountId?: number | null;
	onClearInitialAccountId?: () => void;
	heading?: string;
	lead?: string;
}

const PAGE_SIZE = 10;

type ContractorAction =
	| { type: 'approve'; profile: AdminContractorProfile }
	| { type: 'reject'; profile: AdminContractorProfile }
	| { type: 'suspend'; profile: AdminContractorProfile };

function AdminContractorsView({
	categoryNameById,
	locationByDistrictId,
	initialStatusFilter = 'ALL',
	initialAccountId,
	onClearInitialAccountId,
	heading = 'Wykonawcy — Weryfikacja',
	lead = 'Rozpatruj wnioski o status wykonawcy, zatwierdzaj specjalistów lub zarządzaj zawieszeniami profili.',
}: AdminContractorsViewProps) {
	const [statusFilter, setStatusFilter] = useState<'ALL' | ContractorVerificationStatus>(
		initialStatusFilter
	);
	const [accountIdQuery, setAccountIdQuery] = useState('');
	const [page, setPage] = useState(0);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);

	const [selectedProfile, setSelectedProfile] = useState<AdminContractorProfile | null>(null);
	const [pendingAction, setPendingAction] = useState<ContractorAction | null>(null);
	const [rejectReason, setRejectReason] = useState('');
	const [modalError, setModalError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const fetchContractorsPage = useCallback(
		() =>
			fetchAdminContractors({
				...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
				page,
				size: PAGE_SIZE,
			}),
		[page, statusFilter]
	);

	const {
		data: profileList,
		setData: setProfileList,
		isLoading,
		error,
		forceReload: reloadContractors,
	} = useAsyncData(fetchContractorsPage);

	const profiles = profileList?.data ?? [];
	const pageInfo = profileList?.page ?? null;
	const isSelectedInList =
		selectedProfile != null &&
		profiles.some((p) => p.account.id === selectedProfile.account.id);

	const handleInspectProfile = async (accountId: number, toggle = false) => {
		if (toggle && selectedProfile?.account.id === accountId) {
			setSelectedProfile(null);
			return;
		}
		setFeedback(null);
		try {
			const fresh = await fetchAdminContractorProfile(accountId);
			setSelectedProfile(fresh);
			setProfileList((prev) =>
				prev
					? {
							...prev,
							data: prev.data.map((p) =>
								p.account.id === fresh.account.id ? fresh : p
							),
						}
					: prev
			);
		} catch (err) {
			setFeedback({ tone: 'error', message: getErrorMessage(err) });
		}
	};

	const handleLookupByAccountId = async () => {
		const id = Number(accountIdQuery.trim());
		if (!Number.isInteger(id) || id < 1) {
			setFeedback({ tone: 'error', message: 'Podaj poprawny identyfikator konta wykonawcy.' });
			return;
		}
		await handleInspectProfile(id);
	};

	useEffect(() => {
		if (initialAccountId == null) {
			return;
		}
		let isIgnored = false;
		async function loadInitial() {
			try {
				const fresh = await fetchAdminContractorProfile(initialAccountId!);
				if (!isIgnored) {
					setSelectedProfile(fresh);
				}
			} catch (err) {
				if (!isIgnored) {
					setFeedback({ tone: 'error', message: getErrorMessage(err) });
				}
			} finally {
				if (!isIgnored) {
					onClearInitialAccountId?.();
				}
			}
		}
		void loadInitial();
		return () => {
			isIgnored = true;
		};
	}, [initialAccountId, onClearInitialAccountId]);

	const openActionModal = (type: ContractorAction['type'], profile: AdminContractorProfile) => {
		setRejectReason('');
		setModalError(null);
		setPendingAction({ type, profile } as ContractorAction);
	};

	const handleConfirmAction = async () => {
		if (!pendingAction) {
			return;
		}
		const { type, profile } = pendingAction;

		if (type === 'reject') {
			const validationError = validateTextLength(rejectReason, {
				emptyMessage: 'Podaj powód odrzucenia wniosku.',
				maxLength: 1000,
				maxMessage: 'Powód odrzucenia może mieć maksymalnie 1000 znaków.',
			});
			if (validationError) {
				setModalError(validationError);
				return;
			}
		}

		setModalError(null);
		setIsSubmitting(true);
		try {
			let updated: AdminContractorProfile;
			let message = '';
			if (type === 'approve') {
				updated = await approveAdminContractor(profile.account.id);
				message = `Wykonawca ${formatClientName(updated.account)} został zatwierdzony.`;
			} else if (type === 'reject') {
				updated = await rejectAdminContractor(profile.account.id, {
					reason: rejectReason.trim(),
				});
				message = `Wniosek wykonawcy ${formatClientName(updated.account)} został odrzucony.`;
			} else {
				updated = await suspendAdminContractor(profile.account.id);
				message = `Wykonawca ${formatClientName(updated.account)} został zawieszony.`;
			}

			setProfileList((prev) =>
				prev
					? {
							...prev,
							data: prev.data.map((item) =>
								item.account.id === updated.account.id ? updated : item
							),
						}
					: prev
			);
			if (selectedProfile?.account.id === updated.account.id) {
				setSelectedProfile(updated);
			}
			setPendingAction(null);
			setRejectReason('');
			setFeedback({ tone: 'success', message });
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
							onClick={reloadContractors}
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

			<div className="client-filters" role="region" aria-label="Filtry wykonawców">
				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor="admin-contractors-status">
						Status weryfikacji:
					</label>
					<select
						id="admin-contractors-status"
						className="client-filter-select"
						value={statusFilter}
						onChange={(e) => {
							setStatusFilter(e.target.value as 'ALL' | ContractorVerificationStatus);
							setPage(0);
						}}
					>
						<option value="ALL">Wszystkie statusy</option>
						{CONTRACTOR_VERIFICATION_STATUSES.map((status) => (
							<option key={status} value={status}>
								{CONTRACTOR_VERIFICATION_STATUS_LABELS[status]}
							</option>
						))}
					</select>
				</div>

				<div className="role-inline-lookup">
					<div className="client-filter-field">
						<label className="client-filter-label" htmlFor="admin-contractors-id">
							Znajdź wykonawcę po ID konta:
						</label>
						<input
							id="admin-contractors-id"
							type="number"
							min={1}
							className="role-filter-input"
							placeholder="np. 42"
							value={accountIdQuery}
							onChange={(e) => setAccountIdQuery(e.target.value)}
						/>
					</div>
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={() => void handleLookupByAccountId()}
					>
						Pokaż profil
					</button>
				</div>
			</div>

			{selectedProfile && !isSelectedInList && (
				<section
					className="role-detail-panel"
					aria-label={`Szczegóły wykonawcy ${formatClientName(selectedProfile.account)}`}
				>
					<div className="role-detail-header">
						<div>
							<span className="client-request-id">
								Konto #{selectedProfile.account.id}
							</span>
							<h3 className="client-request-category">
								{formatClientName(selectedProfile.account)}
							</h3>
						</div>
						<div className="role-card-badge-group">
							<span
								className={`client-status-badge client-status-badge-${CONTRACTOR_VERIFICATION_STATUS_TONES[selectedProfile.verificationStatus]}`}
							>
								{
									CONTRACTOR_VERIFICATION_STATUS_LABELS[
										selectedProfile.verificationStatus
									]
								}
							</span>
							<button
								type="button"
								className="cc-btn cc-btn-secondary"
								onClick={() => setSelectedProfile(null)}
							>
								Zamknij szczegóły
							</button>
						</div>
					</div>

					<dl className="sr-details-grid">
						<div className="sr-details-item">
							<dt>E-mail</dt>
							<dd>{selectedProfile.account.email}</dd>
						</div>
						<div className="sr-details-item">
							<dt>Telefon</dt>
							<dd>
								<a
									href={`tel:${selectedProfile.account.phone}`}
									className="sr-assignment-phone-link"
								>
									{selectedProfile.account.phone}
								</a>
							</dd>
						</div>
						<div className="sr-details-item">
							<dt>Data złożenia wniosku</dt>
							<dd>{formatDateTime(selectedProfile.submittedAt)}</dd>
						</div>
						{selectedProfile.verifiedAt && (
							<div className="sr-details-item">
								<dt>Ostatnia decyzja</dt>
								<dd>
									{formatDateTime(selectedProfile.verifiedAt)}
									{selectedProfile.verifiedBy != null
										? ` (ID pracownika: #${selectedProfile.verifiedBy})`
										: ''}
								</dd>
							</div>
						)}
						{selectedProfile.bio && (
							<div className="sr-details-item sr-details-item-full">
								<dt>Opis usług (Bio)</dt>
								<dd>{selectedProfile.bio}</dd>
							</div>
						)}
						{selectedProfile.applicationNote && (
							<div className="sr-details-item sr-details-item-full">
								<dt>Notatka do wniosku</dt>
								<dd>{selectedProfile.applicationNote}</dd>
							</div>
						)}
						{selectedProfile.rejectionReason && (
							<div className="sr-details-item sr-details-item-full">
								<dt>Powód odrzucenia</dt>
								<dd>{selectedProfile.rejectionReason}</dd>
							</div>
						)}
						<div className="sr-details-item sr-details-item-full">
							<dt>Wybrane kategorie</dt>
							<dd>
								{selectedProfile.categoryIds.length === 0 ? (
									'Brak wybranych kategorii'
								) : (
									<ul className="role-tag-list">
										{selectedProfile.categoryIds.map((catId) => (
											<li key={catId} className="role-tag">
												{categoryNameById.get(catId) ?? `Kategoria #${catId}`}
											</li>
										))}
									</ul>
								)}
							</dd>
						</div>
						<div className="sr-details-item sr-details-item-full">
							<dt>Obsługiwane dzielnice</dt>
							<dd>
								{selectedProfile.districtIds.length === 0 ? (
									'Brak wybranych dzielnic'
								) : (
									<ul className="role-tag-list">
										{selectedProfile.districtIds.map((districtId) => (
											<li key={districtId} className="role-tag">
												{locationByDistrictId.get(districtId) ??
													`Dzielnica #${districtId}`}
											</li>
										))}
									</ul>
								)}
							</dd>
						</div>
					</dl>
				</section>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie listy wykonawców...</p>}

			{!isLoading && error && (
				<div className="client-panel-error" role="alert">
					<p>{error}</p>
					<button
						type="button"
						className="client-action-btn"
						onClick={reloadContractors}
					>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !error && profiles.length === 0 && (
				<div className="client-panel-empty">
					<p>Brak wykonawców spełniających wybrane kryteria.</p>
				</div>
			)}

			{!isLoading && !error && profiles.length > 0 && (
				<>
					<ul className="cc-list">
						{profiles.map((profile) => {
							const isExpanded = selectedProfile?.account.id === profile.account.id;
							const detail =
								isExpanded && selectedProfile ? selectedProfile : profile;
							const canApprove =
								detail.verificationStatus === 'PENDING' ||
								detail.verificationStatus === 'SUSPENDED';
							const canReject = detail.verificationStatus === 'PENDING';
							const canSuspend = detail.verificationStatus === 'APPROVED';

							return (
								<li
									key={detail.account.id}
									className={`cc-card${detail.verificationStatus === 'PENDING' ? ' cc-card-pending' : ''}${detail.verificationStatus === 'APPROVED' ? ' cc-card-active' : ''}${detail.verificationStatus === 'REJECTED' ? ' cc-card-rejected' : ''}${isExpanded ? ' cc-card-expanded' : ''}`}
								>
									<div className="cc-card-top">
										<div className="cc-card-title-group">
											<span className="client-request-id">
												Konto #{detail.account.id}
											</span>
											<h3 className="cc-card-name">
												{formatClientName(detail.account)}
											</h3>
											<a
												href={`tel:${detail.account.phone}`}
												className="cc-card-phone"
											>
												{detail.account.phone}
											</a>
										</div>
										<span
											className={`client-status-badge client-status-badge-${CONTRACTOR_VERIFICATION_STATUS_TONES[detail.verificationStatus]}`}
										>
											{
												CONTRACTOR_VERIFICATION_STATUS_LABELS[
													detail.verificationStatus
												]
											}
										</span>
									</div>

									{detail.bio && (
										<p className="client-request-description">{detail.bio}</p>
									)}

									<dl className="client-request-meta">
										<div className="client-request-meta-item">
											<dt>E-mail:</dt>
											<dd>{detail.account.email}</dd>
										</div>
										<div className="client-request-meta-item">
											<dt>Złożono wniosek:</dt>
											<dd>{formatDateTime(detail.submittedAt)}</dd>
										</div>
										{detail.applicationNote && (
											<div className="client-request-meta-item cc-meta-full">
												<dt>Notatka:</dt>
												<dd>{detail.applicationNote}</dd>
											</div>
										)}
										{detail.rejectionReason && (
											<div className="client-request-meta-item cc-meta-full">
												<dt>Powód odrzucenia:</dt>
												<dd>{detail.rejectionReason}</dd>
											</div>
										)}
									</dl>

									{isExpanded && (
										<section
											className="role-card-expanded-body"
											aria-label={`Szczegóły wykonawcy ${formatClientName(detail.account)}`}
										>
											<dl className="sr-details-grid">
												{detail.verifiedAt && (
													<div className="sr-details-item sr-details-item-full">
														<dt>Ostatnia decyzja</dt>
														<dd>
															{formatDateTime(detail.verifiedAt)}
															{detail.verifiedBy != null
																? ` (ID pracownika: #${detail.verifiedBy})`
																: ''}
														</dd>
													</div>
												)}
												<div className="sr-details-item sr-details-item-full">
													<dt>Wybrane kategorie</dt>
													<dd>
														{detail.categoryIds.length === 0 ? (
															'Brak wybranych kategorii'
														) : (
															<ul className="role-tag-list">
																{detail.categoryIds.map((catId) => (
																	<li
																		key={catId}
																		className="role-tag"
																	>
																		{categoryNameById.get(
																			catId
																		) ?? `Kategoria #${catId}`}
																	</li>
																))}
															</ul>
														)}
													</dd>
												</div>
												<div className="sr-details-item sr-details-item-full">
													<dt>Obsługiwane dzielnice</dt>
													<dd>
														{detail.districtIds.length === 0 ? (
															'Brak wybranych dzielnic'
														) : (
															<ul className="role-tag-list">
																{detail.districtIds.map(
																	(districtId) => (
																		<li
																			key={districtId}
																			className="role-tag"
																		>
																			{locationByDistrictId.get(
																				districtId
																			) ??
																				`Dzielnica #${districtId}`}
																		</li>
																	)
																)}
															</ul>
														)}
													</dd>
												</div>
											</dl>
										</section>
									)}

									<div className="role-card-actions">
										<button
											type="button"
											className="cc-btn cc-btn-secondary"
											onClick={() =>
												void handleInspectProfile(detail.account.id, true)
											}
										>
											{isExpanded ? 'Zamknij szczegóły' : 'Szczegóły'}
										</button>
										{canReject && (
											<button
												type="button"
												className="cc-btn cc-btn-danger"
												onClick={() => openActionModal('reject', detail)}
											>
												Odrzuć
											</button>
										)}
										{canSuspend && (
											<button
												type="button"
												className="cc-btn cc-btn-danger"
												onClick={() => openActionModal('suspend', detail)}
											>
												Zawieś
											</button>
										)}
										{canApprove && (
											<button
												type="button"
												className="cc-btn cc-btn-primary"
												onClick={() => openActionModal('approve', detail)}
											>
												{detail.verificationStatus === 'SUSPENDED'
													? 'Przywróć wykonawcę'
													: 'Zatwierdź wykonawcę'}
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
						itemLabel="wykonawców"
					/>
				</>
			)}

			<ConfirmModal
				isOpen={pendingAction != null}
				title={
					pendingAction?.type === 'approve'
						? `Zatwierdzić wykonawcę ${formatClientName(pendingAction.profile.account)}?`
						: pendingAction?.type === 'reject'
							? `Odrzucić wniosek ${formatClientName(pendingAction.profile.account)}?`
							: `Zawiesić wykonawcę ${pendingAction ? formatClientName(pendingAction.profile.account) : ''}?`
				}
				description={
					pendingAction?.type === 'approve'
						? 'Zatwierdzenie przyzna kontu rolę wykonawcy i umożliwi składanie ofert.'
						: pendingAction?.type === 'suspend'
							? 'Zawieszony wykonawca nie będzie mógł składać nowych ofert ani edytować swojego profilu.'
							: 'Podaj powód odrzucenia, który zostanie wyświetlony wnioskodawcy.'
				}
				confirmLabel={
					isSubmitting
						? 'Zapisywanie...'
						: pendingAction?.type === 'approve'
							? 'Tak, zatwierdź'
							: pendingAction?.type === 'reject'
								? 'Odrzuć wniosek'
								: 'Tak, zawieś'
				}
				tone={pendingAction?.type === 'approve' ? 'primary' : 'danger'}
				isSubmitting={isSubmitting}
				onConfirm={() => void handleConfirmAction()}
				onCancel={() => {
					if (!isSubmitting) {
						setPendingAction(null);
						setModalError(null);
					}
				}}
			>
				{pendingAction?.type === 'reject' && (
					<div className="sr-details-modal-field">
						<label className="sr-details-modal-label" htmlFor="admin-contractor-reject-reason">
							Powód odrzucenia *
						</label>
						<textarea
							id="admin-contractor-reject-reason"
							className="sr-details-modal-textarea"
							rows={3}
							maxLength={1000}
							placeholder="Np. Brak pełnych informacji o doświadczeniu i uprawnieniach."
							value={rejectReason}
							onChange={(e) => setRejectReason(e.target.value)}
						/>
					</div>
				)}
				{modalError && (
					<p className="sr-details-modal-error" role="alert">
						{modalError}
					</p>
				)}
			</ConfirmModal>
		</div>
	);
}

export default AdminContractorsView;
