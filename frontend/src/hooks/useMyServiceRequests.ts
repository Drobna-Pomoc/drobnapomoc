import { useCallback, useEffect, useState } from 'react';
import type {
	ListMyServiceRequestsParams,
	PageInfo,
	ServiceRequest,
	ServiceRequestStatus,
} from '../api/generated/service-requests-model';
import { fetchMyServiceRequestsPage } from '../services/clientRequestsService';
import { fetchOffersForMyRequest } from '../services/offersService';
import { isCancellableServiceRequestStatus } from '../utils/serviceRequests';

const LOAD_ERROR_MESSAGE = 'Nie udało się pobrać listy zleceń. Spróbuj ponownie.';

export interface UseMyServiceRequestsOptions {
	statuses?: readonly ServiceRequestStatus[];
	page?: number;
	size?: number;
	enabled?: boolean;
}

export function useMyServiceRequests(options?: UseMyServiceRequestsOptions) {
	const statusesKey = options?.statuses?.join(',') ?? '';
	const page = options?.page ?? 0;
	const size = options?.size ?? 10;
	const enabled = options?.enabled ?? true;

	const [requests, setRequests] = useState<ServiceRequest[]>([]);
	const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
	const [pendingOffersByRequestId, setPendingOffersByRequestId] = useState<
		Record<number, number>
	>({});
	const [reloadKey, setReloadKey] = useState(0);
	const [loadedKey, setLoadedKey] = useState<string | null>(null);
	const [errorState, setErrorState] = useState<{ key: string; message: string } | null>(null);

	const queryKey = `${statusesKey}|${page}|${size}|${reloadKey}`;
	const isLoading = enabled && loadedKey !== queryKey;
	const error = errorState?.key === queryKey ? errorState.message : null;

	useEffect(() => {
		if (!enabled) {
			return;
		}
		let cancelled = false;

		async function loadRequests() {
			const params: ListMyServiceRequestsParams = {
				page,
				size,
				...(statusesKey
					? { status: statusesKey.split(',') as ServiceRequestStatus[] }
					: {}),
			};

			try {
				const result = await fetchMyServiceRequestsPage(params);
				if (cancelled) {
					return;
				}
				const loadedRequests = result.data;
				setRequests(loadedRequests);
				setPageInfo(result.page ?? null);
				setErrorState(null);
				setLoadedKey(queryKey);

				const openRequests = loadedRequests.filter((req) =>
					isCancellableServiceRequestStatus(req.status)
				);
				const offerCounts = await Promise.all(
					openRequests.map(async (req) => {
						try {
							const offers = await fetchOffersForMyRequest(req.id);
							const count = offers.filter(
								(offer) => offer.status === 'SUBMITTED'
							).length;
							return [req.id, count] as const;
						} catch {
							// Keep list usable even if offers count fails for one request
							return [req.id, 0] as const;
						}
					})
				);
				if (!cancelled) {
					setPendingOffersByRequestId(Object.fromEntries(offerCounts));
				}
			} catch {
				if (!cancelled) {
					setErrorState({ key: queryKey, message: LOAD_ERROR_MESSAGE });
					setLoadedKey(queryKey);
				}
			}
		}

		void loadRequests();
		return () => {
			cancelled = true;
		};
	}, [enabled, page, size, statusesKey, queryKey]);

	const forceReload = useCallback(() => {
		setReloadKey((prev) => prev + 1);
	}, []);

	const prependRequest = useCallback((created: ServiceRequest) => {
		setRequests((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
	}, []);

	const upsertRequest = useCallback((updated: ServiceRequest) => {
		setRequests((prev) => {
			const exists = prev.some((item) => item.id === updated.id);
			return exists
				? prev.map((item) => (item.id === updated.id ? updated : item))
				: [updated, ...prev];
		});
	}, []);

	const setPendingOffersCount = useCallback((requestId: number, pendingCount: number) => {
		setPendingOffersByRequestId((prev) => ({
			...prev,
			[requestId]: pendingCount,
		}));
	}, []);

	return {
		requests,
		pageInfo,
		pendingOffersByRequestId,
		isLoading,
		error,
		forceReload,
		prependRequest,
		upsertRequest,
		setPendingOffersCount,
	};
}
