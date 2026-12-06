import { useState } from 'react';
import type {
	CaregiverClientInput,
	CaregiverClientLink,
	CaregiverLinkStatus,
	UpdateCaregiverClientInput,
} from '../../api/generated/caregivers-model';
import type { City } from '../../api/generated/dictionaries-model';
import { useCaregiverClients } from '../../hooks/useCaregiverClients';
import { useListCities } from '../../hooks/useDictionaries';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	CAREGIVER_LINK_STATUSES,
	CAREGIVER_LINK_STATUS_LABELS,
	CAREGIVER_LINK_STATUS_TONES,
	formatClientAddress,
	formatClientName,
	formatDateTime,
} from '../../utils/serviceRequests';
import CaregiverClientCard from '../cards/CaregiverClientCard';
import ConfirmModal from '../common/ConfirmModal';
import CaregiverClientForm from '../forms/CaregiverClientForm';
import './CaregiverClientsPanel.css';
import './RolePanel.css';

interface CaregiverClientsPanelProps {
	initialCities?: City[];
	onCreateRequestForClient?: (clientId: number) => void;
}

const LOAD_ERROR_MESSAGE = 'Nie udało się pobrać listy podopiecznych. Spróbuj ponownie.';

function CaregiverClientsPanel({
	initialCities,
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
	const [selectedLink, setSelectedLink] = useState<CaregiverClientLink | null>(null);
	const [isLoadingDetail, setIsLoadingDetail] = useState(false);
	const [linkToRevoke, setLinkToRevoke] = useState<CaregiverClientLink | null>(null);
	const [isRevoking, setIsRevoking] = useState(false);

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

	const handleInspectClient = async (linkId: number) => {
		setActionFeedback(null);
		setIsLoadingDetail(true);
		try {
			const fresh = await refreshClient(linkId);
			setSelectedLink(fresh);
		} catch (err) {
			setActionFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setIsLoadingDetail(false);
		}
	};

	const handleStartEdit = (linkId: number) => {
		setIsAddOpen(false);
		setActionFeedback(null);
		setEditingLinkId(linkId);
	};

	const handleSaveEdit = async (linkId: number, payload: UpdateCaregiverClientInput) => {
		const updated = await editClient(linkId, payload);
		setEditingLinkId(null);
		if (selectedLink?.id === updated.id) {
			setSelectedLink(updated);
		}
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
			if (selectedLink?.id === revoked.id) {
				setSelectedLink(revoked);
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

			{selectedLink && (
				<section
					className="role-detail-panel"
					aria-label={`Szczegóły podopiecznego ${formatClientName(selectedLink.client)}`}
				>
					<div className="role-detail-header">
						<div className="cc-card-title-group">
							<span className="client-request-id">
								Powiązanie #{selectedLink.id} • Profil podopiecznego #
								{selectedLink.clientId}
							</span>
							<h3 className="cc-card-name">
								{formatClientName(selectedLink.client)}
							</h3>
							<a href={`tel:${selectedLink.client.phone}`} className="cc-card-phone">
								{selectedLink.client.phone}
							</a>
						</div>
						<div className="role-card-badge-group">
							<span
								className={`client-status-badge client-status-badge-${CAREGIVER_LINK_STATUS_TONES[selectedLink.status]}`}
							>
								{CAREGIVER_LINK_STATUS_LABELS[selectedLink.status]}
							</span>
							<button
								type="button"
								className="cc-btn cc-btn-secondary"
								onClick={() => setSelectedLink(null)}
							>
								Zamknij szczegóły
							</button>
						</div>
					</div>

					<dl className="client-request-meta">
						<div className="client-request-meta-item cc-meta-full">
							<dt>Adres:</dt>
							<dd>
								{formatClientAddress(
									selectedLink.client,
									locationByDistrictId.get(selectedLink.client.districtId)
								)}
							</dd>
						</div>
						<div className="client-request-meta-item">
							<dt>Konto w aplikacji:</dt>
							<dd>
								{selectedLink.client.hasAccount
									? 'Tak'
									: 'Nie (obsługa przez SMS)'}
							</dd>
						</div>
						<div className="client-request-meta-item">
							<dt>Data zaproszenia:</dt>
							<dd>{formatDateTime(selectedLink.createdAt)}</dd>
						</div>
						{selectedLink.decidedAt && (
							<div className="client-request-meta-item">
								<dt>
									{selectedLink.status === 'REJECTED'
										? 'Data odrzucenia:'
										: 'Data potwierdzenia:'}
								</dt>
								<dd>{formatDateTime(selectedLink.decidedAt)}</dd>
							</div>
						)}
						{selectedLink.revokedAt && (
							<div className="client-request-meta-item">
								<dt>Data odwołania:</dt>
								<dd>{formatDateTime(selectedLink.revokedAt)}</dd>
							</div>
						)}
					</dl>

					<div className="role-card-actions">
						<button
							type="button"
							className="cc-btn cc-btn-secondary"
							disabled={isLoadingDetail}
							onClick={() => void handleInspectClient(selectedLink.id)}
						>
							{isLoadingDetail ? 'Odświeżanie...' : 'Odśwież szczegóły'}
						</button>
						{selectedLink.status === 'ACTIVE' && onCreateRequestForClient && (
							<button
								type="button"
								className="cc-btn cc-btn-primary"
								onClick={() => onCreateRequestForClient(selectedLink.clientId)}
							>
								Złóż zlecenie
							</button>
						)}
					</div>
				</section>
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
							{filteredLinks.map((link) => (
								<CaregiverClientCard
									key={link.id}
									link={link}
									cities={cities}
									location={locationByDistrictId.get(link.client.districtId)}
									isEditing={editingLinkId === link.id}
									isInspecting={isLoadingDetail}
									onInspect={(linkId) => void handleInspectClient(linkId)}
									onStartEdit={handleStartEdit}
									onCancelEdit={() => setEditingLinkId(null)}
									onSaveEdit={handleSaveEdit}
									onRequestRevoke={setLinkToRevoke}
									onCreateRequestForClient={onCreateRequestForClient}
								/>
							))}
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
