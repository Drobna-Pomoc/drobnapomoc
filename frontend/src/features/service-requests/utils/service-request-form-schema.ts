import { z } from 'zod';
import { CLIENT_PHONE_PATTERN, POSTAL_CODE_PATTERN } from '@/utils/format';

export const serviceRequestFormSchema = z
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

export type ServiceRequestFormValues = z.infer<typeof serviceRequestFormSchema>;
