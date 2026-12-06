import type {
	DecisionChannel,
	NotifyTarget,
	RequestChannel,
	ServiceRequestListing,
	ServiceRequestStatus,
} from '../api/generated/service-requests-model';
import type { Offer, OfferStatus } from '../api/generated/offers-model';
import type { AssignmentStatus } from '../api/generated/assignments-model';
import type {
	ComplaintDecision,
	ComplaintStatus,
} from '../api/generated/complaints-model';
import type { CaregiverLinkStatus } from '../api/generated/caregivers-model';
import type { ContractorVerificationStatus } from '../api/generated/contractors-model';
import type { City } from '../api/generated/dictionaries-model';

export const CLIENT_PHONE_PATTERN = /^(\+48)?[0-9]{9}$/;
export const POSTAL_CODE_PATTERN = /^[0-9]{2}-[0-9]{3}$/;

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
	'RESOLVED',
	'CANCELLED',
	'EXPIRED',
];

export const ALL_SERVICE_REQUEST_STATUSES: readonly ServiceRequestStatus[] = [
	...ACTIVE_SERVICE_REQUEST_STATUSES,
	...HISTORICAL_SERVICE_REQUEST_STATUSES,
];

export const OFFER_STATUSES: readonly OfferStatus[] = [
	'SUBMITTED',
	'ACCEPTED',
	'REJECTED',
	'WITHDRAWN',
	'CANCELLED',
];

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

export type ContractorSubView =
	| 'servicerequests'
	| 'offers'
	| 'assignments'
	| 'history'
	| 'profile';

export const CONTRACTOR_SUBVIEWS: { id: ContractorSubView; label: string }[] = [
	{ id: 'servicerequests', label: 'Dostępne zlecenia' },
	{ id: 'offers', label: 'Moje oferty' },
	{ id: 'assignments', label: 'Moje realizacje' },
	{ id: 'history', label: 'Historia realizacji' },
	{ id: 'profile', label: 'Profil wykonawcy' },
];

export const COMPLAINT_STATUSES: readonly ComplaintStatus[] = ['OPEN', 'IN_REVIEW', 'CLOSED'];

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

export const DECISION_CHANNEL_LABELS: Record<DecisionChannel, string> = {
	APP: 'Aplikacja',
	LINK: 'Link SMS',
	CONSULTANT: 'Konsultant / Admin',
};

export type AdminSubView =
	| 'servicerequests'
	| 'offers'
	| 'assignments'
	| 'contractors'
	| 'complaints';

export const ADMIN_SUBVIEWS: { id: AdminSubView; label: string }[] = [
	{ id: 'servicerequests', label: 'Zgłoszenia' },
	{ id: 'offers', label: 'Oferty' },
	{ id: 'assignments', label: 'Realizacje' },
	{ id: 'contractors', label: 'Wykonawcy' },
	{ id: 'complaints', label: 'Reklamacje' },
];

export type ConsultantSubView =
	| 'overview'
	| 'servicerequests'
	| 'new-request'
	| 'offers'
	| 'assignments'
	| 'complaints'
	| 'contractors'
	| 'consents';

export const CONSULTANT_SUBVIEWS: { id: ConsultantSubView; label: string }[] = [
	{ id: 'overview', label: 'Przegląd kolejki' },
	{ id: 'servicerequests', label: 'Zgłoszenia' },
	{ id: 'new-request', label: 'Nowe zgłoszenie' },
	{ id: 'offers', label: 'Oferty' },
	{ id: 'assignments', label: 'Realizacje (P1/P2)' },
	{ id: 'complaints', label: 'Reklamacje' },
	{ id: 'contractors', label: 'Wykonawcy' },
	{ id: 'consents', label: 'Zgody RODO' },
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

export function formatPendingOffersBadgeLabel(count: number): string {
	return count === 1 ? 'Nowa oferta wykonawcy!' : `Nowe oferty wykonawców (${count})!`;
}

export function isActiveServiceRequestStatus(status: ServiceRequestStatus): boolean {
	return ACTIVE_SERVICE_REQUEST_STATUSES.includes(status);
}

export function isActiveAssignmentStatus(status: AssignmentStatus): boolean {
	return ACTIVE_ASSIGNMENT_STATUSES.includes(status);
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

export function formatClientAddress(
	client: {
		street: string;
		houseNumber: string;
		apartmentNumber?: string;
		postalCode: string;
	},
	location?: string
): string {
	const housePart = client.apartmentNumber
		? `${client.houseNumber}/${client.apartmentNumber}`
		: client.houseNumber;
	const base = `${client.street} ${housePart}, ${client.postalCode}`;
	return location ? `${base} ${location}` : base;
}

export function findCityIdByDistrictId(cities: readonly City[], districtId: number): string {
	for (const city of cities) {
		if (city.districts.some((district) => district.id === districtId)) {
			return String(city.id);
		}
	}
	return '';
}

export function formatDistrictLocation(
	cities: readonly City[],
	districtId: number
): string | undefined {
	for (const city of cities) {
		const district = city.districts.find((d) => d.id === districtId);
		if (district) {
			return `${city.name} (${district.name})`;
		}
	}
	return undefined;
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

export function formatDurationMinutes(minutes: number): string {
	const hours = Math.floor(minutes / 60);
	const remainingMinutes = minutes % 60;
	if (hours === 0) {
		return `${remainingMinutes} min`;
	}
	if (remainingMinutes === 0) {
		return `${hours} godz.`;
	}
	return `${hours} godz. ${remainingMinutes} min`;
}

export function parsePlnToMinor(value: string): number | null {
	const normalized = value.trim().replace(/\s+/g, '').replace(',', '.');
	if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
		return null;
	}
	const amount = Number(normalized);
	if (!Number.isFinite(amount) || amount <= 0) {
		return null;
	}
	return Math.round(amount * 100);
}

export function formatMinorToPlnInput(minor: number): string {
	const zl = minor / 100;
	return Number.isInteger(zl) ? String(zl) : zl.toFixed(2);
}

export function toLocalDateTimePickerValue(iso: string): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return '';
	}
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	const hours = String(date.getHours()).padStart(2, '0');
	const minutes = String(date.getMinutes()).padStart(2, '0');
	return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export interface OfferProposalTarget {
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
): OfferProposalTarget {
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
