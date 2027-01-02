import { useEffect, useMemo } from 'react';
import {
	keepPreviousData,
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';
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
} from '@/api/generated/offers';
import type {
	CreateOfferInput,
	ListMyOffersParams,
	Offer,
	OfferList,
} from '@/api/generated/offers-model';
import {
	getOpenServiceRequest,
	listAllServiceRequests,
} from '@/api/generated/service-requests';
import type {
	ServiceRequestList,
	ServiceRequestListing,
} from '@/api/generated/service-requests-model';
import {
	ApiError,
	SERVER_CONNECTION_ERROR,
	getCsrfHeaders,
	getErrorMessage,
	unwrapApiResponse,
} from '@/lib/api-client';
import { useNotifications } from '@/stores/notifications';

const EMPTY_OFFERS: Offer[] = [];
const LOAD_OFFERS_ERROR = 'Nie udało się pobrać ofert wykonawców. Spróbuj ponownie.';

export const offersKeys = {
	all: ['offers'] as const,
	forMyRequest: (serviceRequestId: number) =>
		[...offersKeys.all, 'for-my-request', serviceRequestId] as const,
	myList: (params?: ListMyOffersParams) => [...offersKeys.all, 'my-list', params ?? {}] as const,
	adminList: (requestId: number | null) =>
		[...offersKeys.all, 'admin-list', { requestId }] as const,
};

export async function fetchOffersForMyRequest(serviceRequestId: number): Promise<Offer[]> {
	const result = await unwrapApiResponse<OfferList>(
		() => listOffersForMyServiceRequest(serviceRequestId),
		{
			fallbackError: LOAD_OFFERS_ERROR,
		}
	);
	return result.data;
}

export async function fetchOfferForMyRequest(
	serviceRequestId: number,
	offerId: number
): Promise<Offer> {
	return unwrapApiResponse<Offer>(
		() => getOfferForMyServiceRequest(serviceRequestId, offerId),
		{
			fallbackError: 'Nie udało się pobrać szczegółów oferty. Spróbuj ponownie.',
		}
	);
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

export async function fetchOpenListingForOffer(
	serviceRequestId: number
): Promise<ServiceRequestListing> {
	return unwrapApiResponse<ServiceRequestListing>(
		() => getOpenServiceRequest(serviceRequestId),
		{
			fallbackError: 'Nie udało się pobrać szczegółów zlecenia.',
		}
	);
}

export async function withdrawMyOffer(offerId: number): Promise<Offer> {
	return unwrapApiResponse<Offer>(() => withdrawOffer(offerId, { headers: getCsrfHeaders() }), {
		fallbackError: 'Nie udało się wycofać oferty.',
	});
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

export async function fetchAdminOffersAggregated(requestId: number | null): Promise<Offer[]> {
	if (requestId != null) {
		return fetchAdminServiceRequestOffers(requestId);
	}
	const requestsRes = await unwrapApiResponse<ServiceRequestList>(
		() => listAllServiceRequests({ size: 20 }),
		{
			fallbackError: 'Nie udało się pobrać listy zgłoszeń.',
		}
	);
	const offerLists = await Promise.all(
		requestsRes.data.map((req) =>
			fetchAdminServiceRequestOffers(req.id).catch(() => [] as Offer[])
		)
	);
	return offerLists
		.flat()
		.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
}

function getOfferSortRank(status: Offer['status']): number {
	if (status === 'ACCEPTED') {
		return 0;
	}
	if (status === 'SUBMITTED') {
		return 1;
	}
	return 2;
}

export function getRequestOffersQueryOptions(serviceRequestId: number) {
	return queryOptions({
		queryKey: offersKeys.forMyRequest(serviceRequestId),
		queryFn: () => fetchOffersForMyRequest(serviceRequestId),
	});
}

export function useRequestOffers(options: {
	serviceRequestId: number;
	reloadKey?: number;
	onPendingCountChange?: (requestId: number, pendingCount: number) => void;
}) {
	const { serviceRequestId, reloadKey = 0, onPendingCountChange } = options;
	const queryClient = useQueryClient();

	const query = useQuery({
		queryKey: [...offersKeys.forMyRequest(serviceRequestId), reloadKey],
		queryFn: () => fetchOffersForMyRequest(serviceRequestId),
	});

	const rawOffers = query.data ?? EMPTY_OFFERS;

	useEffect(() => {
		if (query.data) {
			const pendingCount = query.data.filter((item) => item.status === 'SUBMITTED').length;
			onPendingCountChange?.(serviceRequestId, pendingCount);
		}
	}, [query.data, serviceRequestId, onPendingCountChange]);

	const sortedOffers = useMemo(
		() => [...rawOffers].sort((a, b) => getOfferSortRank(a.status) - getOfferSortRank(b.status)),
		[rawOffers]
	);

	const decideMutation = useMutation({
		mutationFn: async ({ type, offerId }: { type: 'accept' | 'reject'; offerId: number }) =>
			type === 'accept'
				? acceptClientOffer(serviceRequestId, offerId)
				: rejectClientOffer(serviceRequestId, offerId),
		onSuccess: (updatedOffer, variables) => {
			queryClient.setQueryData<Offer[]>(
				[...offersKeys.forMyRequest(serviceRequestId), reloadKey],
				(prev) => {
					const nextOffers = (prev ?? []).map((item) => {
						if (item.id === updatedOffer.id) {
							return updatedOffer;
						}
						if (variables.type === 'accept' && item.status === 'SUBMITTED') {
							return { ...item, status: 'REJECTED' as const };
						}
						return item;
					});
					const nextPendingCount = nextOffers.filter(
						(item) => item.status === 'SUBMITTED'
					).length;
					onPendingCountChange?.(serviceRequestId, nextPendingCount);
					return nextOffers;
				}
			);
			void queryClient.invalidateQueries({
				queryKey: ['service-requests'],
				refetchType: 'inactive',
			});
			void queryClient.invalidateQueries({
				queryKey: ['assignments'],
				refetchType: 'inactive',
			});
			useNotifications.getState().addNotification({
				type: 'success',
				title:
					variables.type === 'accept'
						? 'Zaakceptowano ofertę wykonawcy'
						: 'Odrzucono ofertę wykonawcy',
			});
		},
	});

	const error = query.error
		? query.error instanceof ApiError && query.error.status === 0
			? SERVER_CONNECTION_ERROR
			: LOAD_OFFERS_ERROR
		: null;

	return {
		offers: sortedOffers,
		isLoading: query.isLoading,
		error,
		retryLoad: () => {
			void query.refetch();
		},
		decideOnOffer: (type: 'accept' | 'reject', offerId: number) =>
			decideMutation.mutateAsync({ type, offerId }),
		isDeciding: decideMutation.isPending,
	};
}

export function useMyOffers(params?: ListMyOffersParams) {
	const query = useQuery({
		queryKey: offersKeys.myList(params),
		queryFn: () => fetchMyOffers(params),
		placeholderData: keepPreviousData,
	});

	return {
		data: query.data ?? null,
		isLoading: query.isLoading,
		error: query.error ? getErrorMessage(query.error) : null,
		reload: () => {
			void query.refetch();
		},
	};
}

export function useWithdrawMyOffer() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: withdrawMyOffer,
		onSuccess: (updated) => {
			queryClient.setQueriesData<OfferList>(
				{ queryKey: [...offersKeys.all, 'my-list'] },
				(prev) =>
					prev
						? {
								...prev,
								data: prev.data.map((item) =>
									item.id === updated.id ? updated : item
								),
							}
						: prev
			);
			void queryClient.invalidateQueries({
				queryKey: [...offersKeys.all, 'my-list'],
				refetchType: 'inactive',
			});
			void queryClient.invalidateQueries({
				queryKey: ['service-requests'],
				refetchType: 'inactive',
			});
			useNotifications.getState().addNotification({
				type: 'success',
				title: 'Wycofano ofertę',
			});
		},
	});
}

export function useNegotiateOffer() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			serviceRequestId,
			existingActiveOfferId,
			input,
		}: {
			serviceRequestId: number;
			existingActiveOfferId: number | null;
			input: CreateOfferInput;
		}) => negotiateContractorOffer(serviceRequestId, existingActiveOfferId, input),
		onSuccess: ({ withdrawnOffer, newOffer }) => {
			queryClient.setQueriesData<OfferList>(
				{ queryKey: [...offersKeys.all, 'my-list'] },
				(prev) => {
					if (!prev) {
						return prev;
					}
					const updated = withdrawnOffer
						? prev.data.map((item) =>
								item.id === withdrawnOffer.id ? withdrawnOffer : item
							)
						: prev.data;
					return { ...prev, data: [newOffer, ...updated] };
				}
			);
			void queryClient.invalidateQueries({
				queryKey: [...offersKeys.all, 'my-list'],
				refetchType: 'inactive',
			});
			void queryClient.invalidateQueries({
				queryKey: ['service-requests'],
				refetchType: 'inactive',
			});
			useNotifications.getState().addNotification({
				type: 'success',
				title: 'Złożono ofertę',
			});
		},
	});
}

export function useAdminOffers(requestId: number | null) {
	const query = useQuery({
		queryKey: offersKeys.adminList(requestId),
		queryFn: () => fetchAdminOffersAggregated(requestId),
		placeholderData: keepPreviousData,
	});

	return {
		offers: query.data ?? EMPTY_OFFERS,
		isLoading: query.isLoading,
		error: query.error ? getErrorMessage(query.error) : null,
		reload: () => {
			void query.refetch();
		},
	};
}

export function useAdminOfferDecision() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({
			type,
			serviceRequestId,
			offerId,
		}: {
			type: 'accept' | 'reject';
			serviceRequestId: number;
			offerId: number;
		}) =>
			type === 'accept'
				? acceptAdminOffer(serviceRequestId, offerId)
				: rejectAdminOffer(serviceRequestId, offerId),
		onSuccess: (updated, variables) => {
			queryClient.setQueriesData<Offer[]>(
				{ queryKey: [...offersKeys.all, 'admin-list'] },
				(prev) =>
					prev
						? prev.map((item) => {
								if (item.id === updated.id) {
									return updated;
								}
								if (
									variables.type === 'accept' &&
									item.serviceRequestId === updated.serviceRequestId &&
									item.status === 'SUBMITTED'
								) {
									return { ...item, status: 'REJECTED' as const };
								}
								return item;
							})
						: prev
			);
			void queryClient.invalidateQueries({
				queryKey: [...offersKeys.all, 'admin-list'],
				refetchType: 'inactive',
			});
			void queryClient.invalidateQueries({
				queryKey: ['service-requests'],
				refetchType: 'inactive',
			});
			void queryClient.invalidateQueries({
				queryKey: ['assignments'],
				refetchType: 'inactive',
			});
			void queryClient.invalidateQueries({
				queryKey: ['consultant'],
				refetchType: 'inactive',
			});
			useNotifications.getState().addNotification({
				type: 'success',
				title:
					variables.type === 'accept'
						? 'Zaakceptowano ofertę w imieniu klienta'
						: 'Odrzucono ofertę w imieniu klienta',
			});
		},
	});
}
