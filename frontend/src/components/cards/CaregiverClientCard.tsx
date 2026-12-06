import type {
	CaregiverClientLink,
	UpdateCaregiverClientInput,
} from '../../api/generated/caregivers-model';
import type { City } from '../../api/generated/dictionaries-model';
import {
	CAREGIVER_LINK_STATUS_LABELS,
	CAREGIVER_LINK_STATUS_TONES,
	findCityIdByDistrictId,
	formatClientAddress,
	formatClientName,
	formatDateTime,
} from '../../utils/serviceRequests';
import CaregiverClientForm from '../forms/CaregiverClientForm';

interface CaregiverClientCardProps {
	link: CaregiverClientLink;
	cities: readonly City[];
	location?: string;
	isEditing: boolean;
	isInspecting?: boolean;
	onInspect?: (linkId: number) => void;
	onStartEdit: (linkId: number) => void;
	onCancelEdit: () => void;
	onSaveEdit: (linkId: number, payload: UpdateCaregiverClientInput) => Promise<void>;
	onRequestRevoke: (link: CaregiverClientLink) => void;
	onCreateRequestForClient?: (clientId: number) => void;
}

function CaregiverClientCard({
	link,
	cities,
	location,
	isEditing,
	isInspecting = false,
	onInspect,
	onStartEdit,
	onCancelEdit,
	onSaveEdit,
	onRequestRevoke,
	onCreateRequestForClient,
}: CaregiverClientCardProps) {
	const clientName = formatClientName(link.client);
	const statusLabel = CAREGIVER_LINK_STATUS_LABELS[link.status];
	const statusTone = CAREGIVER_LINK_STATUS_TONES[link.status];
	const fullAddress = formatClientAddress(link.client, location);
	const isHistorical = link.status === 'REJECTED' || link.status === 'REVOKED';

	const initialEditValues = {
		firstName: link.client.firstName,
		lastName: link.client.lastName,
		phone: link.client.phone,
		cityId: findCityIdByDistrictId(cities, link.client.districtId),
		districtId: String(link.client.districtId),
		street: link.client.street,
		houseNumber: link.client.houseNumber,
		apartmentNumber: link.client.apartmentNumber ?? '',
		postalCode: link.client.postalCode,
	};

	return (
		<li
			className={`cc-card cc-card-${link.status.toLowerCase()}${isHistorical ? ' cc-card-muted' : ''}`}
		>
			<div className="cc-card-top">
				<div className="cc-card-title-group">
					<h3 className="cc-card-name">{clientName}</h3>
					<a href={`tel:${link.client.phone}`} className="cc-card-phone">
						{link.client.phone}
					</a>
				</div>
				<span className={`client-status-badge client-status-badge-${statusTone}`}>
					{statusLabel}
				</span>
			</div>

			{isEditing ? (
				<CaregiverClientForm
					mode="edit"
					idPrefix={`cc-edit-${link.id}`}
					cities={cities}
					initialValues={initialEditValues}
					readonlyPhone={link.client.phone}
					ariaLabel={`Edycja danych podopiecznego ${clientName}`}
					onSubmit={(payload) => onSaveEdit(link.id, payload)}
					onCancel={onCancelEdit}
				/>
			) : (
				<>
					<dl className="client-request-meta">
						<div className="client-request-meta-item cc-meta-full">
							<dt>Adres:</dt>
							<dd>{fullAddress}</dd>
						</div>
						<div className="client-request-meta-item">
							<dt>Konto w aplikacji:</dt>
							<dd>
								{link.client.hasAccount ? 'Tak' : 'Nie (obsługa przez SMS)'}
							</dd>
						</div>
						<div className="client-request-meta-item">
							<dt>Data zaproszenia:</dt>
							<dd>{formatDateTime(link.createdAt)}</dd>
						</div>
						{link.decidedAt && (
							<div className="client-request-meta-item">
								<dt>
									{link.status === 'REJECTED'
										? 'Data odrzucenia:'
										: 'Data potwierdzenia:'}
								</dt>
								<dd>{formatDateTime(link.decidedAt)}</dd>
							</div>
						)}
						{link.revokedAt && (
							<div className="client-request-meta-item">
								<dt>Data odwołania:</dt>
								<dd>{formatDateTime(link.revokedAt)}</dd>
							</div>
						)}
					</dl>

					{link.status === 'PENDING' && (
						<p className="cc-pending-note">
							Oczekuje na potwierdzenie przez seniora (link wysłany SMS-em). Po
							akceptacji będzie można wybierać go z listy w formularzu zlecenia.
						</p>
					)}

					{(onInspect || link.status === 'ACTIVE' || link.status === 'PENDING') && (
						<div className="cc-card-actions">
							{onInspect && (
								<button
									type="button"
									className="cc-btn cc-btn-secondary"
									disabled={isInspecting}
									onClick={() => onInspect(link.id)}
								>
									Szczegóły
								</button>
							)}
							{link.status === 'ACTIVE' && (
								<>
									{onCreateRequestForClient && (
										<button
											type="button"
											className="cc-btn cc-btn-primary"
											onClick={() => onCreateRequestForClient(link.clientId)}
										>
											Złóż zlecenie
										</button>
									)}
									<button
										type="button"
										className="cc-btn cc-btn-secondary"
										onClick={() => onStartEdit(link.id)}
									>
										Edytuj dane
									</button>
									<button
										type="button"
										className="cc-btn cc-btn-danger"
										onClick={() => onRequestRevoke(link)}
									>
										Odepnij podopiecznego
									</button>
								</>
							)}
							{link.status === 'PENDING' && (
								<button
									type="button"
									className="cc-btn cc-btn-danger"
									onClick={() => onRequestRevoke(link)}
								>
									Anuluj zaproszenie
								</button>
							)}
						</div>
					)}
				</>
			)}
		</li>
	);
}

export default CaregiverClientCard;
