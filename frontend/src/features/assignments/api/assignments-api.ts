import {
	keepPreviousData,
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';
import {
	adminCancelAssignment,
	adminConfirmQuality,
	adminConfirmWork,
	cancelMyAssignment,
	cancelMyServiceRequestAssignment,
	confirmQualityOnMyServiceRequest,
	confirmWorkOnMyServiceRequest,
	finishMyAssignment,
	getAssignment,
	getMyAssignment,
	getMyServiceRequestAssignment,
	listAllAssignments,
	listMyAssignments,
	startMyAssignment,
} from '@/api/generated/assignments';
import type {
	Assignment,
	AssignmentList,
	CancelAssignmentInput,
	ListAllAssignmentsParams,
	ListMyAssignmentsParams,
	QualityConfirmationInput,
	WorkConfirmationInput,
} from '@/api/generated/assignments-model';
import {
	getMyAssignmentComplaint,
	getMyServiceRequestComplaint,
} from '@/api/generated/complaints';
import type { Complaint } from '@/api/generated/complaints-model';
import { getMyOffer, getOfferForMyServiceRequest } from '@/api/generated/offers';
import type { Offer } from '@/api/generated/offers-model';
import { ApiError, getCsrfHeaders, unwrapApiResponse } from '@/lib/api-client';
import { useNotifications } from '@/stores/notifications';

export type AssignmentActionType =
	| 'work-yes'
	| 'work-no'
	| 'quality-ok'
	| 'quality-dispute'
	| 'cancel';

export const assignmentsKeys = {
	all: ['assignments'] as const,
	client: (serviceRequestId: number, reloadKey = 0) =>
		[...assignmentsKeys.all, 'client', serviceRequestId, reloadKey] as const,
	clientOffer: (serviceRequestId: number, offerId: number | null, reloadKey = 0) =>
		[...assignmentsKeys.all, 'client-offer', serviceRequestId, offerId, reloadKey] as const,
	clientComplaint: (serviceRequestId: number, reloadKey = 0) =>
		[...assignmentsKeys.all, 'client-complaint', serviceRequestId, reloadKey] as const,
	contractorList: (params?: ListMyAssignmentsParams) =>
		[...assignmentsKeys.all, 'contractor-list', params ?? {}] as const,
	contractorDetail: (assignmentId: number) =>
		[...assignmentsKeys.all, 'contractor-detail', assignmentId] as const,
	contractorOffer: (offerId: number | null) =>
		[...assignmentsKeys.all, 'contractor-offer', offerId] as const,
	contractorComplaint: (assignmentId: number | null) =>
		[...assignmentsKeys.all, 'contractor-complaint', assignmentId] as const,
	adminList: (params?: ListAllAssignmentsParams) =>
		[...assignmentsKeys.all, 'admin-list', params ?? {}] as const,
	adminDetail: (assignmentId: number) =>
		[...assignmentsKeys.all, 'admin-detail', assignmentId] as const,
};

export async function fetchMyAssignment(serviceRequestId: number): Promise<Assignment | null> {
	try {
		return await unwrapApiResponse<Assignment>(
			() => getMyServiceRequestAssignment(serviceRequestId),
			{
				fallbackError: 'Nie udało się pobrać szczegółów realizacji. Spróbuj ponownie.',
			}
		);
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) {
			return null;
		}
		throw error;
	}
}

export async function fetchMyAssignmentOffer(
	serviceRequestId: number,
	offerId: number
): Promise<Offer | null> {
	try {
		return await unwrapApiResponse<Offer>(
			() => getOfferForMyServiceRequest(serviceRequestId, offerId),
			{
				fallbackError: 'Nie udało się pobrać szczegółów zaakceptowanej oferty.',
			}
		);
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) {
			return null;
		}
		throw error;
	}
}

export async function fetchMyComplaint(serviceRequestId: number): Promise<Complaint | null> {
	try {
		return await unwrapApiResponse<Complaint>(
			() => getMyServiceRequestComplaint(serviceRequestId),
			{
				fallbackError: 'Nie udało się pobrać szczegółów reklamacji. Spróbuj ponownie.',
			}
		);
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) {
			return null;
		}
		throw error;
	}
}

export async function submitWorkConfirmation(
	serviceRequestId: number,
	input: WorkConfirmationInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => confirmWorkOnMyServiceRequest(serviceRequestId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zapisać potwierdzenia wykonania pracy.',
		}
	);
}

export async function submitQualityConfirmation(
	serviceRequestId: number,
	input: QualityConfirmationInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() =>
			confirmQualityOnMyServiceRequest(serviceRequestId, input, {
				headers: getCsrfHeaders(),
			}),
		{
			fallbackError: 'Nie udało się zapisać oceny jakości usługi.',
		}
	);
}

export async function cancelClientAssignment(
	serviceRequestId: number,
	input: CancelAssignmentInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() =>
			cancelMyServiceRequestAssignment(serviceRequestId, input, {
				headers: getCsrfHeaders(),
			}),
		{
			fallbackError: 'Nie udało się wykonać tej operacji.',
		}
	);
}

export async function fetchMyContractorAssignments(
	params?: ListMyAssignmentsParams
): Promise<AssignmentList> {
	return unwrapApiResponse<AssignmentList>(() => listMyAssignments(params), {
		fallbackError: 'Nie udało się pobrać listy Twoich realizacji. Spróbuj ponownie.',
	});
}

export async function fetchMyContractorAssignment(assignmentId: number): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(() => getMyAssignment(assignmentId), {
		fallbackError: 'Nie udało się pobrać szczegółów realizacji.',
	});
}

export async function fetchContractorAssignmentOffer(offerId: number): Promise<Offer> {
	return unwrapApiResponse<Offer>(() => getMyOffer(offerId), {
		fallbackError: 'Nie udało się pobrać szczegółów oferty.',
	});
}

export async function fetchContractorAssignmentComplaint(
	assignmentId: number
): Promise<Complaint | null> {
	try {
		return await unwrapApiResponse<Complaint>(() => getMyAssignmentComplaint(assignmentId), {
			fallbackError: 'Nie udało się pobrać szczegółów reklamacji.',
		});
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) {
			return null;
		}
		throw error;
	}
}

export async function startContractorAssignment(assignmentId: number): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => startMyAssignment(assignmentId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się rozpocząć wizyty.',
		}
	);
}

export async function finishContractorAssignment(assignmentId: number): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => finishMyAssignment(assignmentId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się oznaczyć zakończenia wizyty.',
		}
	);
}

export async function cancelContractorAssignment(
	assignmentId: number,
	input: CancelAssignmentInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => cancelMyAssignment(assignmentId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się anulować realizacji.',
		}
	);
}

export async function fetchAdminAssignments(
	params?: ListAllAssignmentsParams
): Promise<AssignmentList> {
	return unwrapApiResponse<AssignmentList>(() => listAllAssignments(params), {
		fallbackError: 'Nie udało się pobrać listy realizacji. Spróbuj ponownie.',
	});
}

export async function fetchAdminAssignment(assignmentId: number): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(() => getAssignment(assignmentId), {
		fallbackError: 'Nie udało się pobrać szczegółów realizacji.',
	});
}

export async function confirmAdminWork(
	assignmentId: number,
	input: WorkConfirmationInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => adminConfirmWork(assignmentId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zapisać potwierdzenia wykonania pracy (P1).',
		}
	);
}

export async function confirmAdminQuality(
	assignmentId: number,
	input: QualityConfirmationInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => adminConfirmQuality(assignmentId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zapisać oceny jakości usługi (P2).',
		}
	);
}

export async function cancelAdminAssignment(
	assignmentId: number,
	input: CancelAssignmentInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => adminCancelAssignment(assignmentId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się anulować realizacji.',
		}
	);
}

export function useClientAssignment(serviceRequestId: number, reloadKey = 0) {
	return useQuery({
		queryKey: assignmentsKeys.client(serviceRequestId, reloadKey),
		queryFn: () => fetchMyAssignment(serviceRequestId),
	});
}

export function useClientAcceptedOffer(
	serviceRequestId: number,
	offerId: number | null,
	reloadKey = 0
) {
	return useQuery({
		queryKey: assignmentsKeys.clientOffer(serviceRequestId, offerId, reloadKey),
		queryFn: () => fetchMyAssignmentOffer(serviceRequestId, offerId!),
		enabled: offerId != null,
	});
}

export function useClientComplaint(serviceRequestId: number, enabled: boolean, reloadKey = 0) {
	return useQuery({
		queryKey: assignmentsKeys.clientComplaint(serviceRequestId, reloadKey),
		queryFn: () => fetchMyComplaint(serviceRequestId),
		enabled,
	});
}

export function useContractorAssignments(params?: ListMyAssignmentsParams) {
	return useQuery({
		queryKey: assignmentsKeys.contractorList(params),
		queryFn: () => fetchMyContractorAssignments(params),
		placeholderData: keepPreviousData,
	});
}

export function useAdminAssignments(params?: ListAllAssignmentsParams) {
	return useQuery({
		queryKey: assignmentsKeys.adminList(params),
		queryFn: () => fetchAdminAssignments(params),
		placeholderData: keepPreviousData,
	});
}

export function getAdminAssignmentDetailQueryOptions(assignmentId: number) {
	return queryOptions({
		queryKey: [...assignmentsKeys.all, 'admin-detail', assignmentId] as const,
		queryFn: () => fetchAdminAssignment(assignmentId),
	});
}

export function useAdminAssignmentDetail(assignmentId: number | null) {
	return useQuery({
		...getAdminAssignmentDetailQueryOptions(assignmentId ?? 0),
		enabled: assignmentId != null,
	});
}

export function useContractorOfferDetail(offerId: number | null) {
	return useQuery({
		queryKey: assignmentsKeys.contractorOffer(offerId),
		queryFn: () => fetchContractorAssignmentOffer(offerId!),
		enabled: offerId != null,
	});
}

export function useContractorComplaintDetail(assignmentId: number | null, enabled: boolean) {
	return useQuery({
		queryKey: assignmentsKeys.contractorComplaint(assignmentId),
		queryFn: () => fetchContractorAssignmentComplaint(assignmentId!),
		enabled: enabled && assignmentId != null,
	});
}

function patchContractorAssignmentInCache(
	queryClient: ReturnType<typeof useQueryClient>,
	updated: Assignment,
	toastTitle: string
) {
	queryClient.setQueriesData<AssignmentList>(
		{ queryKey: [...assignmentsKeys.all, 'contractor-list'] },
		(prev) =>
			prev
				? {
						...prev,
						data: prev.data.map((item) => (item.id === updated.id ? updated : item)),
					}
				: prev
	);
	void queryClient.invalidateQueries({
		queryKey: [...assignmentsKeys.all, 'contractor-list'],
		refetchType: 'inactive',
	});
	void queryClient.invalidateQueries({
		queryKey: ['service-requests'],
		refetchType: 'inactive',
	});
	useNotifications.getState().addNotification({
		type: 'success',
		title: toastTitle,
	});
}

export function useStartContractorAssignment() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (assignmentId: number) => startContractorAssignment(assignmentId),
		onSuccess: (updated) =>
			patchContractorAssignmentInCache(queryClient, updated, 'Rozpoczęto realizację'),
	});
}

export function useFinishContractorAssignment() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (assignmentId: number) => finishContractorAssignment(assignmentId),
		onSuccess: (updated) =>
			patchContractorAssignmentInCache(queryClient, updated, 'Zgłoszono zakończenie pracy'),
	});
}

export function useCancelContractorAssignment() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ assignmentId, input }: { assignmentId: number; input: CancelAssignmentInput }) =>
			cancelContractorAssignment(assignmentId, input),
		onSuccess: (updated) =>
			patchContractorAssignmentInCache(queryClient, updated, 'Anulowano realizację'),
	});
}
