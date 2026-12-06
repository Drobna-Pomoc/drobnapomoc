import { CLIENT_PHONE_PATTERN, POSTAL_CODE_PATTERN, parsePlnToMinor } from './serviceRequests';

const REGISTER_PHONE_PATTERN = /^\+?[0-9]{9,15}$/;

export const DATA_PROCESSING_CONSENT_REQUIRED_ERROR =
	'Wymagana jest zgoda na przetwarzanie danych osobowych';

export interface RegisterValidationInput {
	email: string;
	firstName: string;
	lastName: string;
	phone: string;
	password: string;
	confirmPassword: string;
	dataProcessingConsent: boolean;
}

export interface ClientAddressValidationInput {
	districtId: string;
	street: string;
	houseNumber: string;
	postalCode: string;
}

export interface CaregiverClientValidationInput extends ClientAddressValidationInput {
	firstName: string;
	lastName: string;
	phone: string;
}

export interface ServiceRequestValidationInput extends CaregiverClientValidationInput {
	useLinkedClient: boolean;
	selectedClientId: string;
	categoryId: string;
	description: string;
	preferredFrom: string;
	preferredTo: string;
	dataProcessingConsent: boolean;
}

export function validateRegisterInput(input: RegisterValidationInput): string | null {
	if (!input.email) {
		return 'Podaj adres e-mail';
	}
	if (!input.firstName) {
		return 'Podaj imię';
	}
	if (!input.lastName) {
		return 'Podaj nazwisko';
	}
	if (!REGISTER_PHONE_PATTERN.test(input.phone)) {
		return 'Podaj poprawny numer telefonu';
	}
	if (input.password.length < 8) {
		return 'Hasło musi mieć przynajmniej 8 znaków';
	}
	if (input.password !== input.confirmPassword) {
		return 'Hasła nie są zgodne';
	}
	if (!input.dataProcessingConsent) {
		return DATA_PROCESSING_CONSENT_REQUIRED_ERROR;
	}
	return null;
}

export function validateClientAddress(input: ClientAddressValidationInput): string | null {
	if (!input.street.trim()) {
		return 'Podaj ulicę';
	}
	if (!input.houseNumber.trim()) {
		return 'Podaj numer domu';
	}
	if (!POSTAL_CODE_PATTERN.test(input.postalCode.trim())) {
		return 'Podaj kod pocztowy w formacie XX-XXX';
	}
	if (!input.districtId) {
		return 'Wybierz dzielnicę';
	}
	return null;
}

export function validateCaregiverClientInput(
	input: CaregiverClientValidationInput,
	options: { requirePhone: boolean }
): string | null {
	if (!input.firstName.trim()) {
		return 'Podaj imię podopiecznego';
	}
	if (!input.lastName.trim()) {
		return 'Podaj nazwisko podopiecznego';
	}
	if (options.requirePhone) {
		const normalizedPhone = input.phone.replace(/\s+/g, '');
		if (!CLIENT_PHONE_PATTERN.test(normalizedPhone)) {
			return 'Podaj poprawny numer telefonu (9 cyfr, opcjonalnie z +48)';
		}
	}
	if (!input.districtId) {
		return 'Wybierz dzielnicę';
	}
	return validateClientAddress(input);
}

export function validateServiceRequestInput(
	input: ServiceRequestValidationInput
): string | null {
	if (input.useLinkedClient && !input.selectedClientId) {
		return 'Wybierz podopiecznego z listy';
	}
	if (!input.categoryId) {
		return 'Wybierz kategorię usługi';
	}
	if (input.description.trim().length < 10) {
		return 'Opis zlecenia musi mieć przynajmniej 10 znaków';
	}
	if (!input.useLinkedClient) {
		if (!input.firstName.trim()) {
			return 'Podaj imię osoby, dla której jest zlecenie';
		}
		if (!input.lastName.trim()) {
			return 'Podaj nazwisko osoby, dla której jest zlecenie';
		}
		const normalizedPhone = input.phone.replace(/\s+/g, '');
		if (!CLIENT_PHONE_PATTERN.test(normalizedPhone)) {
			return 'Podaj poprawny numer telefonu (9 cyfr, opcjonalnie z +48)';
		}
		const addressError = validateClientAddress(input);
		if (addressError) {
			return addressError;
		}
	}
	if (
		input.preferredFrom &&
		input.preferredTo &&
		new Date(input.preferredTo) < new Date(input.preferredFrom)
	) {
		return 'Koniec preferowanego terminu nie może być wcześniej niż jego początek';
	}
	if (!input.dataProcessingConsent) {
		return DATA_PROCESSING_CONSENT_REQUIRED_ERROR;
	}
	return null;
}

export function validateTextLength(
	value: string,
	options: {
		emptyMessage: string;
		minLength?: number;
		minMessage?: string;
		maxLength: number;
		maxMessage: string;
	}
): string | null {
	const trimmed = value.trim();
	if (!trimmed) {
		return options.emptyMessage;
	}
	if (options.minLength != null && trimmed.length < options.minLength) {
		return options.minMessage ?? options.emptyMessage;
	}
	if (trimmed.length > options.maxLength) {
		return options.maxMessage;
	}
	return null;
}

export interface OfferFormValidationInput {
	pricePln: string;
	proposedStart: string;
	estimatedDurationMinutes: string;
	message: string;
}

export function validateOfferInput(input: OfferFormValidationInput): string | null {
	const priceMinor = parsePlnToMinor(input.pricePln);
	if (priceMinor == null || priceMinor <= 0) {
		return 'Podaj poprawną cenę w złotych (większą od 0, np. 120 lub 120,50).';
	}
	if (!input.proposedStart) {
		return 'Wybierz proponowany termin i godzinę wizyty.';
	}
	const startDate = new Date(input.proposedStart);
	if (Number.isNaN(startDate.getTime()) || startDate.getTime() <= Date.now()) {
		return 'Proponowany termin wizyty musi być w przyszłości.';
	}
	const durationTrimmed = input.estimatedDurationMinutes.trim();
	if (durationTrimmed) {
		const duration = Number(durationTrimmed);
		if (!Number.isInteger(duration) || duration < 1 || duration > 1440) {
			return 'Przewidywany czas pracy musi wynosić od 1 do 1440 minut.';
		}
	}
	if (input.message.trim().length > 1000) {
		return 'Wiadomość do klienta może mieć maksymalnie 1000 znaków.';
	}
	return null;
}

export function validateContractorApplicationInput(input: {
	bio: string;
	applicationNote: string;
}): string | null {
	if (input.bio.trim().length > 2000) {
		return 'Opis doświadczenia nie może przekraczać 2000 znaków.';
	}
	if (input.applicationNote.trim().length > 2000) {
		return 'Notatka do wniosku nie może przekraczać 2000 znaków.';
	}
	return null;
}
