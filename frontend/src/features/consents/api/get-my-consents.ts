import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import { listMyConsents } from '@/api/generated/consents';
import type { Consent, ConsentList, ConsentType } from '@/api/generated/consents-model';
import { ApiError, getErrorMessage, unwrapApiResponse } from '@/lib/api-client';

const EMPTY_CONSENTS: Consent[] = [];

export const consentsKeys = {
	all: ['consents'] as const,
	my: (type?: ConsentType) => [...consentsKeys.all, 'my', { type: type ?? 'ALL' }] as const,
	admin: (params?: Record<string, unknown>) =>
		[...consentsKeys.all, 'admin', params ?? {}] as const,
};

export async function fetchMyConsents(type?: ConsentType): Promise<Consent[]> {
	const result = await unwrapApiResponse<ConsentList>(
		() => listMyConsents(type ? { type } : undefined),
		{
			fallbackError: 'Nie udało się pobrać historii zgód RODO.',
		}
	);
	return result.data;
}

export function getMyConsentsQueryOptions(type?: ConsentType) {
	return queryOptions({
		queryKey: consentsKeys.my(type),
		queryFn: () => fetchMyConsents(type),
	});
}

export function useMyConsents(options?: { type?: ConsentType; enabled?: boolean }) {
	const query = useQuery({
		...getMyConsentsQueryOptions(options?.type),
		enabled: options?.enabled ?? true,
		placeholderData: keepPreviousData,
	});

	return {
		consents: query.data ?? EMPTY_CONSENTS,
		isLoading: query.isLoading,
		error: query.error ? getErrorMessage(query.error) : null,
		errorStatus: query.error instanceof ApiError ? query.error.status : null,
		forceReload: () => {
			void query.refetch();
		},
	};
}
