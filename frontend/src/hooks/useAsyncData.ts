import { useCallback, useEffect, useState } from 'react';
import { ApiError, getErrorMessage } from '../services/apiHelpers';

export interface UseAsyncDataOptions<T> {
	enabled?: boolean;
	initialData?: T | null;
}

export function useAsyncData<T>(
	fetcher: () => Promise<T>,
	options?: UseAsyncDataOptions<T>
) {
	const enabled = options?.enabled ?? true;
	const hasInitialData = options?.initialData != null;

	const [data, setData] = useState<T | null>(options?.initialData ?? null);
	const [isLoading, setIsLoading] = useState<boolean>(enabled && !hasInitialData);
	const [error, setError] = useState<string | null>(null);
	const [errorStatus, setErrorStatus] = useState<number | null>(null);
	const [trigger, setTrigger] = useState(0);

	const forceReload = useCallback(() => {
		setError(null);
		setErrorStatus(null);
		setIsLoading(true);
		setTrigger((prev) => prev + 1);
	}, []);

	useEffect(() => {
		if (!enabled) {
			return;
		}
		let isIgnored = false;

		async function execute() {
			try {
				const result = await fetcher();
				if (!isIgnored) {
					setData(result);
					setError(null);
					setErrorStatus(null);
				}
			} catch (err) {
				if (!isIgnored) {
					setError(getErrorMessage(err, 'Wystąpił nieznany błąd.'));
					setErrorStatus(err instanceof ApiError ? err.status : null);
				}
			} finally {
				if (!isIgnored) {
					setIsLoading(false);
				}
			}
		}

		void execute();
		return () => {
			isIgnored = true;
		};
	}, [fetcher, enabled, trigger]);

	return {
		data,
		setData,
		isLoading: enabled ? isLoading : false,
		error: enabled ? error : null,
		errorStatus: enabled ? errorStatus : null,
		forceReload,
	};
}
