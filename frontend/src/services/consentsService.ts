import { getConsentPolicy } from '../api/generated/consents';
import type { ConsentPolicy } from '../api/generated/consents-model';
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
