import type { ContractorVerificationStatus } from '@/api/generated/contractors-model';
import type { StatusTone } from '@/types/common';

export const CONTRACTOR_VERIFICATION_STATUSES: readonly ContractorVerificationStatus[] = [
	'PENDING',
	'APPROVED',
	'REJECTED',
	'SUSPENDED',
];

export const CONTRACTOR_VERIFICATION_STATUS_LABELS: Record<
	ContractorVerificationStatus,
	string
> = {
	PENDING: 'Oczekuje na weryfikację',
	APPROVED: 'Zatwierdzony',
	REJECTED: 'Odrzucony',
	SUSPENDED: 'Zawieszony',
};

export const CONTRACTOR_VERIFICATION_STATUS_TONES: Record<
	ContractorVerificationStatus,
	StatusTone
> = {
	PENDING: 'warning',
	APPROVED: 'success',
	REJECTED: 'danger',
	SUSPENDED: 'neutral',
};
