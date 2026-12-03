import { useCallback, useEffect, useState } from 'react';
import type { ServiceRequest } from '../api/generated/service-requests-model';
import { fetchMyServiceRequests } from '../services/clientRequestsService';
import { fetchOffersForMyRequest } from '../services/offersService';
import { isCancellableServiceRequestStatus } from '../utils/serviceRequests';

const LOAD_ERROR_MESSAGE = 'Nie udało się pobrać listy zleceń. Spróbuj ponownie.';

export function useMyServiceRequests() {
	const [requests, setRequests] = useState<ServiceRequest[]>([]);
	const [pendingOffersByRequestId, setPendingOffersByRequestId] = useState<
		Record<number, number>
	>({});
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		let cancelled = false;

		async function loadRequests() {
			try {
				const loadedRequests = await fetchMyServiceRequests();
				if (cancelled) {
					return;
				}
				setRequests(loadedRequests);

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
					setError(LOAD_ERROR_MESSAGE);
				}
			} finally {
				if (!cancelled) {
					setIsLoading(false);
				}
			}
		}

		void loadRequests();
		return () => {
			cancelled = true;
		};
	}, [reloadKey]);

	const forceReload = useCallback(() => {
		setIsLoading(true);
		setError(null);
		setReloadKey((prev) => prev + 1);
	}, []);

	const prependRequest = useCallback((created: ServiceRequest) => {
		setRequests((prev) => [created, ...prev]);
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
		pendingOffersByRequestId,
		isLoading,
		error,
		forceReload,
		prependRequest,
		upsertRequest,
		setPendingOffersCount,
	};
}
