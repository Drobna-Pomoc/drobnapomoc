import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type {
	CreateServiceRequestInput,
	NotifyTarget,
	ServiceRequest,
} from '../api/generated/service-requests-model';
import type { AddressFieldValues } from '../components/forms/AddressFields';
import type { ClientEntryMode } from '../components/forms/LinkedClientSelector';
import { getErrorMessage } from '../services/apiHelpers';
import { submitServiceRequest } from '../services/clientRequestsService';
import { validateServiceRequestInput } from '../utils/validators';
import { useAuth } from './useAuth';
import { useCaregiverClients } from './useCaregiverClients';
import { useConsentPolicy } from './useConsentPolicy';
import { useDictionaries } from './useDictionaries';

interface UseServiceRequestFormOptions {
	initialSelectedClientId?: number;
	onCreated?: (request: ServiceRequest) => void;
	onScrollToTop: () => void;
}

const EMPTY_ADDRESS: AddressFieldValues = {
	cityId: '',
	districtId: '',
	street: '',
	houseNumber: '',
	apartmentNumber: '',
	postalCode: '',
};

export function useServiceRequestForm({
	initialSelectedClientId,
	onCreated,
	onScrollToTop,
}: UseServiceRequestFormOptions) {
	const { user } = useAuth();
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

	const { policy: consentPolicy } = useConsentPolicy();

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
	const [addressState, setAddressState] = useState<AddressFieldValues>(EMPTY_ADDRESS);
	const [hasCustomCity, setHasCustomCity] = useState(false);
	const [preferredFrom, setPreferredFrom] = useState('');
	const [preferredTo, setPreferredTo] = useState('');
	const [notifyTargetOverride, setNotifyTargetOverride] = useState<NotifyTarget | null>(null);
	const [dataProcessingConsent, setDataProcessingConsent] = useState(false);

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
	const defaultCityId = cities.length === 1 ? String(cities[0].id) : '';
	const address: AddressFieldValues = {
		...addressState,
		cityId: hasCustomCity ? addressState.cityId : defaultCityId,
	};
	const notifyTarget: NotifyTarget = user
		? (notifyTargetOverride ?? defaultNotifyTarget)
		: 'CLIENT';

	const handleAddressChange = (patch: Partial<AddressFieldValues>) => {
		if (patch.cityId !== undefined) {
			setHasCustomCity(true);
		}
		setAddressState((prev) => ({ ...prev, ...patch }));
	};

	const handleModeChange = (nextMode: ClientEntryMode) => {
		setClientMode(nextMode);
		setNotifyTargetOverride(null);
		setError(null);
	};

	const resetRequestFields = () => {
		setCategoryId('');
		setDescription('');
		setAddressState((prev) => ({ ...EMPTY_ADDRESS, cityId: prev.cityId }));
		setPreferredFrom('');
		setPreferredTo('');
		setDataProcessingConsent(false);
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
			street: address.street,
			houseNumber: address.houseNumber,
			postalCode: address.postalCode,
			districtId: address.districtId,
			preferredFrom,
			preferredTo,
			dataProcessingConsent,
		});

		if (validationError) {
			setError(validationError);
			onScrollToTop();
			return;
		}

		const trimmedApartment = address.apartmentNumber.trim();
		const basePayload = {
			categoryId: Number(categoryId),
			description: description.trim(),
			dataProcessingConsent,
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
							street: address.street.trim(),
							houseNumber: address.houseNumber.trim(),
							postalCode: address.postalCode.trim(),
							districtId: Number(address.districtId),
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
			onScrollToTop();
		}
	};

	const dictionariesErrorMessage = dictionariesError
		? dictionariesErrorStatus === 0
			? 'Nie udało się połączyć z serwerem, aby pobrać słowniki.'
			: 'Nie udało się pobrać listy kategorii i lokalizacji.'
		: null;

	return {
		user,
		hasCaregiverRole,
		cities,
		categories,
		locationByDistrictId,
		isLoadingDictionaries,
		dictionariesErrorMessage,
		activeClients,
		isLoadingClients,
		effectiveClientMode,
		useLinkedClient,
		effectiveSelectedClientId,
		selectedClientLink,
		categoryId,
		description,
		firstName,
		lastName,
		phone,
		address,
		preferredFrom,
		preferredTo,
		notifyTarget,
		dataProcessingConsent,
		consentPolicy,
		error,
		createdRequest,
		isSubmitting,
		setCategoryId,
		setDescription,
		setFirstName: setFirstNameInput,
		setLastName: setLastNameInput,
		setPhone: setPhoneInput,
		setSelectedClientId: setSelectedClientIdInput,
		setPreferredFrom,
		setPreferredTo,
		setNotifyTarget: setNotifyTargetOverride,
		setDataProcessingConsent,
		handleAddressChange,
		handleModeChange,
		handleSubmit,
	};
}
