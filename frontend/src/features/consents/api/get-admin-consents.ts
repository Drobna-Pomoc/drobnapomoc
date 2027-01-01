import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import { listAllConsents } from '@/api/generated/consents';
import type { ConsentList, ListAllConsentsParams } from '@/api/generated/consents-model';
import { ApiError, getErrorMessage, unwrapApiResponse } from '@/lib/api-client';
import { consentsKeys } from './get-my-consents';

export async function fetchAdminConsents(params?: ListAllConsentsParams): Promise<ConsentList> {
	return unwrapApiResponse<ConsentList>(() => listAllConsents(params), {
		fallbackError: 'Nie udało się pobrać rejestru zgód RODO. Spróbuj ponownie.',
	});
}

export function getAdminConsentsQueryOptions(params?: ListAllConsentsParams) {
	return queryOptions({
		queryKey: consentsKeys.admin(params as Record<string, unknown> | undefined),
		queryFn: () => fetchAdminConsents(params),
	});
}

export function useAdminConsents(
	params?: ListAllConsentsParams,
	options?: { enabled?: boolean }
) {
	const query = useQuery({
		...getAdminConsentsQueryOptions(params),
		enabled: options?.enabled ?? true,
		placeholderData: keepPreviousData,
	});

	return {
		data: query.data ?? null,
		isLoading: query.isLoading,
		error: query.error ? getErrorMessage(query.error) : null,
		errorStatus: query.error instanceof ApiError ? query.error.status : null,
		reload: () => {
			void query.refetch();
		},
	};
}
