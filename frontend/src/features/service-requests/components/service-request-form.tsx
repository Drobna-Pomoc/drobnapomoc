import { useCallback, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import type {
	CreateServiceRequestInput,
	NotifyTarget,
	ServiceRequest,
} from '@/api/generated/service-requests-model';
import {
	AddressFields,
	ConsentCheckbox,
	DateTimePicker,
	getFirstFormError,
} from '@/components/ui/form';
import type { AddressFieldValues } from '@/components/ui/form';
import { getErrorMessage } from '@/lib/api-client';
import { useUser } from '@/lib/auth';
import { DEFAULT_DATA_PROCESSING_CLAUSE, useConsentPolicy } from '@/lib/consent-policy';
import { useDictionaries } from '@/lib/dictionaries';
import { CLIENT_PHONE_PATTERN, POSTAL_CODE_PATTERN } from '@/utils/format';
import { useActiveCaregiverClients, useSubmitServiceRequest } from '../api/service-requests-api';
import { LinkedClientSelector } from './linked-client-selector';
import type { ClientEntryMode } from './linked-client-selector';
import { ServiceRequestSuccessBanner } from './service-request-success-banner';

const serviceRequestFormSchema = z
	.object({
		categoryId: z.string(),
		description: z.string(),
		firstName: z.string(),
		lastName: z.string(),
		phone: z.string(),
		cityId: z.string(),
		districtId: z.string(),
		street: z.string(),
		houseNumber: z.string(),
		apartmentNumber: z.string(),
		postalCode: z.string(),
		preferredFrom: z.string(),
		preferredTo: z.string(),
		dataProcessingConsent: z.boolean(),
		useLinkedClient: z.boolean(),
		selectedClientId: z.string(),
	})
	.superRefine((data, ctx) => {
		if (data.useLinkedClient && !data.selectedClientId) {
			ctx.addIssue({
				code: 'custom',
				path: ['selectedClientId'],
				message: 'Wybierz podopiecznego z listy',
			});
			return;
		}
		if (!data.categoryId) {
			ctx.addIssue({
				code: 'custom',
				path: ['categoryId'],
				message: 'Wybierz kategorię usługi',
			});
			return;
		}
		if (data.description.trim().length < 10) {
			ctx.addIssue({
				code: 'custom',
				path: ['description'],
				message: 'Opis zlecenia musi mieć przynajmniej 10 znaków',
			});
			return;
		}
		if (!data.useLinkedClient) {
			if (!data.firstName.trim()) {
				ctx.addIssue({
					code: 'custom',
					path: ['firstName'],
					message: 'Podaj imię osoby, dla której jest zlecenie',
				});
				return;
			}
			if (!data.lastName.trim()) {
				ctx.addIssue({
					code: 'custom',
					path: ['lastName'],
					message: 'Podaj nazwisko osoby, dla której jest zlecenie',
				});
				return;
			}
			const normalizedPhone = data.phone.replace(/\s+/g, '');
			if (!CLIENT_PHONE_PATTERN.test(normalizedPhone)) {
				ctx.addIssue({
					code: 'custom',
					path: ['phone'],
					message: 'Podaj poprawny numer telefonu (9 cyfr, opcjonalnie z +48)',
				});
				return;
			}
			if (!data.street.trim()) {
				ctx.addIssue({
					code: 'custom',
					path: ['street'],
					message: 'Podaj ulicę',
				});
				return;
			}
			if (!data.houseNumber.trim()) {
				ctx.addIssue({
					code: 'custom',
					path: ['houseNumber'],
					message: 'Podaj numer domu',
				});
				return;
			}
			if (!POSTAL_CODE_PATTERN.test(data.postalCode.trim())) {
				ctx.addIssue({
					code: 'custom',
					path: ['postalCode'],
					message: 'Podaj kod pocztowy w formacie XX-XXX',
				});
				return;
			}
			if (!data.districtId) {
				ctx.addIssue({
					code: 'custom',
					path: ['districtId'],
					message: 'Wybierz dzielnicę',
				});
				return;
			}
		}
		if (
			data.preferredFrom &&
			data.preferredTo &&
			new Date(data.preferredTo) < new Date(data.preferredFrom)
		) {
			ctx.addIssue({
				code: 'custom',
				path: ['preferredTo'],
				message: 'Koniec preferowanego terminu nie może być wcześniej niż jego początek',
			});
			return;
		}
		if (!data.dataProcessingConsent) {
			ctx.addIssue({
				code: 'custom',
				path: ['dataProcessingConsent'],
				message: 'Wymagana jest zgoda na przetwarzanie danych osobowych',
			});
		}
	});

type ServiceRequestFormValues = z.infer<typeof serviceRequestFormSchema>;

export interface ServiceRequestFormProps {
	showDashboardLinkOnSuccess?: boolean;
	initialSelectedClientId?: number;
	onNavigateToClients?: () => void;
	onCreated?: (request: ServiceRequest) => void;
}

export function ServiceRequestForm({
	showDashboardLinkOnSuccess = false,
	initialSelectedClientId,
	onNavigateToClients,
	onCreated,
}: ServiceRequestFormProps) {
	const formRef = useRef<HTMLFormElement>(null);
	const scrollToFormTop = useCallback(() => {
		formRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
	}, []);

	const { data: user } = useUser();
	const hasCaregiverRole = Boolean(user?.roles.includes('CAREGIVER'));

	const {
		cities,
		categories,
		locationByDistrictId,
		isLoading: isLoadingDictionaries,
		error: dictionariesError,
		errorStatus: dictionariesErrorStatus,
	} = useDictionaries();

	const activeClientsQuery = useActiveCaregiverClients(hasCaregiverRole);
	const activeClients = useMemo(
		() => activeClientsQuery.data ?? [],
		[activeClientsQuery.data]
	);
	const isLoadingClients = hasCaregiverRole && activeClientsQuery.isPending;

	const { policy: consentPolicy } = useConsentPolicy();
	const submitMutation = useSubmitServiceRequest();

	const [clientMode, setClientMode] = useState<ClientEntryMode>(() =>
		initialSelectedClientId != null && hasCaregiverRole ? 'caregiver_client' : 'manual'
	);
	const [selectedClientIdInput, setSelectedClientIdInput] = useState<string>(() =>
		initialSelectedClientId != null ? String(initialSelectedClientId) : ''
	);
	const [notifyTargetOverride, setNotifyTargetOverride] = useState<NotifyTarget | null>(null);
	const [hasCustomFirstName, setHasCustomFirstName] = useState(false);
	const [hasCustomLastName, setHasCustomLastName] = useState(false);
	const [hasCustomPhone, setHasCustomPhone] = useState(false);
	const [hasCustomCity, setHasCustomCity] = useState(false);
	const [serverError, setServerError] = useState<string | null>(null);
	const [createdRequest, setCreatedRequest] = useState<ServiceRequest | null>(null);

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
	const notifyTarget: NotifyTarget = user
		? (notifyTargetOverride ?? defaultNotifyTarget)
		: 'CLIENT';

	const defaultCityId = cities.length === 1 ? String(cities[0].id) : '';

	const methods = useForm<ServiceRequestFormValues>({
		resolver: zodResolver(serviceRequestFormSchema),
		defaultValues: {
			categoryId: '',
			description: '',
			firstName: user?.firstName ?? '',
			lastName: user?.lastName ?? '',
			phone: user?.phone ?? '',
			cityId: defaultCityId,
			districtId: '',
			street: '',
			houseNumber: '',
			apartmentNumber: '',
			postalCode: '',
			preferredFrom: '',
			preferredTo: '',
			dataProcessingConsent: false,
			useLinkedClient,
			selectedClientId: effectiveSelectedClientId,
		},
	});

	const watched = useWatch({ control: methods.control });
	const firstNameValue = hasCustomFirstName ? (watched.firstName ?? '') : (user?.firstName ?? '');
	const lastNameValue = hasCustomLastName ? (watched.lastName ?? '') : (user?.lastName ?? '');
	const phoneValue = hasCustomPhone ? (watched.phone ?? '') : (user?.phone ?? '');
	const cityIdValue = hasCustomCity ? (watched.cityId ?? '') : defaultCityId;

	const addressValues: AddressFieldValues = {
		cityId: cityIdValue,
		districtId: watched.districtId ?? '',
		street: watched.street ?? '',
		houseNumber: watched.houseNumber ?? '',
		apartmentNumber: watched.apartmentNumber ?? '',
		postalCode: watched.postalCode ?? '',
	};

	const handleAddressChange = (patch: Partial<AddressFieldValues>) => {
		if (patch.cityId !== undefined) {
			setHasCustomCity(true);
			methods.setValue('cityId', patch.cityId);
		}
		if (patch.districtId !== undefined) {
			methods.setValue('districtId', patch.districtId);
		}
		if (patch.street !== undefined) {
			methods.setValue('street', patch.street);
		}
		if (patch.houseNumber !== undefined) {
			methods.setValue('houseNumber', patch.houseNumber);
		}
		if (patch.apartmentNumber !== undefined) {
			methods.setValue('apartmentNumber', patch.apartmentNumber);
		}
		if (patch.postalCode !== undefined) {
			methods.setValue('postalCode', patch.postalCode);
		}
	};

	const handleModeChange = (nextMode: ClientEntryMode) => {
		setClientMode(nextMode);
		setNotifyTargetOverride(null);
		setServerError(null);
		methods.clearErrors();
	};

	const onSubmit = async (values: ServiceRequestFormValues) => {
		setServerError(null);
		setCreatedRequest(null);

		const trimmedApartment = values.apartmentNumber.trim();
		const basePayload = {
			categoryId: Number(values.categoryId),
			description: values.description.trim(),
			dataProcessingConsent: values.dataProcessingConsent,
			notifyTarget,
			...(values.preferredFrom
				? { preferredFrom: new Date(values.preferredFrom).toISOString() }
				: {}),
			...(values.preferredTo
				? { preferredTo: new Date(values.preferredTo).toISOString() }
				: {}),
		};

		const payload: CreateServiceRequestInput =
			useLinkedClient && selectedClientLink
				? { ...basePayload, clientId: selectedClientLink.clientId }
				: {
						...basePayload,
						client: {
							firstName: values.firstName.trim(),
							lastName: values.lastName.trim(),
							phone: values.phone.replace(/\s+/g, ''),
							street: values.street.trim(),
							houseNumber: values.houseNumber.trim(),
							postalCode: values.postalCode.trim(),
							districtId: Number(values.districtId),
							...(trimmedApartment ? { apartmentNumber: trimmedApartment } : {}),
						},
					};

		try {
			const created = await submitMutation.mutateAsync(payload);
			setCreatedRequest(created);
			methods.setValue('categoryId', '');
			methods.setValue('description', '');
			methods.setValue('districtId', '');
			methods.setValue('street', '');
			methods.setValue('houseNumber', '');
			methods.setValue('apartmentNumber', '');
			methods.setValue('postalCode', '');
			methods.setValue('preferredFrom', '');
			methods.setValue('preferredTo', '');
			methods.setValue('dataProcessingConsent', false);
			onCreated?.(created);
		} catch (err) {
			setServerError(getErrorMessage(err));
		} finally {
			scrollToFormTop();
		}
	};

	const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setServerError(null);
		setCreatedRequest(null);

		methods.setValue('useLinkedClient', useLinkedClient);
		methods.setValue('selectedClientId', effectiveSelectedClientId);
		methods.setValue('firstName', firstNameValue);
		methods.setValue('lastName', lastNameValue);
		methods.setValue('phone', phoneValue);
		methods.setValue('cityId', cityIdValue);

		void methods.handleSubmit(onSubmit, () => {
			scrollToFormTop();
		})(e);
	};

	const dictionariesErrorMessage = dictionariesError
		? dictionariesErrorStatus === 0
			? 'Nie udało się połączyć z serwerem, aby pobrać słowniki.'
			: 'Nie udało się pobrać listy kategorii i lokalizacji.'
		: null;

	if (isLoadingDictionaries) {
		return <p className="sr-form-loading">Ładowanie formularza...</p>;
	}

	if (dictionariesErrorMessage) {
		return (
			<p className="sr-form-error" role="alert">
				{dictionariesErrorMessage}
			</p>
		);
	}

	const displayError = serverError ?? getFirstFormError(methods.formState.errors);
	const isSubmitting = submitMutation.isPending;

	return (
		<form ref={formRef} className="sr-form" onSubmit={handleFormSubmit}>
			{displayError && (
				<p className="sr-form-error" role="alert">
					{displayError}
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
					onSelectClientId={(value) => {
						setSelectedClientIdInput(value);
						methods.setValue('selectedClientId', value);
					}}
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
						value={watched.categoryId ?? ''}
						onChange={(e) => methods.setValue('categoryId', e.target.value)}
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
						value={watched.description ?? ''}
						onChange={(e) => methods.setValue('description', e.target.value)}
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
									value={firstNameValue}
									onChange={(e) => {
										setHasCustomFirstName(true);
										methods.setValue('firstName', e.target.value);
									}}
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
									value={lastNameValue}
									onChange={(e) => {
										setHasCustomLastName(true);
										methods.setValue('lastName', e.target.value);
									}}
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
								value={phoneValue}
								onChange={(e) => {
									setHasCustomPhone(true);
									methods.setValue('phone', e.target.value);
								}}
								placeholder="+48600123456"
							/>
						</div>
					</fieldset>

					<fieldset className="sr-form-section">
						<legend className="sr-form-legend">Adres wykonania usługi</legend>
						<AddressFields
							idPrefix="sr"
							cities={cities}
							values={addressValues}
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
						value={watched.preferredFrom ?? ''}
						onChange={(val) => methods.setValue('preferredFrom', val)}
					/>

					<DateTimePicker
						id="sr-preferredTo"
						label="Termin do:"
						value={watched.preferredTo ?? ''}
						onChange={(val) => methods.setValue('preferredTo', val)}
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
							onChange={(e) =>
								setNotifyTargetOverride(e.target.value as NotifyTarget)
							}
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

			<ConsentCheckbox
				id="sr-dataProcessingConsent"
				checked={watched.dataProcessingConsent ?? false}
				onChange={(val) => methods.setValue('dataProcessingConsent', val)}
				clause={consentPolicy?.dataProcessingClause ?? DEFAULT_DATA_PROCESSING_CLAUSE}
				policyVersion={consentPolicy?.policyVersion}
				disabled={isSubmitting}
			/>

			<button className="sr-submit-btn" type="submit" disabled={isSubmitting}>
				{isSubmitting ? 'Wysyłanie zlecenia...' : 'Wyślij zlecenie'}
			</button>
		</form>
	);
}
