import { queryOptions, useQuery } from '@tanstack/react-query';
import { getConsentPolicy } from '@/api/generated/consents';
import type { ConsentPolicy } from '@/api/generated/consents-model';
import { getErrorMessage, unwrapApiResponse } from '@/lib/api-client';

export const DEFAULT_DATA_PROCESSING_CLAUSE =
	'Wyrażam zgodę na przetwarzanie moich danych osobowych przez DrobnaPomoc w celu realizacji usług platformy zgodnie z Polityką Prywatności.';

export const DEFAULT_CAREGIVER_REPRESENTATION_CLAUSE =
	'Wyrażam zgodę na reprezentowanie mnie przez wskazanego opiekuna w systemie DrobnaPomoc, w tym składanie i obsługę zleceń w moim imieniu.';

export const consentPolicyKeys = {
	all: ['consent-policy'] as const,
};

export async function fetchConsentPolicy(): Promise<ConsentPolicy> {
	return unwrapApiResponse<ConsentPolicy>(() => getConsentPolicy(), {
		fallbackError: 'Nie udało się pobrać aktualnej klauzuli zgody RODO.',
		skipUnauthorizedRedirect: true,
	});
}

export function getConsentPolicyQueryOptions() {
	return queryOptions({
		queryKey: consentPolicyKeys.all,
		queryFn: fetchConsentPolicy,
		staleTime: Infinity,
	});
}

export function useConsentPolicy() {
	const query = useQuery(getConsentPolicyQueryOptions());

	return {
		policy: query.data ?? null,
		isLoading: query.isLoading,
		error: query.error ? getErrorMessage(query.error) : null,
		reload: () => {
			void query.refetch();
		},
	};
}
