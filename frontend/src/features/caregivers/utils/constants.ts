import type { CaregiverLinkStatus } from '@/api/generated/caregivers-model';
import type { ServiceRequestStatus } from '@/api/generated/service-requests-model';
import type { StatusTone } from '@/types/common';

export const CAREGIVER_LINK_STATUSES: readonly CaregiverLinkStatus[] = [
	'ACTIVE',
	'PENDING',
	'REJECTED',
	'REVOKED',
];

export const CAREGIVER_LINK_STATUS_LABELS: Record<CaregiverLinkStatus, string> = {
	PENDING: 'Oczekuje na potwierdzenie SMS',
	ACTIVE: 'Aktywny podopieczny',
	REJECTED: 'Zaproszenie odrzucone',
	REVOKED: 'Powiązanie odwołane',
};

export const CAREGIVER_LINK_STATUS_TONES: Record<CaregiverLinkStatus, StatusTone> = {
	PENDING: 'warning',
	ACTIVE: 'success',
	REJECTED: 'danger',
	REVOKED: 'neutral',
};

export const CLIENT_HISTORY_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
	NEW: 'Oczekuje na oferty',
	PRICED: 'Wycenione — czeka na oferty',
	ACCEPTED: 'Zaakceptowane — czeka na wizytę',
	IN_PROGRESS: 'W trakcie realizacji',
	WORK_CONFIRMED: 'Wykonane — czeka na ocenę',
	COMPLETED: 'Zakończone',
	DISPUTED: 'Reklamacja w toku',
	RESOLVED: 'Rozstrzygnięte po reklamacji',
	UNDER_REVIEW: 'W weryfikacji konsultanta',
	EXPIRED: 'Wygasłe',
	CANCELLED: 'Anulowane',
};

export const CLIENT_HISTORY_STATUS_TONES: Record<ServiceRequestStatus, StatusTone> = {
	NEW: 'info',
	PRICED: 'info',
	ACCEPTED: 'info',
	IN_PROGRESS: 'warning',
	WORK_CONFIRMED: 'warning',
	COMPLETED: 'success',
	DISPUTED: 'danger',
	RESOLVED: 'neutral',
	UNDER_REVIEW: 'danger',
	EXPIRED: 'neutral',
	CANCELLED: 'neutral',
};
