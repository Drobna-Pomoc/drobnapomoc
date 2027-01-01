import type { ComplaintDecision, ComplaintStatus } from '@/api/generated/complaints-model';
import type { StatusTone } from '@/types/common';

export const COMPLAINT_STATUSES: readonly ComplaintStatus[] = ['OPEN', 'IN_REVIEW', 'CLOSED'];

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
