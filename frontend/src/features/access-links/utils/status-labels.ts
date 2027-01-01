import type { AssignmentStatus } from '@/api/generated/assignments-model';
import type { ServiceRequestStatus } from '@/api/generated/service-requests-model';
import type { StatusTone } from '@/types/common';

export const LINK_REQUEST_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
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

export const LINK_REQUEST_STATUS_TONES: Record<ServiceRequestStatus, StatusTone> = {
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

export const LINK_ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
	ASSIGNED: 'Oczekuje na wizytę',
	IN_PROGRESS: 'W trakcie realizacji',
	WORK_CONFIRMED: 'Praca potwierdzona',
	UNDER_REVIEW: 'W weryfikacji konsultanta',
	COMPLETED: 'Zakończona',
	DISPUTED: 'Reklamacja w toku',
	RESOLVED: 'Rozstrzygnięta po reklamacji',
	CANCELLED: 'Anulowana',
};

export const LINK_ASSIGNMENT_STATUS_TONES: Record<AssignmentStatus, StatusTone> = {
	ASSIGNED: 'info',
	IN_PROGRESS: 'warning',
	WORK_CONFIRMED: 'warning',
	UNDER_REVIEW: 'danger',
	COMPLETED: 'success',
	DISPUTED: 'danger',
	RESOLVED: 'neutral',
	CANCELLED: 'neutral',
};
