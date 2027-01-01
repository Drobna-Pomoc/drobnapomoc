import type { ServiceRequestStatus } from '@/api/generated/service-requests-model';

export const SERVICE_REQUEST_PROGRESS_STEPS: readonly {
	status: ServiceRequestStatus;
	label: string;
}[] = [
	{ status: 'NEW', label: 'Zgłoszone' },
	{ status: 'PRICED', label: 'Wycenione' },
	{ status: 'ACCEPTED', label: 'Oferta wybrana' },
	{ status: 'IN_PROGRESS', label: 'W realizacji' },
	{ status: 'WORK_CONFIRMED', label: 'Praca potwierdzona' },
	{ status: 'COMPLETED', label: 'Zakończone' },
];

export interface ProgressStepperState {
	completedCount: number;
	currentIndex: number;
}

export function getProgressStepperState(
	status: ServiceRequestStatus
): ProgressStepperState | null {
	switch (status) {
		case 'NEW':
			return { completedCount: 1, currentIndex: -1 };
		case 'PRICED':
			return { completedCount: 2, currentIndex: -1 };
		case 'ACCEPTED':
		case 'IN_PROGRESS':
			return { completedCount: 3, currentIndex: 3 };
		case 'WORK_CONFIRMED':
			return { completedCount: 5, currentIndex: -1 };
		case 'COMPLETED':
			return { completedCount: 6, currentIndex: -1 };
		default:
			return null;
	}
}
