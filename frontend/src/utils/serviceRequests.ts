import type {
	NotifyTarget,
	RequestChannel,
	ServiceRequestStatus,
} from '../api/generated/service-requests-model';

export type StatusTone = 'info' | 'warning' | 'success' | 'danger' | 'neutral';

export const ACTIVE_SERVICE_REQUEST_STATUSES: readonly ServiceRequestStatus[] = [
	'NEW',
	'PRICED',
	'ACCEPTED',
	'IN_PROGRESS',
	'WORK_CONFIRMED',
	'UNDER_REVIEW',
	'DISPUTED',
];

export const HISTORICAL_SERVICE_REQUEST_STATUSES: readonly ServiceRequestStatus[] = [
	'COMPLETED',
	'CANCELLED',
	'EXPIRED',
];

export const SERVICE_REQUEST_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
	NEW: 'Nowe',
	PRICED: 'Wycenione',
	ACCEPTED: 'Oferta zaakceptowana',
	IN_PROGRESS: 'W realizacji',
	WORK_CONFIRMED: 'Praca potwierdzona',
	COMPLETED: 'Zakończone',
	DISPUTED: 'Reklamacja',
	UNDER_REVIEW: 'W weryfikacji',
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
	UNDER_REVIEW: 'danger',
	EXPIRED: 'neutral',
	CANCELLED: 'neutral',
};

export const SERVICE_REQUEST_ACTION_HINTS: Partial<Record<ServiceRequestStatus, string>> = {
	NEW: 'Oczekuje na wycenę i oferty wykonawców',
	PRICED: 'Sprawdź oferty wykonawców',
	ACCEPTED: 'Kod wizyty gotowy — oczekuje na wizytę',
	IN_PROGRESS: 'W trakcie — po zakończeniu potwierdź wykonanie',
	WORK_CONFIRMED: 'Oceń jakość wykonanej usługi',
	UNDER_REVIEW: 'Zgłoszenie weryfikowane przez konsultanta',
	DISPUTED: 'Otwarta reklamacja — sprawdź status',
};

export const REQUEST_CHANNEL_LABELS: Record<RequestChannel, string> = {
	WEB_FORM: 'Formularz internetowy',
	PHONE: 'Telefonicznie',
};

export const NOTIFY_TARGET_LABELS: Record<NotifyTarget, string> = {
	CLIENT: 'Klient (osoba z formularza)',
	CAREGIVER: 'Opiekun',
};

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

export function getProgressStepIndex(status: ServiceRequestStatus): number {
	return SERVICE_REQUEST_PROGRESS_STEPS.findIndex((step) => step.status === status);
}

export function isActiveServiceRequestStatus(status: ServiceRequestStatus): boolean {
	return ACTIVE_SERVICE_REQUEST_STATUSES.includes(status);
}

export function isCancellableServiceRequestStatus(status: ServiceRequestStatus): boolean {
	return status === 'NEW' || status === 'PRICED';
}

export function formatPln(minor: number): string {
	const zl = minor / 100;
	return Number.isInteger(zl) ? `${zl} zł` : `${zl.toFixed(2).replace('.', ',')} zł`;
}

export function formatDateTime(iso: string): string {
	return new Intl.DateTimeFormat('pl-PL', {
		dateStyle: 'medium',
		timeStyle: 'short',
	}).format(new Date(iso));
}

export function formatClientName(client: { firstName: string; lastName: string }): string {
	return `${client.firstName} ${client.lastName}`.trim();
}
