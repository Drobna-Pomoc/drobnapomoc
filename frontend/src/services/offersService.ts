import {
	acceptOffer,
	adminAcceptOffer,
	adminRejectOffer,
	getMyOffer,
	getOffer,
	getOfferForMyServiceRequest,
	listMyOffers,
	listOffersForMyServiceRequest,
	listOffersForServiceRequest,
	rejectOffer,
	submitOffer,
	withdrawOffer,
} from '../api/generated/offers';
import type {
	CreateOfferInput,
	ListMyOffersParams,
	Offer,
	OfferList,
} from '../api/generated/offers-model';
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

export async function fetchOfferForMyRequest(
	serviceRequestId: number,
	offerId: number
): Promise<Offer> {
	return unwrapApiResponse<Offer>(() => getOfferForMyServiceRequest(serviceRequestId, offerId), {
		fallbackError: 'Nie udało się pobrać szczegółów oferty. Spróbuj ponownie.',
	});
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

export async function submitContractorOffer(
	serviceRequestId: number,
	input: CreateOfferInput
): Promise<Offer> {
	return unwrapApiResponse<Offer>(
		() => submitOffer(serviceRequestId, input, { headers: getCsrfHeaders() }),
		{
			expectedStatus: 201,
			fallbackError: 'Nie udało się złożyć oferty.',
		}
	);
}

export async function fetchMyOffers(params?: ListMyOffersParams): Promise<OfferList> {
	return unwrapApiResponse<OfferList>(() => listMyOffers(params), {
		fallbackError: 'Nie udało się pobrać listy Twoich ofert. Spróbuj ponownie.',
	});
}

export async function fetchMyOffer(offerId: number): Promise<Offer> {
	return unwrapApiResponse<Offer>(() => getMyOffer(offerId), {
		fallbackError: 'Nie udało się pobrać szczegółów oferty.',
	});
}

export async function withdrawMyOffer(offerId: number): Promise<Offer> {
	return unwrapApiResponse<Offer>(
		() => withdrawOffer(offerId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się wycofać oferty.',
		}
	);
}

export async function negotiateContractorOffer(
	serviceRequestId: number,
	existingActiveOfferId: number | null,
	input: CreateOfferInput
): Promise<{ withdrawnOffer?: Offer; newOffer: Offer }> {
	let withdrawnOffer: Offer | undefined;
	if (existingActiveOfferId != null) {
		withdrawnOffer = await withdrawMyOffer(existingActiveOfferId);
	}
	const newOffer = await submitContractorOffer(serviceRequestId, input);
	return { withdrawnOffer, newOffer };
}

export async function fetchAdminServiceRequestOffers(serviceRequestId: number): Promise<Offer[]> {
	const result = await unwrapApiResponse<OfferList>(
		() => listOffersForServiceRequest(serviceRequestId),
		{
			fallbackError: 'Nie udało się pobrać ofert dla zgłoszenia.',
		}
	);
	return result.data;
}

export async function fetchAdminOffer(offerId: number): Promise<Offer> {
	return unwrapApiResponse<Offer>(() => getOffer(offerId), {
		fallbackError: 'Nie udało się pobrać szczegółów oferty.',
	});
}

export async function acceptAdminOffer(
	serviceRequestId: number,
	offerId: number
): Promise<Offer> {
	return unwrapApiResponse<Offer>(
		() => adminAcceptOffer(serviceRequestId, offerId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zaakceptować oferty w imieniu klienta.',
		}
	);
}

export async function rejectAdminOffer(
	serviceRequestId: number,
	offerId: number
): Promise<Offer> {
	return unwrapApiResponse<Offer>(
		() => adminRejectOffer(serviceRequestId, offerId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się odrzucić oferty w imieniu klienta.',
		}
	);
}
