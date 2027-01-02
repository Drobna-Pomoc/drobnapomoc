import type { CaregiverLinkStatus } from '@/api/generated/caregivers-model';
import {
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
} from '@/lib/status-labels';
import type { StatusTone } from '@/types/common';

export {
	SERVICE_REQUEST_STATUS_LABELS as CLIENT_HISTORY_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES as CLIENT_HISTORY_STATUS_TONES,
};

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
