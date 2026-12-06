import { useCallback, useMemo } from 'react';
import type {
	CaregiverClientInput,
	CaregiverClientLink,
	CaregiverLinkStatus,
	UpdateCaregiverClientInput,
} from '../api/generated/caregivers-model';
import {
	createCaregiverClient,
	fetchMyClient,
	fetchMyClients,
	revokeCaregiverClient,
	updateCaregiverClient,
} from '../services/caregiversService';
import { useAsyncData } from './useAsyncData';

const EMPTY_LINKS: CaregiverClientLink[] = [];

const STATUS_SORT_ORDER: Record<CaregiverLinkStatus, number> = {
	ACTIVE: 0,
	PENDING: 1,
	REJECTED: 2,
	REVOKED: 3,
};

export interface UseCaregiverClientsOptions {
	status?: CaregiverLinkStatus;
	enabled?: boolean;
}

export function useCaregiverClients(options?: UseCaregiverClientsOptions) {
	const status = options?.status;
	const enabled = options?.enabled ?? true;

	const fetcher = useCallback(() => fetchMyClients(status), [status]);

	const { data, setData, isLoading, error, forceReload } = useAsyncData(fetcher, {
		enabled,
	});

	const links = useMemo(
		() =>
			data
				? [...data].sort((a, b) => STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status])
				: EMPTY_LINKS,
		[data]
	);

	const addClient = useCallback(
		async (input: CaregiverClientInput): Promise<CaregiverClientLink> => {
			const created = await createCaregiverClient(input);
			setData((prev) => [created, ...(prev ?? [])]);
			return created;
		},
		[setData]
	);

	const editClient = useCallback(
		async (linkId: number, input: UpdateCaregiverClientInput): Promise<CaregiverClientLink> => {
			const updated = await updateCaregiverClient(linkId, input);
			setData((prev) =>
				(prev ?? []).map((item) => (item.id === updated.id ? updated : item))
			);
			return updated;
		},
		[setData]
	);

	const refreshClient = useCallback(
		async (linkId: number): Promise<CaregiverClientLink> => {
			const fresh = await fetchMyClient(linkId);
			setData((prev) => {
				if (!prev) {
					return [fresh];
				}
				const exists = prev.some((item) => item.id === fresh.id);
				return exists
					? prev.map((item) => (item.id === fresh.id ? fresh : item))
					: [fresh, ...prev];
			});
			return fresh;
		},
		[setData]
	);

	const revokeClient = useCallback(
		async (linkId: number): Promise<CaregiverClientLink> => {
			const revoked = await revokeCaregiverClient(linkId);
			setData((prev) =>
				(prev ?? []).map((item) => (item.id === revoked.id ? revoked : item))
			);
			return revoked;
		},
		[setData]
	);

	return {
		links,
		isLoading,
		error,
		forceReload,
		addClient,
		editClient,
		refreshClient,
		revokeClient,
	};
}
