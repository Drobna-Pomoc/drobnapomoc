import type { ConsentSource, ConsentType } from '../api/generated/consents-model';
import type { AccountRole } from '../api/generated/model';

export const ACCOUNT_ROLE_LABELS: Record<AccountRole, string> = {
	CLIENT: 'Zleceniodawca',
	CAREGIVER: 'Opiekun',
	CONTRACTOR: 'Wykonawca',
	CONSULTANT: 'Konsultant',
	ADMIN: 'Administrator',
};

export const CONSENT_TYPES: readonly ConsentType[] = [
	'DATA_PROCESSING',
	'CAREGIVER_REPRESENTATION',
];

export const CONSENT_SOURCES: readonly ConsentSource[] = [
	'ACCOUNT_REGISTRATION',
	'WEB_FORM',
	'MOBILE_APP',
	'PHONE',
];

export const CONSENT_TYPE_LABELS: Record<ConsentType, string> = {
	DATA_PROCESSING: 'Przetwarzanie danych osobowych (RODO)',
	CAREGIVER_REPRESENTATION: 'Reprezentowanie przez opiekuna',
};

export const CONSENT_SOURCE_LABELS: Record<ConsentSource, string> = {
	ACCOUNT_REGISTRATION: 'Rejestracja konta',
	WEB_FORM: 'Formularz internetowy',
	MOBILE_APP: 'Aplikacja mobilna',
	PHONE: 'Zgłoszenie telefoniczne',
};
