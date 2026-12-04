import { useCallback } from 'react';
import { fetchConsentPolicy } from '../services/consentsService';
import { useAsyncData } from './useAsyncData';

export function useConsentPolicy() {
	const fetcher = useCallback(() => fetchConsentPolicy(), []);
	const { data, isLoading, error, forceReload } = useAsyncData(fetcher);

	return {
		policy: data,
		isLoading,
		error,
		reload: forceReload,
	};
}
