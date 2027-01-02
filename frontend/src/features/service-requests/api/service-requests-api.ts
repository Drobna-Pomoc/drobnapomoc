import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listMyClients } from '@/api/generated/caregivers';
import type {
	CaregiverClientLink,
	CaregiverClientLinkList,
} from '@/api/generated/caregivers-model';
import {
	adminAcceptOffer,
	adminRejectOffer,
	listMyOffers,
	listOffersForMyServiceRequest,
	listOffersForServiceRequest,
	withdrawOffer,
} from '@/api/generated/offers';
import type { Offer, OfferList } from '@/api/generated/offers-model';
import {
	adminCancelServiceRequest,
	cancelMyServiceRequest,
	createServiceRequest,
	getMyServiceRequest,
	getOpenServiceRequest,
	getServiceRequest,
	listAllServiceRequests,
	listMyServiceRequests,
	listOpenServiceRequests,
} from '@/api/generated/service-requests';
import type {
	CancelServiceRequestInput,
	CreateServiceRequestInput,
	ListAllServiceRequestsParams,
	ListMyServiceRequestsParams,
	ListOpenServiceRequestsParams,
	PageInfo,
	ServiceRequest,
	ServiceRequestList,
	ServiceRequestListing,
	ServiceRequestListingList,
} from '@/api/generated/service-requests-model';
import { ensureCsrfToken, getCsrfHeaders, unwrapApiResponse } from '@/lib/api-client';
import { isCancellableServiceRequestStatus } from '../utils/constants';

export const serviceRequestsKeys = {
	all: ['service-requests'] as const,
	myListBase: ['service-requests', 'my-list'] as const,
	myList: (params?: ListMyServiceRequestsParams) =>
		[...serviceRequestsKeys.myListBase, params ?? {}] as const,
	myDetail: (requestId: number | null) =>
		[...serviceRequestsKeys.all, 'my-detail', requestId] as const,
	activeCaregiverClients: () =>
		[...serviceRequestsKeys.all, 'active-caregiver-clients'] as const,
	openListingsBase: ['service-requests', 'open-listings'] as const,
	openListings: (params?: ListOpenServiceRequestsParams) =>
		[...serviceRequestsKeys.openListingsBase, params ?? {}] as const,
	adminListBase: ['service-requests', 'admin-list'] as const,
	adminList: (params?: ListAllServiceRequestsParams) =>
		[...serviceRequestsKeys.adminListBase, params ?? {}] as const,
	adminDetail: (requestId: number) =>
		[...serviceRequestsKeys.all, 'admin-detail', requestId] as const,
};

export interface MyServiceRequestsPageResult {
	requests: ServiceRequest[];
	pageInfo: PageInfo | null;
	pendingOffersByRequestId: Record<number, number>;
}

export interface OpenListingsAndOffersResult {
	listings: ServiceRequestListing[];
	pageInfo: PageInfo | null;
	myOffers: Offer[];
}

export async function fetchMyServiceRequestsPage(
	params?: ListMyServiceRequestsParams
): Promise<ServiceRequestList> {
	return unwrapApiResponse<ServiceRequestList>(() => listMyServiceRequests(params), {
		fallbackError: 'Nie udało się pobrać listy zleceń. Spróbuj ponownie.',
	});
}

export async function fetchMyServiceRequests(
	params?: ListMyServiceRequestsParams
): Promise<ServiceRequest[]> {
	const result = await fetchMyServiceRequestsPage(params);
	return result.data;
}

export async function fetchMyServiceRequest(requestId: number): Promise<ServiceRequest> {
	return unwrapApiResponse<ServiceRequest>(() => getMyServiceRequest(requestId), {
		fallbackError: 'Nie udało się pobrać szczegółów zlecenia. Spróbuj ponownie.',
	});
}

export async function submitServiceRequest(
	input: CreateServiceRequestInput
): Promise<ServiceRequest> {
	await ensureCsrfToken();
	return unwrapApiResponse<ServiceRequest>(
		() => createServiceRequest(input, { headers: getCsrfHeaders() }),
		{
			expectedStatus: 201,
			fallbackError: 'Nie udało się wysłać zlecenia',
		}
	);
}

export async function cancelClientServiceRequest(
	requestId: number,
	input: CancelServiceRequestInput
): Promise<ServiceRequest> {
	return unwrapApiResponse<ServiceRequest>(
		() => cancelMyServiceRequest(requestId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się anulować zlecenia.',
		}
	);
}

export async function fetchOpenServiceRequests(
	params?: ListOpenServiceRequestsParams
): Promise<ServiceRequestListingList> {
	return unwrapApiResponse<ServiceRequestListingList>(
		() => listOpenServiceRequests(params),
		{
			fallbackError: 'Nie udało się pobrać dostępnych zleceń. Spróbuj ponownie.',
		}
	);
}

export async function fetchOpenServiceRequest(
	serviceRequestId: number
): Promise<ServiceRequestListing> {
	return unwrapApiResponse<ServiceRequestListing>(
		() => getOpenServiceRequest(serviceRequestId),
		{
			fallbackError: 'Nie udało się pobrać szczegółów zgłoszenia.',
		}
	);
}

export async function fetchAdminServiceRequests(
	params?: ListAllServiceRequestsParams
): Promise<ServiceRequestList> {
	return unwrapApiResponse<ServiceRequestList>(() => listAllServiceRequests(params), {
		fallbackError: 'Nie udało się pobrać listy zgłoszeń. Spróbuj ponownie.',
	});
}

export async function fetchAdminServiceRequest(serviceRequestId: number): Promise<ServiceRequest> {
	return unwrapApiResponse<ServiceRequest>(() => getServiceRequest(serviceRequestId), {
		fallbackError: 'Nie udało się pobrać szczegółów zgłoszenia.',
	});
}

export async function cancelAdminServiceRequest(
	serviceRequestId: number,
	input: CancelServiceRequestInput
): Promise<ServiceRequest> {
	return unwrapApiResponse<ServiceRequest>(
		() => adminCancelServiceRequest(serviceRequestId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się anulować zgłoszenia.',
		}
	);
}

export async function fetchAdminServiceRequestOffers(serviceRequestId: number): Promise<Offer[]> {
	const result = await unwrapApiResponse<OfferList>(
		() => listOffersForServiceRequest(serviceRequestId),
		{
			fallbackError: 'Nie udało się pobrać ofert dla tego zgłoszenia.',
		}
	);
	return result.data;
}

export async function acceptAdminServiceRequestOffer(
	serviceRequestId: number,
	offerId: number
): Promise<Offer> {
	return unwrapApiResponse<Offer>(
		() => adminAcceptOffer(serviceRequestId, offerId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zaakceptować oferty.',
		}
	);
}

export async function rejectAdminServiceRequestOffer(
	serviceRequestId: number,
	offerId: number
): Promise<Offer> {
	return unwrapApiResponse<Offer>(
		() => adminRejectOffer(serviceRequestId, offerId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się odrzucić oferty.',
		}
	);
}

export async function withdrawContractorOffer(offerId: number): Promise<Offer> {
	return unwrapApiResponse<Offer>(
		() => withdrawOffer(offerId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się wycofać oferty.',
		}
	);
}

async function fetchMyServiceRequestsWithPendingOffers(
	params?: ListMyServiceRequestsParams
): Promise<MyServiceRequestsPageResult> {
	const result = await fetchMyServiceRequestsPage(params);
	const loadedRequests = result.data;
	const openRequests = loadedRequests.filter((req) =>
		isCancellableServiceRequestStatus(req.status)
	);
	const offerCounts = await Promise.all(
		openRequests.map(async (req) => {
			try {
				const offersRes = await unwrapApiResponse<OfferList>(
					() => listOffersForMyServiceRequest(req.id),
					{ fallbackError: 'Nie udało się pobrać listy ofert.' }
				);
				const count = offersRes.data.filter((offer) => offer.status === 'SUBMITTED').length;
				return [req.id, count] as const;
			} catch {
				return [req.id, 0] as const;
			}
		})
	);
	return {
		requests: loadedRequests,
		pageInfo: result.page ?? null,
		pendingOffersByRequestId: Object.fromEntries(offerCounts),
	};
}

export function useMyServiceRequestsQuery(
	params?: ListMyServiceRequestsParams,
	enabled = true
) {
	return useQuery({
		queryKey: serviceRequestsKeys.myList(params),
		queryFn: () => fetchMyServiceRequestsWithPendingOffers(params),
		enabled,
		placeholderData: keepPreviousData,
	});
}

export function useMyServiceRequestQuery(
	requestId: number | null,
	initialRequest?: ServiceRequest
) {
	return useQuery({
		queryKey: serviceRequestsKeys.myDetail(requestId),
		queryFn: () => fetchMyServiceRequest(requestId!),
		enabled: requestId !== null,
		initialData:
			initialRequest != null && initialRequest.id === requestId ? initialRequest : undefined,
	});
}

export function useActiveCaregiverClients(enabled: boolean) {
	return useQuery({
		queryKey: serviceRequestsKeys.activeCaregiverClients(),
		queryFn: async (): Promise<CaregiverClientLink[]> => {
			const res = await unwrapApiResponse<CaregiverClientLinkList>(
				() => listMyClients({ status: 'ACTIVE' }),
				{ fallbackError: 'Nie udało się pobrać listy podopiecznych.' }
			);
			return res.data;
		},
		enabled,
	});
}

export function useSubmitServiceRequest() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: CreateServiceRequestInput) => submitServiceRequest(input),
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: serviceRequestsKeys.myListBase });
		},
	});
}

export function useCancelClientServiceRequest() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			requestId,
			input,
		}: {
			requestId: number;
			input: CancelServiceRequestInput;
		}) => cancelClientServiceRequest(requestId, input),
		onSuccess: (cancelled) => {
			queryClient.setQueryData(serviceRequestsKeys.myDetail(cancelled.id), cancelled);
			void queryClient.invalidateQueries({ queryKey: serviceRequestsKeys.myListBase });
		},
	});
}

export function useOpenServiceRequestsAndOffers(
	params: ListOpenServiceRequestsParams,
	validationError: string | null
) {
	return useQuery<OpenListingsAndOffersResult>({
		queryKey: serviceRequestsKeys.openListings(params),
		queryFn: async () => {
			const [requestsRes, offersRes] = await Promise.all([
				fetchOpenServiceRequests(params),
				unwrapApiResponse<OfferList>(() => listMyOffers({ size: 100 }), {
					fallbackError: 'Nie udało się pobrać ofert.',
				}).catch(() => ({ data: [] as Offer[] })),
			]);
			return {
				listings: requestsRes.data,
				pageInfo: requestsRes.page ?? null,
				myOffers: offersRes.data,
			};
		},
		enabled: validationError === null,
		placeholderData: keepPreviousData,
	});
}

export function useAdminServiceRequestsQuery(
	params: ListAllServiceRequestsParams,
	validationError: string | null
) {
	return useQuery({
		queryKey: serviceRequestsKeys.adminList(params),
		queryFn: () => fetchAdminServiceRequests(params),
		enabled: validationError === null,
		placeholderData: keepPreviousData,
	});
}
