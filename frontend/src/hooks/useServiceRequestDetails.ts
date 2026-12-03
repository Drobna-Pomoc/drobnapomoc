import { useCallback, useEffect, useRef, useState } from 'react';
import type { ServiceRequest } from '../api/generated/service-requests-model';
import { ApiError, SERVER_CONNECTION_ERROR } from '../services/apiHelpers';
import {
	cancelClientServiceRequest,
	fetchMyServiceRequest,
} from '../services/clientRequestsService';

export const REQUEST_NOT_FOUND_ERROR =
	'Nie znaleziono takiego zlecenia lub nie masz do niego dostępu.';
const LOAD_DETAILS_ERROR = 'Nie udało się pobrać szczegółów zlecenia. Spróbuj ponownie.';

interface UseServiceRequestDetailsOptions {
	requestIdParam: string;
	initialRequest?: ServiceRequest;
	onRequestUpdated?: (updated: ServiceRequest) => void;
}

export function useServiceRequestDetails({
	requestIdParam,
	initialRequest,
	onRequestUpdated,
}: UseServiceRequestDetailsOptions) {
	const parsedId = /^[1-9]\d*$/.test(requestIdParam) ? Number(requestIdParam) : null;
	const hasInitialRequest = initialRequest != null && initialRequest.id === parsedId;

	const [request, setRequest] = useState<ServiceRequest | null>(
		hasInitialRequest ? initialRequest : null
	);
	const [isLoading, setIsLoading] = useState(parsedId !== null && !hasInitialRequest);
	const [error, setError] = useState<string | null>(
		parsedId === null ? REQUEST_NOT_FOUND_ERROR : null
	);
	const [reloadKey, setReloadKey] = useState(0);

	const onRequestUpdatedRef = useRef(onRequestUpdated);
	useEffect(() => {
		onRequestUpdatedRef.current = onRequestUpdated;
	}, [onRequestUpdated]);

	useEffect(() => {
		if (parsedId === null) {
			return;
		}
		let cancelled = false;
		const showErrorOnFailure = !hasInitialRequest || reloadKey > 0;

		async function loadDetails(id: number) {
			try {
				const loaded = await fetchMyServiceRequest(id);
				if (!cancelled) {
					setRequest(loaded);
					onRequestUpdatedRef.current?.(loaded);
				}
			} catch (err) {
				if (cancelled) {
					return;
				}
				if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
					setError(REQUEST_NOT_FOUND_ERROR);
				} else if (showErrorOnFailure) {
					if (err instanceof ApiError && err.status === 0) {
						setError(SERVER_CONNECTION_ERROR);
					} else {
						setError(LOAD_DETAILS_ERROR);
					}
				}
			} finally {
				if (!cancelled) {
					setIsLoading(false);
				}
			}
		}

		void loadDetails(parsedId);
		return () => {
			cancelled = true;
		};
	}, [parsedId, reloadKey, hasInitialRequest]);

	const reloadDetails = useCallback(
		(showSpinner: boolean) => {
			if (parsedId === null) {
				return;
			}
			if (showSpinner) {
				setIsLoading(true);
				setError(null);
			}
			setReloadKey((prev) => prev + 1);
		},
		[parsedId]
	);

	const cancelRequest = useCallback(
		async (reason: string): Promise<ServiceRequest> => {
			if (!request) {
				throw new Error('Brak wybranego zlecenia.');
			}
			const cancelledRequest = await cancelClientServiceRequest(request.id, { reason });
			setRequest(cancelledRequest);
			onRequestUpdatedRef.current?.(cancelledRequest);
			return cancelledRequest;
		},
		[request]
	);

	return {
		parsedId,
		request,
		isLoading,
		error,
		reloadDetails,
		cancelRequest,
	};
}
