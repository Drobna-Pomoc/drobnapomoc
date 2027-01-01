import type { AssignmentStatus } from '@/api/generated/assignments-model';
import type { ComplaintDecision, ComplaintStatus } from '@/api/generated/complaints-model';
import type { OfferStatus } from '@/api/generated/offers-model';
import type { DecisionChannel } from '@/api/generated/service-requests-model';
import type { StatusTone } from '@/types/common';

export const ACTIVE_ASSIGNMENT_STATUSES: readonly AssignmentStatus[] = [
	'ASSIGNED',
	'IN_PROGRESS',
	'WORK_CONFIRMED',
	'UNDER_REVIEW',
	'DISPUTED',
];

export const HISTORICAL_ASSIGNMENT_STATUSES: readonly AssignmentStatus[] = [
	'COMPLETED',
	'RESOLVED',
	'CANCELLED',
];

export const ASSIGNMENT_STATUSES: readonly AssignmentStatus[] = [
	...ACTIVE_ASSIGNMENT_STATUSES,
	...HISTORICAL_ASSIGNMENT_STATUSES,
];

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
	ASSIGNED: 'Oczekuje na wizytę',
	IN_PROGRESS: 'W trakcie realizacji',
	WORK_CONFIRMED: 'Praca potwierdzona',
	UNDER_REVIEW: 'W weryfikacji konsultanta',
	COMPLETED: 'Zakończona',
	DISPUTED: 'Reklamacja w toku',
	RESOLVED: 'Rozstrzygnięta po reklamacji',
	CANCELLED: 'Anulowana',
};

export const ASSIGNMENT_STATUS_TONES: Record<AssignmentStatus, StatusTone> = {
	ASSIGNED: 'info',
	IN_PROGRESS: 'warning',
	WORK_CONFIRMED: 'warning',
	UNDER_REVIEW: 'danger',
	COMPLETED: 'success',
	DISPUTED: 'danger',
	RESOLVED: 'neutral',
	CANCELLED: 'neutral',
};

export const ASSIGNMENT_DECISION_CHANNEL_LABELS: Record<DecisionChannel, string> = {
	APP: 'Aplikacja',
	LINK: 'Link SMS',
	CONSULTANT: 'Konsultant / Admin',
};

export const ASSIGNMENT_OFFER_STATUS_LABELS: Record<OfferStatus, string> = {
	SUBMITTED: 'Oczekuje na decyzję',
	ACCEPTED: 'Zaakceptowana',
	REJECTED: 'Odrzucona',
	WITHDRAWN: 'Wycofana przez wykonawcę',
	CANCELLED: 'Anulowana',
};

export const ASSIGNMENT_OFFER_STATUS_TONES: Record<OfferStatus, StatusTone> = {
	SUBMITTED: 'warning',
	ACCEPTED: 'success',
	REJECTED: 'danger',
	WITHDRAWN: 'neutral',
	CANCELLED: 'neutral',
};

export const ASSIGNMENT_COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
	OPEN: 'Otwarta — czeka na rozpatrzenie',
	IN_REVIEW: 'W trakcie rozpatrywania',
	CLOSED: 'Rozpatrzona (zamknięta)',
};

export const ASSIGNMENT_COMPLAINT_STATUS_TONES: Record<ComplaintStatus, StatusTone> = {
	OPEN: 'danger',
	IN_REVIEW: 'warning',
	CLOSED: 'neutral',
};

export const ASSIGNMENT_COMPLAINT_DECISION_LABELS: Record<ComplaintDecision, string> = {
	UPHELD: 'Reklamacja uznana',
	REJECTED: 'Reklamacja odrzucona',
};

export function isActiveAssignmentStatus(status: AssignmentStatus): boolean {
	return ACTIVE_ASSIGNMENT_STATUSES.includes(status);
}

export function formatVisitCode(code: string): string {
	return code.split('').join(' ');
}
