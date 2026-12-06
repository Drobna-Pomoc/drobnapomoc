import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Offer } from '../api/generated/offers-model';
import { ApiError, SERVER_CONNECTION_ERROR } from '../services/apiHelpers';
import {
	acceptClientOffer,
	fetchOfferForMyRequest,
	fetchOffersForMyRequest,
	rejectClientOffer,
} from '../services/offersService';

const LOAD_OFFERS_ERROR = 'Nie udało się pobrać ofert wykonawców. Spróbuj ponownie.';

function getOfferSortRank(status: Offer['status']): number {
	if (status === 'ACCEPTED') {
		return 0;
	}
	if (status === 'SUBMITTED') {
		return 1;
	}
	return 2;
}

interface UseServiceRequestOffersOptions {
	serviceRequestId: number;
	reloadKey: number;
	onPendingCountChange?: (requestId: number, pendingCount: number) => void;
}

export function useServiceRequestOffers({
	serviceRequestId,
	reloadKey,
	onPendingCountChange,
}: UseServiceRequestOffersOptions) {
	const [offers, setOffers] = useState<Offer[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [localReloadKey, setLocalReloadKey] = useState(0);

	const onPendingCountChangeRef = useRef(onPendingCountChange);
	useEffect(() => {
		onPendingCountChangeRef.current = onPendingCountChange;
	}, [onPendingCountChange]);

	useEffect(() => {
		let cancelled = false;

		async function loadOffers() {
			try {
				const loadedOffers = await fetchOffersForMyRequest(serviceRequestId);
				if (cancelled) {
					return;
				}
				setOffers(loadedOffers);
				setError(null);
				const pendingCount = loadedOffers.filter(
					(item) => item.status === 'SUBMITTED'
				).length;
				onPendingCountChangeRef.current?.(serviceRequestId, pendingCount);
			} catch (err) {
				if (!cancelled) {
					setError(
						err instanceof ApiError && err.status === 0
							? SERVER_CONNECTION_ERROR
							: LOAD_OFFERS_ERROR
					);
				}
			} finally {
				if (!cancelled) {
					setIsLoading(false);
				}
			}
		}

		void loadOffers();
		return () => {
			cancelled = true;
		};
	}, [serviceRequestId, reloadKey, localReloadKey]);

	const retryLoad = useCallback(() => {
		setIsLoading(true);
		setError(null);
		setLocalReloadKey((prev) => prev + 1);
	}, []);

	const inspectOffer = useCallback(
		async (offerId: number): Promise<Offer> => {
			const freshOffer = await fetchOfferForMyRequest(serviceRequestId, offerId);
			setOffers((prevOffers) => {
				const exists = prevOffers.some((item) => item.id === freshOffer.id);
				const nextOffers = exists
					? prevOffers.map((item) => (item.id === freshOffer.id ? freshOffer : item))
					: [freshOffer, ...prevOffers];
				const nextPendingCount = nextOffers.filter(
					(item) => item.status === 'SUBMITTED'
				).length;
				onPendingCountChangeRef.current?.(serviceRequestId, nextPendingCount);
				return nextOffers;
			});
			return freshOffer;
		},
		[serviceRequestId]
	);

	const decideOnOffer = useCallback(
		async (type: 'accept' | 'reject', offerId: number): Promise<Offer> => {
			const updatedOffer =
				type === 'accept'
					? await acceptClientOffer(serviceRequestId, offerId)
					: await rejectClientOffer(serviceRequestId, offerId);

			setOffers((prevOffers) => {
				const nextOffers = prevOffers.map((item) => {
					if (item.id === updatedOffer.id) {
						return updatedOffer;
					}
					if (type === 'accept' && item.status === 'SUBMITTED') {
						return { ...item, status: 'REJECTED' as const };
					}
					return item;
				});
				const nextPendingCount = nextOffers.filter(
					(item) => item.status === 'SUBMITTED'
				).length;
				onPendingCountChangeRef.current?.(serviceRequestId, nextPendingCount);
				return nextOffers;
			});
			return updatedOffer;
		},
		[serviceRequestId]
	);

	const sortedOffers = useMemo(
		() => [...offers].sort((a, b) => getOfferSortRank(a.status) - getOfferSortRank(b.status)),
		[offers]
	);

	return {
		offers: sortedOffers,
		isLoading,
		error,
		retryLoad,
		inspectOffer,
		decideOnOffer,
	};
}
