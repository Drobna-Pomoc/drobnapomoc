import { CLIENT_PHONE_PATTERN, POSTAL_CODE_PATTERN } from './serviceRequests';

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
