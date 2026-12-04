import { useCallback } from 'react';
import type { Consent, ConsentType } from '../api/generated/consents-model';
import { fetchMyConsents } from '../services/consentsService';
import { useAsyncData } from './useAsyncData';

const EMPTY_CONSENTS: Consent[] = [];

export interface UseMyConsentsOptions {
	type?: ConsentType;
	enabled?: boolean;
}

export function useMyConsents(options?: UseMyConsentsOptions) {
	const type = options?.type;
	const enabled = options?.enabled ?? true;

	const fetcher = useCallback(() => fetchMyConsents(type), [type]);

	const { data, isLoading, error, errorStatus, forceReload } = useAsyncData(fetcher, {
		enabled,
	});

	return {
		consents: data ?? EMPTY_CONSENTS,
		isLoading,
		error,
		errorStatus,
		forceReload,
	};
}
