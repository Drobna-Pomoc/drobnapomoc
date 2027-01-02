import type { ComplaintStatus } from '@/api/generated/complaints-model';
import {
	COMPLAINT_DECISION_LABELS,
	COMPLAINT_STATUS_LABELS,
	COMPLAINT_STATUS_TONES,
} from '@/lib/status-labels';

export { COMPLAINT_DECISION_LABELS, COMPLAINT_STATUS_LABELS, COMPLAINT_STATUS_TONES };

export const COMPLAINT_STATUSES: readonly ComplaintStatus[] = ['OPEN', 'IN_REVIEW', 'CLOSED'];
