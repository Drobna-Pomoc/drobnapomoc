import { useMemo } from 'react';
import {
	keepPreviousData,
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';
import {
	acceptCaregiverLink,
	getMyClient,
	listMyCaregivers,
	listMyClients,
	rejectCaregiverLink,
	requestCaregiverLink,
	revokeMyCaregiver,
	revokeMyClientLink,
	updateMyClient,
} from '@/api/generated/caregivers';
import type {
	CaregiverClientInput,
	CaregiverClientLink,
	CaregiverClientLinkList,
	CaregiverLinkStatus,
	ClientCaregiverLink,
	ClientCaregiverLinkList,
	UpdateCaregiverClientInput,
} from '@/api/generated/caregivers-model';
import { listMyServiceRequests } from '@/api/generated/service-requests';
import type {
	ServiceRequest,
	ServiceRequestList,
} from '@/api/generated/service-requests-model';
import { getCsrfHeaders, getErrorMessage, unwrapApiResponse } from '@/lib/api-client';
import { useNotifications } from '@/stores/notifications';

const EMPTY_CLIENTS: CaregiverClientLink[] = [];
const EMPTY_CAREGIVERS: ClientCaregiverLink[] = [];

export const caregiversKeys = {
	all: ['caregivers'] as const,
	myClients: (status?: CaregiverLinkStatus) =>
		[...caregiversKeys.all, 'my-clients', { status: status ?? 'ALL' }] as const,
	myCaregivers: (status?: CaregiverLinkStatus) =>
		[...caregiversKeys.all, 'my-caregivers', { status: status ?? 'ALL' }] as const,
};

export async function fetchMyClients(
	status?: CaregiverLinkStatus
): Promise<CaregiverClientLink[]> {
	const result = await unwrapApiResponse<CaregiverClientLinkList>(
		() => listMyClients(status ? { status } : undefined),
		{
			fallbackError: 'Nie udało się pobrać listy podopiecznych. Spróbuj ponownie.',
		}
	);
	return result.data;
}

export async function fetchMyClient(linkId: number): Promise<CaregiverClientLink> {
	return unwrapApiResponse<CaregiverClientLink>(() => getMyClient(linkId), {
		fallbackError: 'Nie udało się pobrać szczegółów podopiecznego. Spróbuj ponownie.',
	});
}

export async function fetchClientRequestHistory(): Promise<ServiceRequest[]> {
	const result = await unwrapApiResponse<ServiceRequestList>(
		() => listMyServiceRequests({ size: 100 }),
		{
			fallbackError: 'Nie udało się pobrać historii zleceń podopiecznego.',
		}
	);
	return result.data;
}

export async function createCaregiverClient(
	input: CaregiverClientInput
): Promise<CaregiverClientLink> {
	return unwrapApiResponse<CaregiverClientLink>(
		() => requestCaregiverLink(input, { headers: getCsrfHeaders() }),
		{
			expectedStatus: 201,
			fallbackError: 'Nie udało się wysłać zaproszenia dla podopiecznego.',
		}
	);
}

export async function updateCaregiverClient(
	linkId: number,
	input: UpdateCaregiverClientInput
): Promise<CaregiverClientLink> {
	return unwrapApiResponse<CaregiverClientLink>(
		() => updateMyClient(linkId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zapisać zmian danych podopiecznego.',
		}
	);
}

export async function revokeCaregiverClient(linkId: number): Promise<CaregiverClientLink> {
	return unwrapApiResponse<CaregiverClientLink>(
		() => revokeMyClientLink(linkId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się odwołać powiązania z podopiecznym.',
		}
	);
}

export async function fetchMyCaregivers(
	status?: CaregiverLinkStatus
): Promise<ClientCaregiverLink[]> {
	const result = await unwrapApiResponse<ClientCaregiverLinkList>(
		() => listMyCaregivers(status ? { status } : undefined),
		{
			fallbackError: 'Nie udało się pobrać listy opiekunów. Spróbuj ponownie.',
		}
	);
	return result.data;
}

export async function acceptMyCaregiverLink(linkId: number): Promise<ClientCaregiverLink> {
	return unwrapApiResponse<ClientCaregiverLink>(
		() => acceptCaregiverLink(linkId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się potwierdzić zaproszenia od opiekuna.',
		}
	);
}

export async function rejectMyCaregiverLink(linkId: number): Promise<ClientCaregiverLink> {
	return unwrapApiResponse<ClientCaregiverLink>(
		() => rejectCaregiverLink(linkId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się odrzucić zaproszenia od opiekuna.',
		}
	);
}

export async function revokeMyCaregiverLink(linkId: number): Promise<ClientCaregiverLink> {
	return unwrapApiResponse<ClientCaregiverLink>(
		() => revokeMyCaregiver(linkId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się odebrać dostępu opiekunowi.',
		}
	);
}

export function getMyClientsQueryOptions(status?: CaregiverLinkStatus) {
	return queryOptions({
		queryKey: caregiversKeys.myClients(status),
		queryFn: () => fetchMyClients(status),
	});
}

export function getMyCaregiversQueryOptions(status?: CaregiverLinkStatus) {
	return queryOptions({
		queryKey: caregiversKeys.myCaregivers(status),
		queryFn: () => fetchMyCaregivers(status),
	});
}

const CLIENT_LINK_SORT_ORDER: Record<CaregiverLinkStatus, number> = {
	ACTIVE: 0,
	PENDING: 1,
	REJECTED: 2,
	REVOKED: 3,
};

const CAREGIVER_LINK_SORT_ORDER: Record<CaregiverLinkStatus, number> = {
	PENDING: 0,
	ACTIVE: 1,
	REJECTED: 2,
	REVOKED: 3,
};

export function useMyClients(options?: { status?: CaregiverLinkStatus; enabled?: boolean }) {
	const query = useQuery({
		...getMyClientsQueryOptions(options?.status),
		enabled: options?.enabled ?? true,
		placeholderData: keepPreviousData,
	});

	const links = useMemo(
		() =>
			query.data
				? [...query.data].sort(
						(a, b) => CLIENT_LINK_SORT_ORDER[a.status] - CLIENT_LINK_SORT_ORDER[b.status]
					)
				: EMPTY_CLIENTS,
		[query.data]
	);

	return {
		links,
		isLoading: query.isLoading,
		error: query.error ? getErrorMessage(query.error) : null,
		forceReload: () => {
			void query.refetch();
		},
	};
}

export function useCreateCaregiverClient() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: createCaregiverClient,
		onSuccess: (created) => {
			queryClient.setQueriesData<CaregiverClientLink[]>(
				{ queryKey: [...caregiversKeys.all, 'my-clients'] },
				(prev) => (prev ? [created, ...prev] : [created])
			);
			void queryClient.invalidateQueries({
				queryKey: [...caregiversKeys.all, 'my-clients'],
				refetchType: 'inactive',
			});
			void queryClient.invalidateQueries({
				queryKey: ['service-requests', 'active-caregiver-clients'],
				refetchType: 'inactive',
			});
			useNotifications.getState().addNotification({
				type: 'success',
				title: 'Dodano podopiecznego',
			});
		},
	});
}

export function useUpdateCaregiverClient() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({
			linkId,
			input,
		}: {
			linkId: number;
			input: UpdateCaregiverClientInput;
		}) => updateCaregiverClient(linkId, input),
		onSuccess: (updated) => {
			queryClient.setQueriesData<CaregiverClientLink[]>(
				{ queryKey: [...caregiversKeys.all, 'my-clients'] },
				(prev) => (prev ? prev.map((item) => (item.id === updated.id ? updated : item)) : prev)
			);
			void queryClient.invalidateQueries({
				queryKey: [...caregiversKeys.all, 'my-clients'],
				refetchType: 'inactive',
			});
			useNotifications.getState().addNotification({
				type: 'success',
				title: 'Zaktualizowano dane podopiecznego',
			});
		},
	});
}

export function useRefreshCaregiverClient() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: fetchMyClient,
		onSuccess: (refreshed) => {
			queryClient.setQueriesData<CaregiverClientLink[]>(
				{ queryKey: [...caregiversKeys.all, 'my-clients'] },
				(prev) =>
					prev ? prev.map((item) => (item.id === refreshed.id ? refreshed : item)) : prev
			);
		},
	});
}

export function useRevokeCaregiverClient() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: revokeCaregiverClient,
		onSuccess: (revoked) => {
			queryClient.setQueriesData<CaregiverClientLink[]>(
				{ queryKey: [...caregiversKeys.all, 'my-clients'] },
				(prev) => (prev ? prev.map((item) => (item.id === revoked.id ? revoked : item)) : prev)
			);
			void queryClient.invalidateQueries({
				queryKey: [...caregiversKeys.all, 'my-clients'],
				refetchType: 'inactive',
			});
			void queryClient.invalidateQueries({
				queryKey: ['service-requests', 'active-caregiver-clients'],
				refetchType: 'inactive',
			});
			useNotifications.getState().addNotification({
				type: 'success',
				title: 'Odwołano powiązanie z podopiecznym',
			});
		},
	});
}

export function useMyCaregivers(options?: { status?: CaregiverLinkStatus; enabled?: boolean }) {
	const query = useQuery({
		...getMyCaregiversQueryOptions(options?.status),
		enabled: options?.enabled ?? true,
		placeholderData: keepPreviousData,
	});

	const links = useMemo(
		() =>
			query.data
				? [...query.data].sort(
						(a, b) =>
							CAREGIVER_LINK_SORT_ORDER[a.status] -
							CAREGIVER_LINK_SORT_ORDER[b.status]
					)
				: EMPTY_CAREGIVERS,
		[query.data]
	);

	return {
		links,
		isLoading: query.isLoading,
		error: query.error ? getErrorMessage(query.error) : null,
		forceReload: () => {
			void query.refetch();
		},
	};
}

function useCaregiverLinkActionMutation(
	mutationFn: (linkId: number) => Promise<ClientCaregiverLink>
) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn,
		onSuccess: (updated) => {
			queryClient.setQueriesData<ClientCaregiverLink[]>(
				{ queryKey: [...caregiversKeys.all, 'my-caregivers'] },
				(prev) => (prev ? prev.map((item) => (item.id === updated.id ? updated : item)) : prev)
			);
			void queryClient.invalidateQueries({
				queryKey: [...caregiversKeys.all, 'my-caregivers'],
				refetchType: 'inactive',
			});
		},
	});
}

export function useAcceptCaregiverLink() {
	return useCaregiverLinkActionMutation(acceptMyCaregiverLink);
}

export function useRejectCaregiverLink() {
	return useCaregiverLinkActionMutation(rejectMyCaregiverLink);
}

export function useRevokeMyCaregiverLink() {
	return useCaregiverLinkActionMutation(revokeMyCaregiverLink);
}
