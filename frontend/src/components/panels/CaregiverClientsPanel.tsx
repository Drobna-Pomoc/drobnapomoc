import { useMemo, useState } from 'react';
import type {
	CaregiverClientInput,
	CaregiverClientLink,
	CaregiverLinkStatus,
	UpdateCaregiverClientInput,
} from '../../api/generated/caregivers-model';
import type { City, ServiceCategory } from '../../api/generated/dictionaries-model';
import type { ServiceRequest } from '../../api/generated/service-requests-model';
import { useCaregiverClients } from '../../hooks/useCaregiverClients';
import { useListCities, useServiceCategoryList } from '../../hooks/useDictionaries';
import { getErrorMessage } from '../../services/apiHelpers';
import { fetchMyServiceRequests } from '../../services/clientRequestsService';
import {
	CAREGIVER_LINK_STATUSES,
	CAREGIVER_LINK_STATUS_LABELS,
	formatClientName,
} from '../../utils/serviceRequests';
import CaregiverClientCard from '../cards/CaregiverClientCard';
import ConfirmModal from '../common/ConfirmModal';
import CaregiverClientForm from '../forms/CaregiverClientForm';
import './CaregiverClientsPanel.css';
import './RolePanel.css';

interface CaregiverClientsPanelProps {
	initialCities?: City[];
	initialCategories?: ServiceCategory[];
	onCreateRequestForClient?: (clientId: number) => void;
}

const LOAD_ERROR_MESSAGE = 'Nie udało się pobrać listy podopiecznych. Spróbuj ponownie.';

function CaregiverClientsPanel({
	initialCities,
	initialCategories,
	onCreateRequestForClient,
}: CaregiverClientsPanelProps) {
	const [statusFilter, setStatusFilter] = useState<'ALL' | CaregiverLinkStatus>('ALL');
	const {
		links,
		isLoading,
		error: loadError,
		forceReload,
		addClient,
		editClient,
		refreshClient,
		revokeClient,
	} = useCaregiverClients({
		status: statusFilter === 'ALL' ? undefined : statusFilter,
	});
	const { cities, locationByDistrictId } = useListCities({ initialCities });

	const [actionFeedback, setActionFeedback] = useState<{
		tone: 'success' | 'error';
		message: string;
	} | null>(null);
	const [isAddOpen, setIsAddOpen] = useState(false);
	const [editingLinkId, setEditingLinkId] = useState<number | null>(null);
	const [expandedLinkId, setExpandedLinkId] = useState<number | null>(null);
	const [isLoadingDetail, setIsLoadingDetail] = useState(false);
	const [requestsByClientId, setRequestsByClientId] = useState<Record<number, ServiceRequest[]>>(
		{}
	);
	const [isLoadingRequests, setIsLoadingRequests] = useState(false);
	const [requestsError, setRequestsError] = useState<string | null>(null);
	const [linkToRevoke, setLinkToRevoke] = useState<CaregiverClientLink | null>(null);
	const [isRevoking, setIsRevoking] = useState(false);

	const { categories } = useServiceCategoryList({
		enabled: expandedLinkId !== null,
		initialCategories,
	});
	const categoryNameById = useMemo(
		() => new Map(categories.map((category) => [category.id, category.name])),
		[categories]
	);

	const filteredLinks =
		statusFilter === 'ALL' ? links : links.filter((link) => link.status === statusFilter);
	const showFilterBar = links.length > 1 || statusFilter !== 'ALL';

	const handleToggleAddForm = () => {
		if (!isAddOpen) {
			setEditingLinkId(null);
			setActionFeedback(null);
		}
		setIsAddOpen((prev) => !prev);
	};

	const handleAddSubmit = async (payload: CaregiverClientInput) => {
		const created = await addClient(payload);
		setIsAddOpen(false);
		setActionFeedback({
			tone: 'success',
			message: `Zaproszenie dla ${formatClientName(created.client)} zostało wysłane. Senior otrzyma SMS z linkiem do potwierdzenia powiązania.`,
		});
	};

	const loadClientDetails = async (link: CaregiverClientLink) => {
		setActionFeedback(null);
		setExpandedLinkId(link.id);
		setIsLoadingDetail(true);
		setIsLoadingRequests(true);
		setRequestsError(null);

		const [clientResult, requestsResult] = await Promise.allSettled([
			refreshClient(link.id),
			fetchMyServiceRequests({ size: 100 }),
		]);

		if (clientResult.status === 'rejected') {
			setActionFeedback({
				tone: 'error',
				message: getErrorMessage(clientResult.reason),
			});
		}

		if (requestsResult.status === 'fulfilled') {
			const clientId =
				clientResult.status === 'fulfilled' ? clientResult.value.clientId : link.clientId;
			const clientHistory = requestsResult.value
				.filter((req) => req.clientId === clientId)
				.sort(
					(a, b) =>
						new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
				);
			setRequestsByClientId((prev) => ({
				...prev,
				[clientId]: clientHistory,
			}));
		} else {
			setRequestsError(
				getErrorMessage(
					requestsResult.reason,
					'Nie udało się pobrać historii zleceń podopiecznego.'
				)
			);
		}

		setIsLoadingDetail(false);
		setIsLoadingRequests(false);
	};

	const handleToggleDetails = (link: CaregiverClientLink) => {
		if (expandedLinkId === link.id) {
			setExpandedLinkId(null);
			setRequestsError(null);
			return;
		}
		void loadClientDetails(link);
	};

	const handleStartEdit = (linkId: number) => {
		setIsAddOpen(false);
		setActionFeedback(null);
		if (expandedLinkId === linkId) {
			setExpandedLinkId(null);
		}
		setEditingLinkId(linkId);
	};

	const handleSaveEdit = async (linkId: number, payload: UpdateCaregiverClientInput) => {
		const updated = await editClient(linkId, payload);
		setEditingLinkId(null);
		setActionFeedback({
			tone: 'success',
			message: `Zapisano zaktualizowane dane podopiecznego ${formatClientName(updated.client)}.`,
		});
	};

	const handleConfirmRevoke = async () => {
		if (!linkToRevoke) {
			return;
		}
		const wasPending = linkToRevoke.status === 'PENDING';
		setActionFeedback(null);
		setIsRevoking(true);

		try {
			const revoked = await revokeClient(linkToRevoke.id);
			if (editingLinkId === revoked.id) {
				setEditingLinkId(null);
			}
			const clientName = formatClientName(revoked.client);
			setActionFeedback({
				tone: 'success',
				message: wasPending
					? `Zaproszenie dla ${clientName} zostało anulowane.`
					: `Podopieczny ${clientName} został odpięty od Twojego konta.`,
			});
		} catch (err) {
			setActionFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setLinkToRevoke(null);
			setIsRevoking(false);
		}
	};

	return (
		<div className="caregiver-clients-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">Moi podopieczni</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						Zarządzaj danymi seniorów, dla których składasz zlecenia. Po dodaniu podopiecznego
						wyślemy mu SMS z linkiem do potwierdzenia.
					</p>
				</div>
				<div className="client-panel-header-actions">
					{(isAddOpen ||
						(!isLoading && !loadError && (links.length > 0 || statusFilter !== 'ALL'))) && (
						<button
							type="button"
							className="client-primary-btn client-header-new-btn"
							onClick={handleToggleAddForm}
						>
							{isAddOpen ? 'Ukryj formularz' : 'Dodaj podopiecznego'}
						</button>
					)}
					{!isLoading && (
						<button type="button" className="client-refresh-btn" onClick={forceReload}>
							Odśwież
						</button>
					)}
				</div>
			</div>

			{actionFeedback && (
				<div
					className={`cc-feedback cc-feedback-${actionFeedback.tone}`}
					role={actionFeedback.tone === 'error' ? 'alert' : 'status'}
				>
					{actionFeedback.message}
				</div>
			)}

			{isAddOpen && (
				<CaregiverClientForm
					mode="create"
					idPrefix="cc-add"
					cities={cities}
					onSubmit={handleAddSubmit}
					onCancel={handleToggleAddForm}
				/>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie listy podopiecznych...</p>}

			{!isLoading && loadError && (
				<div className="client-panel-error" role="alert">
					<p>{LOAD_ERROR_MESSAGE}</p>
					<button type="button" className="client-action-btn" onClick={forceReload}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !loadError && links.length === 0 && statusFilter === 'ALL' && (
				<div className="client-panel-empty">
					<p>Nie masz jeszcze żadnych dodanych podopiecznych.</p>
					{!isAddOpen && (
						<button
							type="button"
							className="client-primary-btn"
							onClick={handleToggleAddForm}
						>
							Dodaj pierwszego podopiecznego
						</button>
					)}
				</div>
			)}

			{!isLoading && !loadError && (links.length > 0 || statusFilter !== 'ALL') && (
				<>
					{showFilterBar && (
						<div className="client-filters" role="region" aria-label="Filtry podopiecznych">
							<div className="client-filter-field">
								<label className="client-filter-label" htmlFor="cc-status-filter">
									Status powiązania:
								</label>
								<select
									id="cc-status-filter"
									className="client-filter-select"
									value={statusFilter}
									onChange={(e) =>
										setStatusFilter(e.target.value as 'ALL' | CaregiverLinkStatus)
									}
								>
									<option value="ALL">Wszystkie statusy</option>
									{CAREGIVER_LINK_STATUSES.map((status) => (
										<option key={status} value={status}>
											{CAREGIVER_LINK_STATUS_LABELS[status]}
										</option>
									))}
								</select>
							</div>
						</div>
					)}

					{filteredLinks.length === 0 ? (
						<div className="client-panel-empty">
							<p>Brak podopiecznych o wybranym statusie.</p>
							<button
								type="button"
								className="client-action-btn"
								onClick={() => setStatusFilter('ALL')}
							>
								Pokaż wszystkich
							</button>
						</div>
					) : (
						<ul className="cc-list">
							{filteredLinks.map((link) => {
								const isExpanded = expandedLinkId === link.id;
								return (
									<CaregiverClientCard
										key={link.id}
										link={link}
										cities={cities}
										location={locationByDistrictId.get(link.client.districtId)}
										isEditing={editingLinkId === link.id}
										isExpanded={isExpanded}
										isInspecting={isLoadingDetail}
										clientRequests={requestsByClientId[link.clientId]}
										isLoadingRequests={isExpanded && isLoadingRequests}
										requestsError={isExpanded ? requestsError : null}
										categoryNameById={categoryNameById}
										onToggleDetails={handleToggleDetails}
										onRefreshDetails={(target) => void loadClientDetails(target)}
										onStartEdit={handleStartEdit}
										onCancelEdit={() => setEditingLinkId(null)}
										onSaveEdit={handleSaveEdit}
										onRequestRevoke={setLinkToRevoke}
										onCreateRequestForClient={onCreateRequestForClient}
									/>
								);
							})}
						</ul>
					)}
				</>
			)}

			<ConfirmModal
				isOpen={linkToRevoke != null}
				title={
					linkToRevoke?.status === 'PENDING'
						? 'Anulować zaproszenie?'
						: 'Odpiąć podopiecznego?'
				}
				description={
					linkToRevoke
						? linkToRevoke.status === 'PENDING'
							? `Czy na pewno chcesz anulować zaproszenie dla ${formatClientName(linkToRevoke.client)}? Link wysłany SMS-em przestanie działać.`
							: `Czy na pewno chcesz odpiąć ${formatClientName(linkToRevoke.client)} od swojego konta? Wycofa to zgodę na reprezentację i usunie podopiecznego z listy wyboru w formularzu zleceń.`
						: undefined
				}
				confirmLabel={
					isRevoking
						? 'Zapisywanie...'
						: linkToRevoke?.status === 'PENDING'
							? 'Tak, anuluj zaproszenie'
							: 'Tak, odepnij podopiecznego'
				}
				tone="danger"
				isSubmitting={isRevoking}
				onConfirm={handleConfirmRevoke}
				onCancel={() => setLinkToRevoke(null)}
			/>
		</div>
	);
}

export default CaregiverClientsPanel;
