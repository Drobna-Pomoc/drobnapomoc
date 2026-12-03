import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type {
	CreateServiceRequestInput,
	NotifyTarget,
	ServiceRequest,
} from '../../api/generated/service-requests-model';
import { useAuth } from '../../hooks/useAuth';
import { useCaregiverClients } from '../../hooks/useCaregiverClients';
import { useDictionaries } from '../../hooks/useDictionaries';
import { getErrorMessage } from '../../services/apiHelpers';
import { submitServiceRequest } from '../../services/clientRequestsService';
import { validateServiceRequestInput } from '../../utils/validators';
import AddressFields from './AddressFields';
import type { AddressFieldValues } from './AddressFields';
import DateTimePicker from './DateTimePicker';
import LinkedClientSelector from './LinkedClientSelector';
import type { ClientEntryMode } from './LinkedClientSelector';
import ServiceRequestSuccessBanner from './ServiceRequestSuccessBanner';
import './ServiceRequestForm.css';

interface ServiceRequestFormProps {
	showDashboardLinkOnSuccess?: boolean;
	initialSelectedClientId?: number;
	onNavigateToClients?: () => void;
	onCreated?: (request: ServiceRequest) => void;
}

function ServiceRequestForm({
	showDashboardLinkOnSuccess = false,
	initialSelectedClientId,
	onNavigateToClients,
	onCreated,
}: ServiceRequestFormProps) {
	const { user } = useAuth();
	const formRef = useRef<HTMLFormElement>(null);
	const hasCaregiverRole = Boolean(user?.roles.includes('CAREGIVER'));

	const {
		cities,
		categories,
		locationByDistrictId,
		isLoading: isLoadingDictionaries,
		error: dictionariesError,
		errorStatus: dictionariesErrorStatus,
	} = useDictionaries();

	const { links: activeClients, isLoading: isLoadingClients } = useCaregiverClients({
		status: 'ACTIVE',
		enabled: hasCaregiverRole,
	});

	const [clientMode, setClientMode] = useState<ClientEntryMode>(() =>
		initialSelectedClientId != null && hasCaregiverRole ? 'caregiver_client' : 'manual'
	);
	const [selectedClientIdInput, setSelectedClientIdInput] = useState<string>(() =>
		initialSelectedClientId != null ? String(initialSelectedClientId) : ''
	);

	const [categoryId, setCategoryId] = useState('');
	const [description, setDescription] = useState('');
	const [firstNameInput, setFirstNameInput] = useState<string | null>(null);
	const [lastNameInput, setLastNameInput] = useState<string | null>(null);
	const [phoneInput, setPhoneInput] = useState<string | null>(null);
	const [cityIdInput, setCityIdInput] = useState<string | null>(null);
	const [districtId, setDistrictId] = useState('');
	const [street, setStreet] = useState('');
	const [houseNumber, setHouseNumber] = useState('');
	const [apartmentNumber, setApartmentNumber] = useState('');
	const [postalCode, setPostalCode] = useState('');
	const [preferredFrom, setPreferredFrom] = useState('');
	const [preferredTo, setPreferredTo] = useState('');
	const [notifyTargetOverride, setNotifyTargetOverride] = useState<NotifyTarget | null>(null);

	const [error, setError] = useState<string | null>(null);
	const [createdRequest, setCreatedRequest] = useState<ServiceRequest | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const effectiveClientMode: ClientEntryMode = hasCaregiverRole ? clientMode : 'manual';
	const useLinkedClient = effectiveClientMode === 'caregiver_client';

	const effectiveSelectedClientId = useMemo(() => {
		if (!useLinkedClient) {
			return '';
		}
		if (
			selectedClientIdInput &&
			activeClients.some((link) => String(link.clientId) === selectedClientIdInput)
		) {
			return selectedClientIdInput;
		}
		return activeClients.length === 1 ? String(activeClients[0].clientId) : '';
	}, [useLinkedClient, selectedClientIdInput, activeClients]);

	const selectedClientLink = useMemo(
		() =>
			useLinkedClient
				? (activeClients.find(
						(link) => String(link.clientId) === effectiveSelectedClientId
					) ?? null)
				: null,
		[useLinkedClient, activeClients, effectiveSelectedClientId]
	);

	const defaultNotifyTarget: NotifyTarget =
		useLinkedClient || (user?.roles.includes('CAREGIVER') && !user.roles.includes('CLIENT'))
			? 'CAREGIVER'
			: 'CLIENT';

	const firstName = firstNameInput ?? user?.firstName ?? '';
	const lastName = lastNameInput ?? user?.lastName ?? '';
	const phone = phoneInput ?? user?.phone ?? '';
	const cityId = cityIdInput ?? (cities.length === 1 ? String(cities[0].id) : '');
	const notifyTarget: NotifyTarget = user
		? (notifyTargetOverride ?? defaultNotifyTarget)
		: 'CLIENT';

	const scrollToFormTop = () => {
		formRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
	};

	const handleAddressChange = (patch: Partial<AddressFieldValues>) => {
		if (patch.cityId !== undefined) setCityIdInput(patch.cityId);
		if (patch.districtId !== undefined) setDistrictId(patch.districtId);
		if (patch.street !== undefined) setStreet(patch.street);
		if (patch.houseNumber !== undefined) setHouseNumber(patch.houseNumber);
		if (patch.apartmentNumber !== undefined) setApartmentNumber(patch.apartmentNumber);
		if (patch.postalCode !== undefined) setPostalCode(patch.postalCode);
	};

	const handleModeChange = (nextMode: ClientEntryMode) => {
		setClientMode(nextMode);
		setNotifyTargetOverride(null);
		setError(null);
	};

	const resetRequestFields = () => {
		setCategoryId('');
		setDescription('');
		setStreet('');
		setHouseNumber('');
		setApartmentNumber('');
		setPostalCode('');
		setDistrictId('');
		setPreferredFrom('');
		setPreferredTo('');
	};

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setError(null);
		setCreatedRequest(null);

		const validationError = validateServiceRequestInput({
			useLinkedClient,
			selectedClientId: effectiveSelectedClientId,
			categoryId,
			description,
			firstName,
			lastName,
			phone,
			street,
			houseNumber,
			postalCode,
			districtId,
			preferredFrom,
			preferredTo,
		});

		if (validationError) {
			setError(validationError);
			scrollToFormTop();
			return;
		}

		const trimmedApartment = apartmentNumber.trim();
		const basePayload = {
			categoryId: Number(categoryId),
			description: description.trim(),
			dataProcessingConsent: true,
			notifyTarget,
			...(preferredFrom ? { preferredFrom: new Date(preferredFrom).toISOString() } : {}),
			...(preferredTo ? { preferredTo: new Date(preferredTo).toISOString() } : {}),
		};

		const payload: CreateServiceRequestInput =
			useLinkedClient && selectedClientLink
				? { ...basePayload, clientId: selectedClientLink.clientId }
				: {
						...basePayload,
						client: {
							firstName: firstName.trim(),
							lastName: lastName.trim(),
							phone: phone.replace(/\s+/g, ''),
							street: street.trim(),
							houseNumber: houseNumber.trim(),
							postalCode: postalCode.trim(),
							districtId: Number(districtId),
							...(trimmedApartment ? { apartmentNumber: trimmedApartment } : {}),
						},
					};

		setIsSubmitting(true);
		try {
			const created = await submitServiceRequest(payload);
			setCreatedRequest(created);
			resetRequestFields();
			onCreated?.(created);
		} catch (err) {
			setError(getErrorMessage(err));
		} finally {
			setIsSubmitting(false);
			scrollToFormTop();
		}
	};

	if (isLoadingDictionaries) {
		return <p className="sr-form-loading">Ładowanie formularza...</p>;
	}

	if (dictionariesError) {
		return (
			<p className="sr-form-error" role="alert">
				{dictionariesErrorStatus === 0
					? 'Nie udało się połączyć z serwerem, aby pobrać słowniki.'
					: 'Nie udało się pobrać listy kategorii i lokalizacji.'}
			</p>
		);
	}

	return (
		<form ref={formRef} className="sr-form" onSubmit={handleSubmit}>
			{error && (
				<p className="sr-form-error" role="alert">
					{error}
				</p>
			)}

			{createdRequest && (
				<ServiceRequestSuccessBanner
					createdRequest={createdRequest}
					isAuthenticated={Boolean(user)}
					showDashboardLinkOnSuccess={showDashboardLinkOnSuccess}
				/>
			)}

			{hasCaregiverRole && (
				<LinkedClientSelector
					mode={effectiveClientMode}
					onModeChange={handleModeChange}
					activeClients={activeClients}
					isLoadingClients={isLoadingClients}
					selectedClientId={effectiveSelectedClientId}
					selectedClientLink={selectedClientLink}
					onSelectClientId={setSelectedClientIdInput}
					locationByDistrictId={locationByDistrictId}
					onNavigateToClients={onNavigateToClients}
					showDashboardLinkOnSuccess={showDashboardLinkOnSuccess}
				/>
			)}

			<fieldset className="sr-form-section">
				<legend className="sr-form-legend">Szczegóły zlecenia</legend>

				<div className="sr-field">
					<label className="sr-label" htmlFor="sr-category">
						Kategoria usługi:
					</label>
					<select
						className="sr-input"
						id="sr-category"
						name="categoryId"
						value={categoryId}
						onChange={(e) => setCategoryId(e.target.value)}
					>
						<option value="">-- Wybierz kategorię --</option>
						{categories.map((category) => (
							<option key={category.id} value={String(category.id)}>
								{category.name}
							</option>
						))}
					</select>
				</div>

				<div className="sr-field">
					<label className="sr-label" htmlFor="sr-description">
						Opis problemu:
					</label>
					<textarea
						className="sr-input sr-textarea"
						id="sr-description"
						name="description"
						rows={4}
						value={description}
						onChange={(e) => setDescription(e.target.value)}
						placeholder="Opisz krótko, jakiej pomocy potrzebujesz (min. 10 znaków)..."
					/>
				</div>
			</fieldset>

			{!useLinkedClient && (
				<>
					<fieldset className="sr-form-section">
						<legend className="sr-form-legend">Osoba, dla której jest zlecenie</legend>

						<div className="sr-grid-2">
							<div className="sr-field">
								<label className="sr-label" htmlFor="sr-firstName">
									Imię:
								</label>
								<input
									className="sr-input"
									type="text"
									id="sr-firstName"
									name="firstName"
									value={firstName}
									onChange={(e) => setFirstNameInput(e.target.value)}
								/>
							</div>

							<div className="sr-field">
								<label className="sr-label" htmlFor="sr-lastName">
									Nazwisko:
								</label>
								<input
									className="sr-input"
									type="text"
									id="sr-lastName"
									name="lastName"
									value={lastName}
									onChange={(e) => setLastNameInput(e.target.value)}
								/>
							</div>
						</div>

						<div className="sr-field">
							<label className="sr-label" htmlFor="sr-phone">
								Nr telefonu:
							</label>
							<input
								className="sr-input"
								type="tel"
								id="sr-phone"
								name="phone"
								value={phone}
								onChange={(e) => setPhoneInput(e.target.value)}
								placeholder="+48600123456"
							/>
						</div>
					</fieldset>

					<fieldset className="sr-form-section">
						<legend className="sr-form-legend">Adres wykonania usługi</legend>
						<AddressFields
							idPrefix="sr"
							cities={cities}
							values={{
								cityId,
								districtId,
								street,
								houseNumber,
								apartmentNumber,
								postalCode,
							}}
							onChange={handleAddressChange}
						/>
					</fieldset>
				</>
			)}

			<fieldset className="sr-form-section">
				<legend className="sr-form-legend">
					{user
						? 'Preferowany termin i powiadomienia (opcjonalnie)'
						: 'Preferowany termin (opcjonalnie)'}
				</legend>

				<div className="sr-grid-2">
					<DateTimePicker
						id="sr-preferredFrom"
						label="Termin od:"
						value={preferredFrom}
						onChange={setPreferredFrom}
					/>

					<DateTimePicker
						id="sr-preferredTo"
						label="Termin do:"
						value={preferredTo}
						onChange={setPreferredTo}
					/>
				</div>

				{user && (
					<div className="sr-field">
						<label className="sr-label" htmlFor="sr-notifyTarget">
							Kto ma otrzymywać powiadomienia o ofertach?
						</label>
						<select
							className="sr-input"
							id="sr-notifyTarget"
							name="notifyTarget"
							value={notifyTarget}
							onChange={(e) => setNotifyTargetOverride(e.target.value as NotifyTarget)}
						>
							<option value="CLIENT">
								{useLinkedClient
									? 'Podopieczny (wybrany senior)'
									: 'Klient (osoba z formularza)'}
							</option>
							<option value="CAREGIVER">Opiekun (moje konto)</option>
						</select>
					</div>
				)}
			</fieldset>

			<button className="sr-submit-btn" type="submit" disabled={isSubmitting}>
				{isSubmitting ? 'Wysyłanie zlecenia...' : 'Wyślij zlecenie'}
			</button>
		</form>
	);
}

export default ServiceRequestForm;
