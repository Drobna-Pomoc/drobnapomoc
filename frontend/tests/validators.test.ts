import { describe, it, expect } from 'vitest';
import {
	DATA_PROCESSING_CONSENT_REQUIRED_ERROR,
	validateCaregiverClientInput,
	validateClientAddress,
	validateRegisterInput,
	validateServiceRequestInput,
	validateTextLength,
} from '../src/utils/validators';

describe('validators', () => {
	const validAddress = {
		districtId: '10',
		street: 'ul. Lipowa',
		houseNumber: '12A',
		postalCode: '02-001',
	};

	const validCaregiverClient = {
		firstName: 'Janina',
		lastName: 'Nowak',
		phone: '+48600123456',
		...validAddress,
	};

	const validServiceRequest = {
		useLinkedClient: false,
		selectedClientId: '',
		categoryId: '1',
		description: 'Cieknie kran w kuchni, trzeba wymienić uszczelkę.',
		preferredFrom: '2026-12-05T09:00',
		preferredTo: '2026-12-05T14:00',
		dataProcessingConsent: true,
		...validCaregiverClient,
	};

	it('validates client address fields', () => {
		expect(validateClientAddress(validAddress)).toBeNull();
		expect(validateClientAddress({ ...validAddress, street: '  ' })).toBe('Podaj ulicę');
		expect(validateClientAddress({ ...validAddress, houseNumber: '' })).toBe(
			'Podaj numer domu'
		);
		expect(validateClientAddress({ ...validAddress, postalCode: '02001' })).toBe(
			'Podaj kod pocztowy w formacie XX-XXX'
		);
		expect(validateClientAddress({ ...validAddress, districtId: '' })).toBe(
			'Wybierz dzielnicę'
		);
	});

	it('validates caregiver client input with and without phone requirement', () => {
		expect(validateCaregiverClientInput(validCaregiverClient, { requirePhone: true })).toBeNull();
		expect(
			validateCaregiverClientInput({ ...validCaregiverClient, firstName: '' }, { requirePhone: true })
		).toBe('Podaj imię podopiecznego');
		expect(
			validateCaregiverClientInput({ ...validCaregiverClient, lastName: '' }, { requirePhone: true })
		).toBe('Podaj nazwisko podopiecznego');
		expect(
			validateCaregiverClientInput({ ...validCaregiverClient, phone: '123' }, { requirePhone: true })
		).toBe('Podaj poprawny numer telefonu (9 cyfr, opcjonalnie z +48)');
		expect(
			validateCaregiverClientInput({ ...validCaregiverClient, phone: 'invalid' }, { requirePhone: false })
		).toBeNull();
		expect(
			validateCaregiverClientInput({ ...validCaregiverClient, districtId: '' }, { requirePhone: false })
		).toBe('Wybierz dzielnicę');
	});

	it('validates service request input in manual and linked-client modes', () => {
		expect(validateServiceRequestInput(validServiceRequest)).toBeNull();
		expect(
			validateServiceRequestInput({
				...validServiceRequest,
				useLinkedClient: true,
				selectedClientId: '',
			})
		).toBe('Wybierz podopiecznego z listy');
		expect(
			validateServiceRequestInput({
				...validServiceRequest,
				useLinkedClient: true,
				selectedClientId: '15',
				firstName: '',
				street: '',
			})
		).toBeNull();
		expect(validateServiceRequestInput({ ...validServiceRequest, categoryId: '' })).toBe(
			'Wybierz kategorię usługi'
		);
		expect(validateServiceRequestInput({ ...validServiceRequest, description: 'Za krótki' })).toBe(
			'Opis zlecenia musi mieć przynajmniej 10 znaków'
		);
		expect(validateServiceRequestInput({ ...validServiceRequest, firstName: '' })).toBe(
			'Podaj imię osoby, dla której jest zlecenie'
		);
		expect(validateServiceRequestInput({ ...validServiceRequest, lastName: '' })).toBe(
			'Podaj nazwisko osoby, dla której jest zlecenie'
		);
		expect(validateServiceRequestInput({ ...validServiceRequest, phone: '12' })).toBe(
			'Podaj poprawny numer telefonu (9 cyfr, opcjonalnie z +48)'
		);
		expect(validateServiceRequestInput({ ...validServiceRequest, street: '' })).toBe(
			'Podaj ulicę'
		);
		expect(
			validateServiceRequestInput({
				...validServiceRequest,
				preferredFrom: '2026-12-05T15:00',
				preferredTo: '2026-12-05T09:00',
			})
		).toBe('Koniec preferowanego terminu nie może być wcześniej niż jego początek');
		expect(
			validateServiceRequestInput({
				...validServiceRequest,
				dataProcessingConsent: false,
			})
		).toBe(DATA_PROCESSING_CONSENT_REQUIRED_ERROR);
	});

	it('validates registration input including GDPR consent', () => {
		const validRegister = {
			email: 'anna@example.com',
			firstName: 'Anna',
			lastName: 'Kowalska',
			phone: '+48123456789',
			password: 'password123',
			confirmPassword: 'password123',
			dataProcessingConsent: true,
		};
		expect(validateRegisterInput(validRegister)).toBeNull();
		expect(
			validateRegisterInput({ ...validRegister, dataProcessingConsent: false })
		).toBe(DATA_PROCESSING_CONSENT_REQUIRED_ERROR);
	});

	it('validates text length constraints', () => {
		const options = {
			emptyMessage: 'Pole wymagane',
			minLength: 5,
			minMessage: 'Minimum 5 znaków',
			maxLength: 10,
			maxMessage: 'Maksimum 10 znaków',
		};
		expect(validateTextLength('   ', options)).toBe('Pole wymagane');
		expect(validateTextLength('abc', options)).toBe('Minimum 5 znaków');
		expect(validateTextLength('12345678901', options)).toBe('Maksimum 10 znaków');
		expect(validateTextLength('123456', options)).toBeNull();
	});
});
