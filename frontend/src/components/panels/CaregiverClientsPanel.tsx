import { useState, useEffect, useMemo } from 'react';
import type { FormEvent } from 'react';
import { getCsrfToken } from '../../api/csrf';
import {
	listMyClients,
	requestCaregiverLink,
	revokeMyClientLink,
	updateMyClient,
} from '../../api/generated/caregivers';
import type {
	CaregiverClientInput,
	CaregiverClientLink,
	CaregiverLinkStatus,
	UpdateCaregiverClientInput,
} from '../../api/generated/caregivers-model';
import { listCities } from '../../api/generated/dictionaries';
import type { City } from '../../api/generated/dictionaries-model';
import {
	CAREGIVER_LINK_STATUSES,
	CAREGIVER_LINK_STATUS_LABELS,
	CAREGIVER_LINK_STATUS_TONES,
	CLIENT_PHONE_PATTERN,
	POSTAL_CODE_PATTERN,
	findCityIdByDistrictId,
	formatClientAddress,
	formatClientName,
	formatDateTime,
} from '../../utils/serviceRequests';
import ConfirmModal from '../common/ConfirmModal';
import './CaregiverClientsPanel.css';

interface CaregiverClientsPanelProps {
	initialCities?: City[];
	onCreateRequestForClient?: (clientId: number) => void;
}

interface ClientFormValues {
	firstName: string;
	lastName: string;
	phone: string;
	cityId: string;
	districtId: string;
	street: string;
	houseNumber: string;
	apartmentNumber: string;
	postalCode: string;
}

const LOAD_ERROR_MESSAGE = 'Nie udało się pobrać listy podopiecznych. Spróbuj ponownie.';
const SERVER_CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';

const STATUS_SORT_ORDER: Record<CaregiverLinkStatus, number> = {
	ACTIVE: 0,
	PENDING: 1,
	REJECTED: 2,
	REVOKED: 3,
};

function createEmptyFormValues(defaultCityId: string): ClientFormValues {
	return {
		firstName: '',
		lastName: '',
		phone: '',
		cityId: defaultCityId,
		districtId: '',
		street: '',
		houseNumber: '',
		apartmentNumber: '',
		postalCode: '',
	};
}

function validateClientFormValues(
	values: ClientFormValues,
	options: { requirePhone: boolean }
): string | null {
	if (!values.firstName.trim()) {
		return 'Podaj imię podopiecznego';
	}
	if (!values.lastName.trim()) {
		return 'Podaj nazwisko podopiecznego';
	}
	if (options.requirePhone) {
		const normalizedPhone = values.phone.replace(/\s+/g, '');
		if (!CLIENT_PHONE_PATTERN.test(normalizedPhone)) {
			return 'Podaj poprawny numer telefonu (9 cyfr, opcjonalnie z +48)';
		}
	}
	if (!values.districtId) {
		return 'Wybierz dzielnicę';
	}
	if (!values.street.trim()) {
		return 'Podaj ulicę';
	}
	if (!values.houseNumber.trim()) {
		return 'Podaj numer domu';
	}
	if (!POSTAL_CODE_PATTERN.test(values.postalCode.trim())) {
		return 'Podaj kod pocztowy w formacie XX-XXX';
	}
	return null;
}

function extractApiError(data: unknown, fallback: string): string {
	if (data && typeof data === 'object') {
		const record = data as {
			message?: string;
			errors?: { message?: string }[];
		};
		const firstFieldError = record.errors?.[0]?.message;
		if (firstFieldError) {
			return firstFieldError;
		}
		if (record.message) {
			return record.message;
		}
	}
	return fallback;
}

function sortLinks(links: readonly CaregiverClientLink[]): CaregiverClientLink[] {
	return [...links].sort(
		(a, b) => STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status]
	);
}

function CaregiverClientsPanel({
	initialCities,
	onCreateRequestForClient,
}: CaregiverClientsPanelProps) {
	const [links, setLinks] = useState<CaregiverClientLink[]>([]);
	const [fetchedCities, setFetchedCities] = useState<City[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [reloadKey, setReloadKey] = useState(0);

	const [statusFilter, setStatusFilter] = useState<'ALL' | CaregiverLinkStatus>('ALL');
	const [actionFeedback, setActionFeedback] = useState<{
		tone: 'success' | 'error';
		message: string;
	} | null>(null);

	const [isAddOpen, setIsAddOpen] = useState(false);
	const [addForm, setAddForm] = useState<ClientFormValues>(() => createEmptyFormValues(''));
	const [addError, setAddError] = useState<string | null>(null);
	const [isAdding, setIsAdding] = useState(false);

	const [editingLinkId, setEditingLinkId] = useState<number | null>(null);
	const [editForm, setEditForm] = useState<ClientFormValues>(() => createEmptyFormValues(''));
	const [editError, setEditError] = useState<string | null>(null);
	const [isUpdating, setIsUpdating] = useState(false);

	const [linkToRevoke, setLinkToRevoke] = useState<CaregiverClientLink | null>(null);
	const [isRevoking, setIsRevoking] = useState(false);

	const hasInitialCities = Boolean(initialCities && initialCities.length > 0);
	const cities = useMemo(
		() => (hasInitialCities && initialCities ? initialCities : fetchedCities),
		[hasInitialCities, initialCities, fetchedCities]
	);
	const defaultCityId = cities.length === 1 ? String(cities[0].id) : '';

	useEffect(() => {
		let cancelled = false;

		const citiesPromise = hasInitialCities
			? Promise.resolve(null)
			: listCities().catch(() => null);

		void Promise.all([listMyClients(), citiesPromise])
			.then(([clientsRes, citiesRes]) => {
				if (cancelled) {
					return;
				}
				if (citiesRes && citiesRes.status === 200) {
					setFetchedCities(citiesRes.data.data);
				}
				if (clientsRes.status === 200) {
					setLinks(clientsRes.data.data);
				} else {
					setLoadError(LOAD_ERROR_MESSAGE);
				}
			})
			.catch(() => {
				if (!cancelled) {
					setLoadError(LOAD_ERROR_MESSAGE);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setIsLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [reloadKey, hasInitialCities]);

	const locationByDistrictId = useMemo(() => {
		const map = new Map<number, string>();
		for (const city of cities) {
			for (const district of city.districts) {
				map.set(district.id, `${city.name}, ${district.name}`);
			}
		}
		return map;
	}, [cities]);

	const handleReload = () => {
		setIsLoading(true);
		setLoadError(null);
		setReloadKey((prev) => prev + 1);
	};

	const handleToggleAddForm = () => {
		if (isAddOpen) {
			setIsAddOpen(false);
			setAddError(null);
			return;
		}
		setEditingLinkId(null);
		setEditError(null);
		setAddError(null);
		setActionFeedback(null);
		setAddForm(createEmptyFormValues(defaultCityId));
		setIsAddOpen(true);
	};

	const handleAddCityChange = (nextCityId: string) => {
		setAddForm((prev) => ({
			...prev,
			cityId: nextCityId,
			districtId: '',
		}));
	};

	const handleAddSubmit = async (event: FormEvent) => {
		event.preventDefault();
		setAddError(null);
		setActionFeedback(null);

		const effectiveCityId = addForm.cityId || defaultCityId;
		const valuesToValidate: ClientFormValues = {
			...addForm,
			cityId: effectiveCityId,
		};

		const validationError = validateClientFormValues(valuesToValidate, { requirePhone: true });
		if (validationError) {
			setAddError(validationError);
			return;
		}

		const trimmedApartment = addForm.apartmentNumber.trim();
		const payload: CaregiverClientInput = {
			firstName: addForm.firstName.trim(),
			lastName: addForm.lastName.trim(),
			phone: addForm.phone.replace(/\s+/g, ''),
			street: addForm.street.trim(),
			houseNumber: addForm.houseNumber.trim(),
			postalCode: addForm.postalCode.trim(),
			districtId: Number(addForm.districtId),
			...(trimmedApartment ? { apartmentNumber: trimmedApartment } : {}),
		};

		const csrfToken = getCsrfToken();
		const headers: Record<string, string> = csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};

		setIsAdding(true);
		try {
			const response = await requestCaregiverLink(payload, { headers });
			if (response.status === 201) {
				const createdLink = response.data;
				setLinks((prev) => [createdLink, ...prev]);
				setIsAddOpen(false);
				setAddForm(createEmptyFormValues(defaultCityId));
				setActionFeedback({
					tone: 'success',
					message: `Zaproszenie dla ${formatClientName(createdLink.client)} zostało wysłane. Senior otrzyma SMS z linkiem do potwierdzenia powiązania.`,
				});
			} else if (response.status >= 500) {
				setAddError(SERVER_CONNECTION_ERROR);
			} else {
				setAddError(
					extractApiError(response.data, 'Nie udało się wysłać zaproszenia dla podopiecznego.')
				);
			}
		} catch {
			setAddError(SERVER_CONNECTION_ERROR);
		} finally {
			setIsAdding(false);
		}
	};

	const handleStartEdit = (link: CaregiverClientLink) => {
		setIsAddOpen(false);
		setAddError(null);
		setEditError(null);
		setActionFeedback(null);
		const detectedCityId =
			findCityIdByDistrictId(cities, link.client.districtId) || defaultCityId;
		setEditingLinkId(link.id);
		setEditForm({
			firstName: link.client.firstName,
			lastName: link.client.lastName,
			phone: link.client.phone,
			cityId: detectedCityId,
			districtId: String(link.client.districtId),
			street: link.client.street,
			houseNumber: link.client.houseNumber,
			apartmentNumber: link.client.apartmentNumber ?? '',
			postalCode: link.client.postalCode,
		});
	};

	const handleCancelEdit = () => {
		setEditingLinkId(null);
		setEditError(null);
	};

	const handleEditCityChange = (nextCityId: string) => {
		setEditForm((prev) => ({
			...prev,
			cityId: nextCityId,
			districtId: '',
		}));
	};

	const handleEditSubmit = async (event: FormEvent, linkId: number) => {
		event.preventDefault();
		setEditError(null);
		setActionFeedback(null);

		const validationError = validateClientFormValues(editForm, { requirePhone: false });
		if (validationError) {
			setEditError(validationError);
			return;
		}

		const trimmedApartment = editForm.apartmentNumber.trim();
		const payload: UpdateCaregiverClientInput = {
			firstName: editForm.firstName.trim(),
			lastName: editForm.lastName.trim(),
			street: editForm.street.trim(),
			houseNumber: editForm.houseNumber.trim(),
			postalCode: editForm.postalCode.trim(),
			districtId: Number(editForm.districtId),
			...(trimmedApartment ? { apartmentNumber: trimmedApartment } : {}),
		};

		const csrfToken = getCsrfToken();
		const headers: Record<string, string> = csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};

		setIsUpdating(true);
		try {
			const response = await updateMyClient(linkId, payload, { headers });
			if (response.status === 200) {
				const updatedLink = response.data;
				setLinks((prev) =>
					prev.map((item) => (item.id === updatedLink.id ? updatedLink : item))
				);
				setEditingLinkId(null);
				setActionFeedback({
					tone: 'success',
					message: `Zapisano zaktualizowane dane podopiecznego ${formatClientName(updatedLink.client)}.`,
				});
			} else if (response.status >= 500) {
				setEditError(SERVER_CONNECTION_ERROR);
			} else {
				setEditError(
					extractApiError(response.data, 'Nie udało się zapisać zmian danych podopiecznego.')
				);
			}
		} catch {
			setEditError(SERVER_CONNECTION_ERROR);
		} finally {
			setIsUpdating(false);
		}
	};

	const handleConfirmRevoke = async () => {
		if (!linkToRevoke) {
			return;
		}
		setActionFeedback(null);

		const csrfToken = getCsrfToken();
		const headers: Record<string, string> = csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};

		setIsRevoking(true);
		try {
			const response = await revokeMyClientLink(linkToRevoke.id, { headers });
			if (response.status === 200) {
				const revokedLink = response.data;
				setLinks((prev) =>
					prev.map((item) => (item.id === revokedLink.id ? revokedLink : item))
				);
				if (editingLinkId === revokedLink.id) {
					setEditingLinkId(null);
				}
				const clientName = formatClientName(revokedLink.client);
				setActionFeedback({
					tone: 'success',
					message:
						linkToRevoke.status === 'PENDING'
							? `Zaproszenie dla ${clientName} zostało anulowane.`
							: `Podopieczny ${clientName} został odpięty od Twojego konta.`,
				});
				setLinkToRevoke(null);
			} else if (response.status >= 500) {
				setActionFeedback({ tone: 'error', message: SERVER_CONNECTION_ERROR });
				setLinkToRevoke(null);
			} else {
				setActionFeedback({
					tone: 'error',
					message: extractApiError(
						response.data,
						'Nie udało się odwołać powiązania z podopiecznym.'
					),
				});
				setLinkToRevoke(null);
			}
		} catch {
			setActionFeedback({ tone: 'error', message: SERVER_CONNECTION_ERROR });
			setLinkToRevoke(null);
		} finally {
			setIsRevoking(false);
		}
	};

	const addEffectiveCityId = addForm.cityId || defaultCityId;
	const addDistricts =
		cities.find((city) => String(city.id) === addEffectiveCityId)?.districts ?? [];

	const editDistricts =
		cities.find((city) => String(city.id) === editForm.cityId)?.districts ?? [];

	const sortedLinks = useMemo(() => sortLinks(links), [links]);
	const filteredLinks = useMemo(() => {
		if (statusFilter === 'ALL') {
			return sortedLinks;
		}
		return sortedLinks.filter((link) => link.status === statusFilter);
	}, [sortedLinks, statusFilter]);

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
					<button
						type="button"
						className="client-primary-btn client-header-new-btn"
						onClick={handleToggleAddForm}
					>
						{isAddOpen ? 'Ukryj formularz' : 'Dodaj podopiecznego'}
					</button>
					{!isLoading && (
						<button type="button" className="client-refresh-btn" onClick={handleReload}>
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
				<form
					className="cc-form-card"
					onSubmit={handleAddSubmit}
					aria-label="Formularz dodawania podopiecznego"
				>
					<h3 className="cc-form-title">Nowy podopieczny</h3>
					<p className="cc-form-hint">
						Wpisz dane seniora. Na podany numer telefonu wyślemy jednorazowy link SMS do
						potwierdzenia zgody na reprezentację.
					</p>

					{addError && (
						<p className="cc-form-error" role="alert">
							{addError}
						</p>
					)}

					<div className="sr-grid-2">
						<div className="sr-field">
							<label className="sr-label" htmlFor="cc-add-firstName">
								Imię:
							</label>
							<input
								className="sr-input"
								id="cc-add-firstName"
								type="text"
								value={addForm.firstName}
								onChange={(e) =>
									setAddForm((prev) => ({ ...prev, firstName: e.target.value }))
								}
							/>
						</div>

						<div className="sr-field">
							<label className="sr-label" htmlFor="cc-add-lastName">
								Nazwisko:
							</label>
							<input
								className="sr-input"
								id="cc-add-lastName"
								type="text"
								value={addForm.lastName}
								onChange={(e) =>
									setAddForm((prev) => ({ ...prev, lastName: e.target.value }))
								}
							/>
						</div>
					</div>

					<div className="sr-field">
						<label className="sr-label" htmlFor="cc-add-phone">
							Nr telefonu podopiecznego:
						</label>
						<input
							className="sr-input"
							id="cc-add-phone"
							type="tel"
							value={addForm.phone}
							onChange={(e) =>
								setAddForm((prev) => ({ ...prev, phone: e.target.value }))
							}
							placeholder="+48600123456"
						/>
					</div>

					<div className="sr-grid-2">
						<div className="sr-field">
							<label className="sr-label" htmlFor="cc-add-city">
								Miasto:
							</label>
							<select
								className="sr-input"
								id="cc-add-city"
								value={addEffectiveCityId}
								onChange={(e) => handleAddCityChange(e.target.value)}
							>
								<option value="">-- Wybierz miasto --</option>
								{cities.map((city) => (
									<option key={city.id} value={String(city.id)}>
										{city.name}
									</option>
								))}
							</select>
						</div>

						<div className="sr-field">
							<label className="sr-label" htmlFor="cc-add-district">
								Dzielnica:
							</label>
							<select
								className="sr-input"
								id="cc-add-district"
								value={addForm.districtId}
								onChange={(e) =>
									setAddForm((prev) => ({ ...prev, districtId: e.target.value }))
								}
								disabled={addDistricts.length === 0}
							>
								<option value="">-- Wybierz dzielnicę --</option>
								{addDistricts.map((district) => (
									<option key={district.id} value={String(district.id)}>
										{district.name}
									</option>
								))}
							</select>
						</div>
					</div>

					<div className="sr-field">
						<label className="sr-label" htmlFor="cc-add-street">
							Ulica:
						</label>
						<input
							className="sr-input"
							id="cc-add-street"
							type="text"
							value={addForm.street}
							onChange={(e) =>
								setAddForm((prev) => ({ ...prev, street: e.target.value }))
							}
							placeholder="ul. Lipowa"
						/>
					</div>

					<div className="sr-grid-3">
						<div className="sr-field">
							<label className="sr-label" htmlFor="cc-add-houseNumber">
								Nr domu:
							</label>
							<input
								className="sr-input"
								id="cc-add-houseNumber"
								type="text"
								value={addForm.houseNumber}
								onChange={(e) =>
									setAddForm((prev) => ({ ...prev, houseNumber: e.target.value }))
								}
							/>
						</div>

						<div className="sr-field">
							<label className="sr-label" htmlFor="cc-add-apartmentNumber">
								Nr mieszkania:
							</label>
							<input
								className="sr-input"
								id="cc-add-apartmentNumber"
								type="text"
								value={addForm.apartmentNumber}
								onChange={(e) =>
									setAddForm((prev) => ({
										...prev,
										apartmentNumber: e.target.value,
									}))
								}
								placeholder="opcjonalnie"
							/>
						</div>

						<div className="sr-field">
							<label className="sr-label" htmlFor="cc-add-postalCode">
								Kod pocztowy:
							</label>
							<input
								className="sr-input"
								id="cc-add-postalCode"
								type="text"
								value={addForm.postalCode}
								onChange={(e) =>
									setAddForm((prev) => ({ ...prev, postalCode: e.target.value }))
								}
								placeholder="00-001"
							/>
						</div>
					</div>

					<div className="cc-form-actions">
						<button
							type="button"
							className="cc-btn cc-btn-secondary"
							onClick={handleToggleAddForm}
							disabled={isAdding}
						>
							Anuluj
						</button>
						<button
							type="submit"
							className="cc-btn cc-btn-primary"
							disabled={isAdding}
						>
							{isAdding ? 'Wysyłanie zaproszenia...' : 'Wyślij zaproszenie'}
						</button>
					</div>
				</form>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie listy podopiecznych...</p>}

			{!isLoading && loadError && (
				<div className="client-panel-error" role="alert">
					<p>{loadError}</p>
					<button type="button" className="client-action-btn" onClick={handleReload}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !loadError && links.length === 0 && (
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

			{!isLoading && !loadError && links.length > 0 && (
				<>
					{links.length > 1 && (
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
								const statusLabel = CAREGIVER_LINK_STATUS_LABELS[link.status];
								const statusTone = CAREGIVER_LINK_STATUS_TONES[link.status];
								const location = locationByDistrictId.get(link.client.districtId);
								const fullAddress = formatClientAddress(link.client, location);
								const isEditing = editingLinkId === link.id;
								const isHistorical =
									link.status === 'REJECTED' || link.status === 'REVOKED';

								return (
									<li
										key={link.id}
										className={`cc-card cc-card-${link.status.toLowerCase()}${isHistorical ? ' cc-card-muted' : ''}`}
									>
										<div className="cc-card-top">
											<div className="cc-card-title-group">
												<h3 className="cc-card-name">
													{formatClientName(link.client)}
												</h3>
												<a
													href={`tel:${link.client.phone}`}
													className="cc-card-phone"
												>
													{link.client.phone}
												</a>
											</div>
											<span
												className={`client-status-badge client-status-badge-${statusTone}`}
											>
												{statusLabel}
											</span>
										</div>

										{isEditing ? (
											<form
												className="cc-edit-form"
												onSubmit={(event) => handleEditSubmit(event, link.id)}
												aria-label={`Edycja danych podopiecznego ${formatClientName(link.client)}`}
											>
												{editError && (
													<p className="cc-form-error" role="alert">
														{editError}
													</p>
												)}

												<p className="cc-phone-readonly-note">
													Numer telefonu (<strong>{link.client.phone}</strong>) nie
													może zostać zmieniony w istniejącym powiązaniu.
												</p>

												<div className="sr-grid-2">
													<div className="sr-field">
														<label
															className="sr-label"
															htmlFor={`cc-edit-firstName-${link.id}`}
														>
															Imię:
														</label>
														<input
															className="sr-input"
															id={`cc-edit-firstName-${link.id}`}
															type="text"
															value={editForm.firstName}
															onChange={(e) =>
																setEditForm((prev) => ({
																	...prev,
																	firstName: e.target.value,
																}))
															}
														/>
													</div>

													<div className="sr-field">
														<label
															className="sr-label"
															htmlFor={`cc-edit-lastName-${link.id}`}
														>
															Nazwisko:
														</label>
														<input
															className="sr-input"
															id={`cc-edit-lastName-${link.id}`}
															type="text"
															value={editForm.lastName}
															onChange={(e) =>
																setEditForm((prev) => ({
																	...prev,
																	lastName: e.target.value,
																}))
															}
														/>
													</div>
												</div>

												<div className="sr-grid-2">
													<div className="sr-field">
														<label
															className="sr-label"
															htmlFor={`cc-edit-city-${link.id}`}
														>
															Miasto:
														</label>
														<select
															className="sr-input"
															id={`cc-edit-city-${link.id}`}
															value={editForm.cityId}
															onChange={(e) =>
																handleEditCityChange(e.target.value)
															}
														>
															<option value="">-- Wybierz miasto --</option>
															{cities.map((city) => (
																<option key={city.id} value={String(city.id)}>
																	{city.name}
																</option>
															))}
														</select>
													</div>

													<div className="sr-field">
														<label
															className="sr-label"
															htmlFor={`cc-edit-district-${link.id}`}
														>
															Dzielnica:
														</label>
														<select
															className="sr-input"
															id={`cc-edit-district-${link.id}`}
															value={editForm.districtId}
															onChange={(e) =>
																setEditForm((prev) => ({
																	...prev,
																	districtId: e.target.value,
																}))
															}
															disabled={editDistricts.length === 0}
														>
															<option value="">-- Wybierz dzielnicę --</option>
															{editDistricts.map((district) => (
																<option
																	key={district.id}
																	value={String(district.id)}
																>
																	{district.name}
																</option>
															))}
														</select>
													</div>
												</div>

												<div className="sr-field">
													<label
														className="sr-label"
														htmlFor={`cc-edit-street-${link.id}`}
													>
														Ulica:
													</label>
													<input
														className="sr-input"
														id={`cc-edit-street-${link.id}`}
														type="text"
														value={editForm.street}
														onChange={(e) =>
															setEditForm((prev) => ({
																...prev,
																street: e.target.value,
															}))
														}
													/>
												</div>

												<div className="sr-grid-3">
													<div className="sr-field">
														<label
															className="sr-label"
															htmlFor={`cc-edit-houseNumber-${link.id}`}
														>
															Nr domu:
														</label>
														<input
															className="sr-input"
															id={`cc-edit-houseNumber-${link.id}`}
															type="text"
															value={editForm.houseNumber}
															onChange={(e) =>
																setEditForm((prev) => ({
																	...prev,
																	houseNumber: e.target.value,
																}))
															}
														/>
													</div>

													<div className="sr-field">
														<label
															className="sr-label"
															htmlFor={`cc-edit-apartmentNumber-${link.id}`}
														>
															Nr mieszkania:
														</label>
														<input
															className="sr-input"
															id={`cc-edit-apartmentNumber-${link.id}`}
															type="text"
															value={editForm.apartmentNumber}
															onChange={(e) =>
																setEditForm((prev) => ({
																	...prev,
																	apartmentNumber: e.target.value,
																}))
															}
															placeholder="opcjonalnie"
														/>
													</div>

													<div className="sr-field">
														<label
															className="sr-label"
															htmlFor={`cc-edit-postalCode-${link.id}`}
														>
															Kod pocztowy:
														</label>
														<input
															className="sr-input"
															id={`cc-edit-postalCode-${link.id}`}
															type="text"
															value={editForm.postalCode}
															onChange={(e) =>
																setEditForm((prev) => ({
																	...prev,
																	postalCode: e.target.value,
																}))
															}
														/>
													</div>
												</div>

												<div className="cc-form-actions">
													<button
														type="button"
														className="cc-btn cc-btn-secondary"
														onClick={handleCancelEdit}
														disabled={isUpdating}
													>
														Anuluj
													</button>
													<button
														type="submit"
														className="cc-btn cc-btn-primary"
														disabled={isUpdating}
													>
														{isUpdating ? 'Zapisywanie...' : 'Zapisz zmiany'}
													</button>
												</div>
											</form>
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
															{link.client.hasAccount
																? 'Tak'
																: 'Nie (obsługa przez SMS)'}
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
														Oczekuje na potwierdzenie przez seniora (link wysłany
														SMS-em). Po akceptacji będzie można wybierać go z listy w
														formularzu zlecenia.
													</p>
												)}

												{(link.status === 'ACTIVE' || link.status === 'PENDING') && (
													<div className="cc-card-actions">
														{link.status === 'ACTIVE' && (
															<>
																{onCreateRequestForClient && (
																	<button
																		type="button"
																		className="cc-btn cc-btn-primary"
																		onClick={() =>
																			onCreateRequestForClient(link.clientId)
																		}
																	>
																		Złóż zlecenie
																	</button>
																)}
																<button
																	type="button"
																	className="cc-btn cc-btn-secondary"
																	onClick={() => handleStartEdit(link)}
																>
																	Edytuj dane
																</button>
																<button
																	type="button"
																	className="cc-btn cc-btn-danger"
																	onClick={() => setLinkToRevoke(link)}
																>
																	Odepnij podopiecznego
																</button>
															</>
														)}
														{link.status === 'PENDING' && (
															<button
																type="button"
																className="cc-btn cc-btn-danger"
																onClick={() => setLinkToRevoke(link)}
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
