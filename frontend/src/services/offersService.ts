import {
	acceptOffer,
	listOffersForMyServiceRequest,
	rejectOffer,
} from '../api/generated/offers';
import type { Offer, OfferList } from '../api/generated/offers-model';
import { getCsrfHeaders, unwrapApiResponse } from './apiHelpers';

export async function fetchOffersForMyRequest(serviceRequestId: number): Promise<Offer[]> {
	const result = await unwrapApiResponse<OfferList>(
		() => listOffersForMyServiceRequest(serviceRequestId),
		{
			fallbackError: 'Nie udało się pobrać ofert wykonawców. Spróbuj ponownie.',
		}
	);
	return result.data;
}

export async function acceptClientOffer(
	serviceRequestId: number,
	offerId: number
): Promise<Offer> {
	return unwrapApiResponse<Offer>(
		() => acceptOffer(serviceRequestId, offerId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zaakceptować oferty.',
		}
	);
}

export async function rejectClientOffer(
	serviceRequestId: number,
	offerId: number
): Promise<Offer> {
	return unwrapApiResponse<Offer>(
		() => rejectOffer(serviceRequestId, offerId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się odrzucić oferty.',
		}
	);
}
