import {
	keepPreviousData,
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';
import {
	closeComplaint,
	getComplaint,
	listAllComplaints,
	startComplaintReview,
} from '@/api/generated/complaints';
import type {
	CloseComplaintInput,
	Complaint,
	ComplaintList,
	ListAllComplaintsParams,
} from '@/api/generated/complaints-model';
import { getCsrfHeaders, getErrorMessage, unwrapApiResponse } from '@/lib/api-client';
import { useNotifications } from '@/stores/notifications';

export const complaintsKeys = {
	all: ['complaints'] as const,
	adminList: (params?: ListAllComplaintsParams) =>
		[...complaintsKeys.all, 'admin-list', params ?? {}] as const,
	detail: (complaintId: number) => [...complaintsKeys.all, 'detail', complaintId] as const,
};

export async function fetchAdminComplaints(
	params?: ListAllComplaintsParams
): Promise<ComplaintList> {
	return unwrapApiResponse<ComplaintList>(() => listAllComplaints(params), {
		fallbackError: 'Nie udało się pobrać listy reklamacji. Spróbuj ponownie.',
	});
}

export async function fetchAdminComplaint(complaintId: number): Promise<Complaint> {
	return unwrapApiResponse<Complaint>(() => getComplaint(complaintId), {
		fallbackError: 'Nie udało się pobrać szczegółów reklamacji.',
	});
}

export async function startAdminComplaintReview(complaintId: number): Promise<Complaint> {
	return unwrapApiResponse<Complaint>(
		() => startComplaintReview(complaintId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się rozpocząć rozpatrywania reklamacji.',
		}
	);
}

export async function closeAdminComplaint(
	complaintId: number,
	input: CloseComplaintInput
): Promise<Complaint> {
	return unwrapApiResponse<Complaint>(
		() => closeComplaint(complaintId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zamknąć reklamacji.',
		}
	);
}

export function getAdminComplaintsQueryOptions(params?: ListAllComplaintsParams) {
	return queryOptions({
		queryKey: complaintsKeys.adminList(params),
		queryFn: () => fetchAdminComplaints(params),
	});
}

export function useAdminComplaints(params?: ListAllComplaintsParams) {
	const query = useQuery({
		...getAdminComplaintsQueryOptions(params),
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

export function getAdminComplaintDetailQueryOptions(complaintId: number) {
	return queryOptions({
		queryKey: complaintsKeys.detail(complaintId),
		queryFn: () => fetchAdminComplaint(complaintId),
	});
}

export function useAdminComplaintDetail(complaintId: number | null) {
	return useQuery({
		...getAdminComplaintDetailQueryOptions(complaintId ?? 0),
		enabled: complaintId != null,
	});
}

function patchComplaintInCache(
	queryClient: ReturnType<typeof useQueryClient>,
	updated: Complaint,
	toastTitle: string
) {
	queryClient.setQueriesData<ComplaintList>(
		{ queryKey: [...complaintsKeys.all, 'admin-list'] },
		(prev) =>
			prev
				? {
						...prev,
						data: prev.data.map((c) => (c.id === updated.id ? updated : c)),
					}
				: prev
	);
	void queryClient.invalidateQueries({
		queryKey: [...complaintsKeys.all, 'admin-list'],
		refetchType: 'inactive',
	});
	void queryClient.invalidateQueries({
		queryKey: ['consultant'],
		refetchType: 'inactive',
	});
	void queryClient.invalidateQueries({
		queryKey: ['assignments'],
		refetchType: 'inactive',
	});
	useNotifications.getState().addNotification({
		type: 'success',
		title: toastTitle,
	});
}

export function useStartComplaintReview() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: startAdminComplaintReview,
		onSuccess: (updated) =>
			patchComplaintInCache(queryClient, updated, 'Rozpoczęto rozpatrywanie reklamacji'),
	});
}

export function useCloseComplaint() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ complaintId, input }: { complaintId: number; input: CloseComplaintInput }) =>
			closeAdminComplaint(complaintId, input),
		onSuccess: (updated) =>
			patchComplaintInCache(queryClient, updated, 'Zamknięto reklamację'),
	});
}
