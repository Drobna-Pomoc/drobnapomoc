import type { Offer, OfferStatus } from '@/api/generated/offers-model';
import type { ServiceRequestListing } from '@/api/generated/service-requests-model';
import {
	DECISION_CHANNEL_LABELS,
	OFFER_STATUS_LABELS,
	OFFER_STATUS_TONES,
} from '@/lib/status-labels';

export { DECISION_CHANNEL_LABELS, OFFER_STATUS_LABELS, OFFER_STATUS_TONES };

export const OFFER_STATUSES: readonly OfferStatus[] = [
	'SUBMITTED',
	'ACCEPTED',
	'REJECTED',
	'WITHDRAWN',
	'CANCELLED',
];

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
