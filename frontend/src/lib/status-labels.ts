import type { AssignmentStatus } from '@/api/generated/assignments-model';
import type { ComplaintDecision, ComplaintStatus } from '@/api/generated/complaints-model';
import type { OfferStatus } from '@/api/generated/offers-model';
import type { DecisionChannel, ServiceRequestStatus } from '@/api/generated/service-requests-model';
import type { StatusTone } from '@/types/common';

export const SERVICE_REQUEST_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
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

export const SERVICE_REQUEST_STATUS_TONES: Record<ServiceRequestStatus, StatusTone> = {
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

export const OFFER_STATUS_LABELS: Record<OfferStatus, string> = {
	SUBMITTED: 'Oczekuje na decyzję',
	ACCEPTED: 'Zaakceptowana',
	REJECTED: 'Odrzucona',
	WITHDRAWN: 'Wycofana przez wykonawcę',
	CANCELLED: 'Anulowana',
};

export const OFFER_STATUS_TONES: Record<OfferStatus, StatusTone> = {
	SUBMITTED: 'warning',
	ACCEPTED: 'success',
	REJECTED: 'danger',
	WITHDRAWN: 'neutral',
	CANCELLED: 'neutral',
};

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

export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
	OPEN: 'Otwarta — czeka na rozpatrzenie',
	IN_REVIEW: 'W trakcie rozpatrywania',
	CLOSED: 'Rozpatrzona (zamknięta)',
};

export const COMPLAINT_STATUS_TONES: Record<ComplaintStatus, StatusTone> = {
	OPEN: 'danger',
	IN_REVIEW: 'warning',
	CLOSED: 'neutral',
};

export const COMPLAINT_DECISION_LABELS: Record<ComplaintDecision, string> = {
	UPHELD: 'Reklamacja uznana',
	REJECTED: 'Reklamacja odrzucona',
};

export const DECISION_CHANNEL_LABELS: Record<DecisionChannel, string> = {
	APP: 'Aplikacja',
	LINK: 'Link SMS',
	CONSULTANT: 'Konsultant / Admin',
};
