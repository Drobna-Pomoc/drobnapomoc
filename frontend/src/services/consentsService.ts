import { getConsentPolicy, listAllConsents, listMyConsents } from '../api/generated/consents';
import type {
	Consent,
	ConsentList,
	ConsentPolicy,
	ConsentType,
	ListAllConsentsParams,
} from '../api/generated/consents-model';
import { unwrapApiResponse } from './apiHelpers';

export const DEFAULT_DATA_PROCESSING_CLAUSE =
	'Wyrażam zgodę na przetwarzanie moich danych osobowych przez DrobnaPomoc w celu realizacji usług platformy zgodnie z Polityką Prywatności.';

export const DEFAULT_CAREGIVER_REPRESENTATION_CLAUSE =
	'Wyrażam zgodę na reprezentowanie mnie przez wskazanego opiekuna w systemie DrobnaPomoc, w tym składanie i obsługę zleceń w moim imieniu.';

export async function fetchConsentPolicy(): Promise<ConsentPolicy> {
	return unwrapApiResponse<ConsentPolicy>(() => getConsentPolicy(), {
		fallbackError: 'Nie udało się pobrać aktualnej klauzuli zgody RODO.',
	});
}

export async function fetchMyConsents(type?: ConsentType): Promise<Consent[]> {
	const result = await unwrapApiResponse<ConsentList>(
		() => listMyConsents(type ? { type } : undefined),
		{
			fallbackError: 'Nie udało się pobrać historii zgód RODO.',
		}
	);
	return result.data;
}

export async function fetchAdminConsents(
	params?: ListAllConsentsParams
): Promise<ConsentList> {
	return unwrapApiResponse<ConsentList>(() => listAllConsents(params), {
		fallbackError: 'Nie udało się pobrać rejestru zgód RODO. Spróbuj ponownie.',
	});
}
