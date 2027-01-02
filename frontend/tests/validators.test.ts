import { describe, it, expect } from 'vitest';
import { buildClientFilterOptions } from '@/features/service-requests/utils/constants';
import { loginInputSchema, registerInputSchema } from '@/lib/auth';
import {
	CLIENT_PHONE_PATTERN,
	POSTAL_CODE_PATTERN,
	REGISTER_PHONE_PATTERN,
	formatClientAddress,
	formatDurationMinutes,
	formatPln,
	parsePlnToMinor,
} from '@/utils/format';

describe('schemas & shared formatting/validation utils', () => {
	it('validates loginInputSchema with Polish messages', () => {
		expect(
			loginInputSchema.safeParse({ email: 'anna@example.com', password: 'secret' }).success
		).toBe(true);

		const emptyEmail = loginInputSchema.safeParse({ email: '  ', password: 'secret' });
		expect(emptyEmail.success).toBe(false);

		const emptyPassword = loginInputSchema.safeParse({
			email: 'anna@example.com',
			password: '',
		});
		expect(emptyPassword.success).toBe(false);
	});

	it('validates registerInputSchema including password length, match, and GDPR consent', () => {
		const validRegister = {
			email: 'anna@example.com',
			firstName: 'Anna',
			lastName: 'Kowalska',
			phone: '+48123456789',
			password: 'password123',
			confirmPassword: 'password123',
			dataProcessingConsent: true,
		};

		expect(registerInputSchema.safeParse(validRegister).success).toBe(true);

		const shortPassword = registerInputSchema.safeParse({
			...validRegister,
			password: 'short',
			confirmPassword: 'short',
		});
		expect(shortPassword.success).toBe(false);

		const mismatch = registerInputSchema.safeParse({
			...validRegister,
			confirmPassword: 'different123',
		});
		expect(mismatch.success).toBe(false);

		const noConsent = registerInputSchema.safeParse({
			...validRegister,
			dataProcessingConsent: false,
		});
		expect(noConsent.success).toBe(false);
	});

	it('validates phone and postal code patterns', () => {
		expect(CLIENT_PHONE_PATTERN.test('+48600123456')).toBe(true);
		expect(CLIENT_PHONE_PATTERN.test('600123456')).toBe(true);
		expect(CLIENT_PHONE_PATTERN.test('123')).toBe(false);

		expect(REGISTER_PHONE_PATTERN.test('+48600123456')).toBe(true);
		expect(REGISTER_PHONE_PATTERN.test('12')).toBe(false);

		expect(POSTAL_CODE_PATTERN.test('02-001')).toBe(true);
		expect(POSTAL_CODE_PATTERN.test('02001')).toBe(false);
	});

	it('formats currency, addresses, durations, and client filter options', () => {
		expect(formatPln(12000)).toBe('120 zł');
		expect(formatPln(15050)).toBe('150,50 zł');
		expect(parsePlnToMinor('150,50')).toBe(15050);

		expect(formatDurationMinutes(45)).toBe('45 min');
		expect(formatDurationMinutes(120)).toBe('2 godz.');
		expect(formatDurationMinutes(90)).toBe('1 godz. 30 min');

		expect(
			formatClientAddress(
				{
					street: 'ul. Lipowa',
					houseNumber: '12A',
					apartmentNumber: '5',
					postalCode: '02-001',
				},
				'Warszawa (Mokotów)'
			)
		).toBe('ul. Lipowa 12A/5, 02-001 Warszawa (Mokotów)');

		const options = buildClientFilterOptions([
			{ firstName: 'Janina', lastName: 'Nowak', phone: '+48600111222' },
			{ firstName: 'Janina', lastName: 'Nowak', phone: '+48600333444' },
			{ firstName: 'Henryk', lastName: 'Zieliński', phone: '+48600555666' },
		]);
		expect(options.map((o) => o.label)).toEqual([
			'Janina Nowak (+48600111222)',
			'Janina Nowak (+48600333444)',
			'Henryk Zieliński',
		]);
	});
});
