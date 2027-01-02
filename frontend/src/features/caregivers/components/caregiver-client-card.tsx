import { Link, useInRouterContext } from 'react-router-dom';
import type {
	CaregiverClientLink,
	UpdateCaregiverClientInput,
} from '@/api/generated/caregivers-model';
import type { City } from '@/api/generated/dictionaries-model';
import type { ServiceRequest } from '@/api/generated/service-requests-model';
import { paths } from '@/config/paths';
import { findCityIdByDistrictId } from '@/lib/dictionaries';
import {
	formatClientAddress,
	formatClientName,
	formatDateTime,
} from '@/utils/format';
import {
	CAREGIVER_LINK_STATUS_LABELS,
	CAREGIVER_LINK_STATUS_TONES,
	CLIENT_HISTORY_STATUS_LABELS,
	CLIENT_HISTORY_STATUS_TONES,
} from '../utils/constants';
import { CaregiverClientForm } from './caregiver-client-form';

export interface CaregiverClientCardProps {
	link: CaregiverClientLink;
	cities: readonly City[];
	location?: string;
	isEditing: boolean;
	isExpanded?: boolean;
	isInspecting?: boolean;
	clientRequests?: readonly ServiceRequest[];
	isLoadingRequests?: boolean;
	requestsError?: string | null;
	categoryNameById?: ReadonlyMap<number, string>;
	onToggleDetails?: (link: CaregiverClientLink) => void;
	onRefreshDetails?: (link: CaregiverClientLink) => void;
	onStartEdit: (linkId: number) => void;
	onCancelEdit: () => void;
	onSaveEdit: (linkId: number, payload: UpdateCaregiverClientInput) => Promise<void>;
	onRequestRevoke: (link: CaregiverClientLink) => void;
	onCreateRequestForClient?: (clientId: number) => void;
}

export function CaregiverClientCard({
	link,
	cities,
	location,
	isEditing,
	isExpanded = false,
	isInspecting = false,
	clientRequests,
	isLoadingRequests = false,
	requestsError = null,
	categoryNameById,
	onToggleDetails,
	onRefreshDetails,
	onStartEdit,
	onCancelEdit,
	onSaveEdit,
	onRequestRevoke,
	onCreateRequestForClient,
}: CaregiverClientCardProps) {
	const inRouterContext = useInRouterContext();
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
			className={`cc-card cc-card-${link.status.toLowerCase()}${isHistorical ? ' cc-card-muted' : ''}${isExpanded && !isEditing ? ' cc-card-expanded' : ''}`}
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

					{isExpanded && (
						<section
							className="cc-expanded-details"
							aria-label={`Szczegóły podopiecznego ${clientName}`}
						>
							<div className="cc-expanded-header">
								<span className="client-request-id">
									Powiązanie #{link.id} • Profil podopiecznego #{link.clientId}
								</span>
								{onRefreshDetails && (
									<button
										type="button"
										className="cc-btn cc-btn-secondary"
										disabled={isInspecting || isLoadingRequests}
										onClick={() => onRefreshDetails(link)}
									>
										{isInspecting || isLoadingRequests
											? 'Odświeżanie...'
											: 'Odśwież szczegóły'}
									</button>
								)}
							</div>

							<h4 className="cc-history-heading">Historia zleceń podopiecznego</h4>

							{isLoadingRequests && (
								<p className="client-panel-state">
									Ładowanie historii zleceń podopiecznego...
								</p>
							)}

							{!isLoadingRequests && requestsError && (
								<p className="cc-history-error" role="alert">
									{requestsError}
								</p>
							)}

							{!isLoadingRequests &&
								!requestsError &&
								clientRequests &&
								clientRequests.length === 0 && (
									<p className="cc-history-empty">
										Ten podopieczny nie ma jeszcze żadnych zleceń.
									</p>
								)}

							{!isLoadingRequests &&
								!requestsError &&
								clientRequests &&
								clientRequests.length > 0 && (
									<ul className="cc-history-list">
										{clientRequests.map((req) => {
											const categoryName =
												categoryNameById?.get(req.categoryId) ??
												`Kategoria #${req.categoryId}`;
											const targetPath = paths.app.requestDetails.getHref(
												req.id
											);

											return (
												<li key={req.id} className="cc-history-item">
													<div className="cc-history-item-top">
														<p className="cc-history-item-title">
															Zlecenie #{req.id} • {categoryName}
														</p>
														<span
															className={`client-status-badge client-status-badge-${CLIENT_HISTORY_STATUS_TONES[req.status]}`}
														>
															{CLIENT_HISTORY_STATUS_LABELS[req.status]}
														</span>
													</div>
													<p className="cc-history-description">
														{req.description}
													</p>
													<div className="cc-history-item-footer">
														<span>
															Utworzono: {formatDateTime(req.createdAt)}
														</span>
														{inRouterContext ? (
															<Link
																to={targetPath}
																className="cc-history-link"
															>
																Otwórz zlecenie →
															</Link>
														) : (
															<a
																href={targetPath}
																className="cc-history-link"
															>
																Otwórz zlecenie →
															</a>
														)}
													</div>
												</li>
											);
										})}
									</ul>
								)}
						</section>
					)}

					{(onToggleDetails || link.status === 'ACTIVE' || link.status === 'PENDING') && (
						<div className="cc-card-actions">
							{onToggleDetails && (
								<button
									type="button"
									className="cc-btn cc-btn-secondary"
									disabled={!isExpanded && isInspecting}
									onClick={() => onToggleDetails(link)}
								>
									{isExpanded ? 'Zamknij szczegóły' : 'Szczegóły'}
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
