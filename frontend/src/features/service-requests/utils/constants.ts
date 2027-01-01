import type { Offer, OfferStatus } from '@/api/generated/offers-model';
import type {
	DecisionChannel,
	NotifyTarget,
	RequestChannel,
	ServiceRequestListing,
	ServiceRequestStatus,
} from '@/api/generated/service-requests-model';
import type { StatusTone } from '@/types/common';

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
	'RESOLVED',
	'CANCELLED',
	'EXPIRED',
];

export const ALL_SERVICE_REQUEST_STATUSES: readonly ServiceRequestStatus[] = [
	...ACTIVE_SERVICE_REQUEST_STATUSES,
	...HISTORICAL_SERVICE_REQUEST_STATUSES,
];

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

export const SR_OFFER_STATUS_LABELS: Record<OfferStatus, string> = {
	SUBMITTED: 'Oczekuje na decyzję',
	ACCEPTED: 'Zaakceptowana',
	REJECTED: 'Odrzucona',
	WITHDRAWN: 'Wycofana przez wykonawcę',
	CANCELLED: 'Anulowana',
};

export const SR_OFFER_STATUS_TONES: Record<OfferStatus, StatusTone> = {
	SUBMITTED: 'warning',
	ACCEPTED: 'success',
	REJECTED: 'danger',
	WITHDRAWN: 'neutral',
	CANCELLED: 'neutral',
};

export const SR_DECISION_CHANNEL_LABELS: Record<DecisionChannel, string> = {
	APP: 'Aplikacja',
	LINK: 'Link SMS',
	CONSULTANT: 'Konsultant / Admin',
};

export const REQUEST_NOT_FOUND_ERROR =
	'Nie znaleziono takiego zlecenia lub nie masz do niego dostępu.';

export function formatPendingOffersBadgeLabel(count: number): string {
	return count === 1 ? 'Nowa oferta wykonawcy!' : `Nowe oferty wykonawców (${count})!`;
}

export function isActiveServiceRequestStatus(status: ServiceRequestStatus): boolean {
	return ACTIVE_SERVICE_REQUEST_STATUSES.includes(status);
}

export function isCancellableServiceRequestStatus(status: ServiceRequestStatus): boolean {
	return status === 'NEW' || status === 'PRICED';
}

export function hasActiveAssignmentStatus(status: ServiceRequestStatus): boolean {
	return (
		status === 'ACCEPTED' ||
		status === 'IN_PROGRESS' ||
		status === 'WORK_CONFIRMED' ||
		status === 'UNDER_REVIEW' ||
		status === 'COMPLETED' ||
		status === 'DISPUTED' ||
		status === 'RESOLVED'
	);
}

export interface ServiceRequestOfferProposalTarget {
	serviceRequestId: number;
	categoryName: string;
	location?: string;
	estimateMinMinor?: number;
	estimateMaxMinor?: number;
	preferredFrom?: string;
	preferredTo?: string;
	activeOffer?: Offer;
	previousOffer?: Offer;
}

export function buildOfferTargetFromListing(
	listing: ServiceRequestListing,
	categoryName: string,
	location: string | undefined,
	activeOffer?: Offer,
	previousOffer?: Offer
): ServiceRequestOfferProposalTarget {
	return {
		serviceRequestId: listing.id,
		categoryName,
		location,
		estimateMinMinor: listing.estimateMinMinor,
		estimateMaxMinor: listing.estimateMaxMinor,
		preferredFrom: listing.preferredFrom,
		preferredTo: listing.preferredTo,
		activeOffer,
		previousOffer,
	};
}
