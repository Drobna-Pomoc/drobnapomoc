import type { Offer } from '@/api/generated/offers-model';
import type {
	NotifyTarget,
	RequestChannel,
	ServiceRequestListing,
	ServiceRequestStatus,
} from '@/api/generated/service-requests-model';
import {
	DECISION_CHANNEL_LABELS,
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
} from '@/lib/status-labels';
import { formatClientName } from '@/utils/format';

export {
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
	OFFER_STATUS_LABELS as SR_OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES as SR_OFFER_STATUS_TONES,
	DECISION_CHANNEL_LABELS as SR_DECISION_CHANNEL_LABELS,
};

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

export function getClientPersonKey(client: {
	firstName: string;
	lastName: string;
	phone: string;
}): string {
	return `${formatClientName(client).toLowerCase()}|${client.phone.trim()}`;
}

export function buildClientFilterOptions(
	clients: readonly { firstName: string; lastName: string; phone: string }[]
): { key: string; label: string }[] {
	const personEntries: { key: string; name: string; phone: string }[] = [];
	const seenPersonKeys = new Set<string>();
	const nameCounts = new Map<string, number>();

	for (const client of clients) {
		const key = getClientPersonKey(client);
		if (!seenPersonKeys.has(key)) {
			seenPersonKeys.add(key);
			const name = formatClientName(client);
			const normalizedName = name.toLowerCase();
			nameCounts.set(normalizedName, (nameCounts.get(normalizedName) ?? 0) + 1);
			personEntries.push({ key, name, phone: client.phone });
		}
	}

	return personEntries.map((entry) => ({
		key: entry.key,
		label:
			(nameCounts.get(entry.name.toLowerCase()) ?? 0) > 1
				? `${entry.name} (${entry.phone})`
				: entry.name,
	}));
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
