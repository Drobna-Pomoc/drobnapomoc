import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type {
	AdminContractorProfile,
	AdminContractorProfileList,
	ContractorVerificationStatus,
} from '@/api/generated/contractors-model';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { getErrorMessage } from '@/lib/api-client';
import { useDictionaries } from '@/lib/dictionaries';
import {
	contractorsKeys,
	fetchAdminContractorProfile,
	useAdminContractors,
} from '../api/contractors-api';
import {
	CONTRACTOR_VERIFICATION_STATUSES,
	CONTRACTOR_VERIFICATION_STATUS_LABELS,
} from '../utils/constants';
import {
	ContractorVerificationCard,
	type ContractorActionType,
} from './contractor-verification-card';
import { ContractorVerificationDetails } from './contractor-verification-details';
import {
	ContractorVerificationModal,
	type PendingContractorAction,
} from './contractor-verification-modal';

export interface AdminContractorsViewProps {
	initialStatusFilter?: 'ALL' | ContractorVerificationStatus;
	initialAccountId?: number | null;
	onClearInitialAccountId?: () => void;
	heading?: string;
	lead?: string;
}

const PAGE_SIZE = 10;

export function AdminContractorsView({
	initialStatusFilter = 'ALL',
	initialAccountId,
	onClearInitialAccountId,
	heading = 'Wykonawcy — Weryfikacja',
	lead = 'Rozpatruj wnioski o status wykonawcy, zatwierdzaj specjalistów lub zarządzaj zawieszeniami profili.',
}: AdminContractorsViewProps) {
	const queryClient = useQueryClient();
	const { categoryNameById, locationByDistrictId } = useDictionaries();
	const [statusFilter, setStatusFilter] = useState<'ALL' | ContractorVerificationStatus>(
		initialStatusFilter
	);
	const [accountIdQuery, setAccountIdQuery] = useState('');
	const [page, setPage] = useState(0);
	const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
		null
	);
	const [selectedProfile, setSelectedProfile] = useState<AdminContractorProfile | null>(null);
	const [pendingAction, setPendingAction] = useState<PendingContractorAction | null>(null);

	const {
		data: profileList,
		isLoading,
		error,
		reload: reloadContractors,
	} = useAdminContractors({
		...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
		page,
		size: PAGE_SIZE,
	});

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
			queryClient.setQueriesData<AdminContractorProfileList>(
				{ queryKey: [...contractorsKeys.all, 'admin-list'] },
				(prev) =>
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
			setFeedback({
				tone: 'error',
				message: 'Podaj poprawny identyfikator konta wykonawcy.',
			});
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

	const handleSelectAction = (type: ContractorActionType, profile: AdminContractorProfile) => {
		setPendingAction({ type, profile });
	};

	const handleActionCompleted = (updated: AdminContractorProfile, message: string) => {
		if (selectedProfile?.account.id === updated.account.id) {
			setSelectedProfile(updated);
		}
		setPendingAction(null);
		setFeedback({ tone: 'success', message });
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
				<ContractorVerificationDetails
					profile={selectedProfile}
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
					onClose={() => setSelectedProfile(null)}
				/>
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
							return (
								<ContractorVerificationCard
									key={detail.account.id}
									profile={detail}
									isExpanded={isExpanded}
									categoryNameById={categoryNameById}
									locationByDistrictId={locationByDistrictId}
									onToggleDetails={(id) => void handleInspectProfile(id, true)}
									onSelectAction={handleSelectAction}
								/>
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

			<ContractorVerificationModal
				key={pendingAction ? `${pendingAction.type}-${pendingAction.profile.account.id}` : 'closed'}
				action={pendingAction}
				onClose={() => setPendingAction(null)}
				onCompleted={handleActionCompleted}
			/>
		</div>
	);
}
