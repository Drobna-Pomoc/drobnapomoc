import type { AccountRole } from '@/api/generated/model';

export const ACCOUNT_ROLE_LABELS: Record<AccountRole, string> = {
	CLIENT: 'Zleceniodawca',
	CAREGIVER: 'Opiekun',
	CONTRACTOR: 'Wykonawca',
	CONSULTANT: 'Konsultant',
	ADMIN: 'Administrator',
};
