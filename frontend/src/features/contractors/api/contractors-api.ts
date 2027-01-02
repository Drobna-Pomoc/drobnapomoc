import {
	keepPreviousData,
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';
import {
	approveContractor,
	getContractorProfile,
	getMyContractorProfile,
	listContractorProfiles,
	rejectContractor,
	submitContractorApplication,
	suspendContractor,
	updateMyContractorProfile,
} from '@/api/generated/contractors';
import type {
	AdminContractorProfile,
	AdminContractorProfileList,
	ContractorApplicationInput,
	ContractorProfile,
	ListContractorProfilesParams,
	RejectContractorInput,
	UpdateContractorProfileInput,
} from '@/api/generated/contractors-model';
import {
	ApiError,
	getCsrfHeaders,
	getErrorMessage,
	unwrapApiResponse,
} from '@/lib/api-client';
import { useNotifications } from '@/stores/notifications';

export const contractorsKeys = {
	all: ['contractors'] as const,
	myProfile: () => [...contractorsKeys.all, 'my-profile'] as const,
	adminList: (params?: ListContractorProfilesParams) =>
		[...contractorsKeys.all, 'admin-list', params ?? {}] as const,
	adminDetail: (accountId: number) =>
		[...contractorsKeys.all, 'admin-detail', accountId] as const,
};

export async function fetchMyContractorProfile(): Promise<ContractorProfile | null> {
	try {
		return await unwrapApiResponse<ContractorProfile>(() => getMyContractorProfile(), {
			fallbackError: 'Nie udało się pobrać profilu wykonawcy. Spróbuj ponownie.',
		});
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) {
			return null;
		}
		throw error;
	}
}

export async function submitMyContractorApplication(
	input: ContractorApplicationInput
): Promise<ContractorProfile> {
	return unwrapApiResponse<ContractorProfile>(
		() => submitContractorApplication(input, { headers: getCsrfHeaders() }),
		{
			expectedStatus: 201,
			fallbackError: 'Nie udało się wysłać wniosku o status wykonawcy.',
		}
	);
}

export async function updateMyContractorSettings(
	input: UpdateContractorProfileInput
): Promise<ContractorProfile> {
	return unwrapApiResponse<ContractorProfile>(
		() => updateMyContractorProfile(input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zapisać ustawień profilu wykonawcy.',
		}
	);
}

export async function fetchAdminContractors(
	params?: ListContractorProfilesParams
): Promise<AdminContractorProfileList> {
	return unwrapApiResponse<AdminContractorProfileList>(() => listContractorProfiles(params), {
		fallbackError: 'Nie udało się pobrać listy wykonawców. Spróbuj ponownie.',
	});
}

export async function fetchAdminContractorProfile(
	accountId: number
): Promise<AdminContractorProfile> {
	return unwrapApiResponse<AdminContractorProfile>(() => getContractorProfile(accountId), {
		fallbackError: 'Nie udało się pobrać szczegółów wykonawcy.',
	});
}

export async function approveAdminContractor(
	accountId: number
): Promise<AdminContractorProfile> {
	return unwrapApiResponse<AdminContractorProfile>(
		() => approveContractor(accountId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zatwierdzić wykonawcy.',
		}
	);
}

export async function rejectAdminContractor(
	accountId: number,
	input: RejectContractorInput
): Promise<AdminContractorProfile> {
	return unwrapApiResponse<AdminContractorProfile>(
		() => rejectContractor(accountId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się odrzucić wniosku wykonawcy.',
		}
	);
}

export async function suspendAdminContractor(
	accountId: number
): Promise<AdminContractorProfile> {
	return unwrapApiResponse<AdminContractorProfile>(
		() => suspendContractor(accountId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zawiesić wykonawcy.',
		}
	);
}

export function getMyContractorProfileQueryOptions() {
	return queryOptions({
		queryKey: contractorsKeys.myProfile(),
		queryFn: fetchMyContractorProfile,
	});
}

export function useMyContractorProfile(options?: { enabled?: boolean }) {
	const query = useQuery({
		...getMyContractorProfileQueryOptions(),
		enabled: options?.enabled ?? true,
	});

	return {
		profile: query.data ?? null,
		isLoading: query.isLoading,
		error: query.error ? getErrorMessage(query.error) : null,
		reload: () => {
			void query.refetch();
		},
	};
}

export function useSubmitContractorApplication() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: submitMyContractorApplication,
		onSuccess: (created) => {
			queryClient.setQueryData(contractorsKeys.myProfile(), created);
		},
	});
}

export function useUpdateContractorSettings() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: updateMyContractorSettings,
		onSuccess: (updated) => {
			queryClient.setQueryData(contractorsKeys.myProfile(), updated);
		},
	});
}

export function getAdminContractorsQueryOptions(params?: ListContractorProfilesParams) {
	return queryOptions({
		queryKey: contractorsKeys.adminList(params),
		queryFn: () => fetchAdminContractors(params),
	});
}

export function useAdminContractors(params?: ListContractorProfilesParams) {
	const query = useQuery({
		...getAdminContractorsQueryOptions(params),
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

export function getAdminContractorDetailQueryOptions(accountId: number) {
	return queryOptions({
		queryKey: contractorsKeys.adminDetail(accountId),
		queryFn: () => fetchAdminContractorProfile(accountId),
	});
}

export function useAdminContractorDetail(accountId: number | null) {
	return useQuery({
		...getAdminContractorDetailQueryOptions(accountId ?? 0),
		enabled: accountId != null,
	});
}

function patchContractorInCache(
	queryClient: ReturnType<typeof useQueryClient>,
	updated: AdminContractorProfile,
	toastTitle: string
) {
	queryClient.setQueriesData<AdminContractorProfileList>(
		{ queryKey: [...contractorsKeys.all, 'admin-list'] },
		(prev) =>
			prev
				? {
						...prev,
						data: prev.data.map((item) =>
							item.account.id === updated.account.id ? updated : item
						),
					}
				: prev
	);
	void queryClient.invalidateQueries({
		queryKey: [...contractorsKeys.all, 'admin-list'],
		refetchType: 'inactive',
	});
	void queryClient.invalidateQueries({
		queryKey: ['consultant'],
		refetchType: 'inactive',
	});
	useNotifications.getState().addNotification({
		type: 'success',
		title: toastTitle,
	});
}

export function useApproveContractor() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: approveAdminContractor,
		onSuccess: (updated) =>
			patchContractorInCache(queryClient, updated, 'Zatwierdzono wykonawcę'),
	});
}

export function useRejectContractor() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ accountId, input }: { accountId: number; input: RejectContractorInput }) =>
			rejectAdminContractor(accountId, input),
		onSuccess: (updated) =>
			patchContractorInCache(queryClient, updated, 'Odrzucono wniosek wykonawcy'),
	});
}

export function useSuspendContractor() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: suspendAdminContractor,
		onSuccess: (updated) =>
			patchContractorInCache(queryClient, updated, 'Zawieszono konto wykonawcy'),
	});
}
