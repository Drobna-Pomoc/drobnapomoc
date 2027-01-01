import type { Offer, OfferStatus } from '@/api/generated/offers-model';
import type {
	DecisionChannel,
	ServiceRequestListing,
} from '@/api/generated/service-requests-model';
import type { StatusTone } from '@/types/common';

export const OFFER_STATUSES: readonly OfferStatus[] = [
	'SUBMITTED',
	'ACCEPTED',
	'REJECTED',
	'WITHDRAWN',
	'CANCELLED',
];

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

export const DECISION_CHANNEL_LABELS: Record<DecisionChannel, string> = {
	APP: 'Aplikacja',
	LINK: 'Link SMS',
	CONSULTANT: 'Konsultant / Admin',
};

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
