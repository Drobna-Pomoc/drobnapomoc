import { useCallback, useMemo } from 'react';
import type {
	CaregiverLinkStatus,
	ClientCaregiverLink,
} from '../api/generated/caregivers-model';
import {
	acceptMyCaregiverLink,
	fetchMyCaregivers,
	rejectMyCaregiverLink,
	revokeMyCaregiverLink,
} from '../services/caregiversService';
import { useAsyncData } from './useAsyncData';

const EMPTY_LINKS: ClientCaregiverLink[] = [];

const STATUS_SORT_ORDER: Record<CaregiverLinkStatus, number> = {
	PENDING: 0,
	ACTIVE: 1,
	REJECTED: 2,
	REVOKED: 3,
};

export interface UseMyCaregiversOptions {
	status?: CaregiverLinkStatus;
	enabled?: boolean;
}

export function useMyCaregivers(options?: UseMyCaregiversOptions) {
	const status = options?.status;
	const enabled = options?.enabled ?? true;

	const fetcher = useCallback(() => fetchMyCaregivers(status), [status]);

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

	const replaceLink = useCallback(
		(updated: ClientCaregiverLink) => {
			setData((prev) =>
				(prev ?? []).map((item) => (item.id === updated.id ? updated : item))
			);
		},
		[setData]
	);

	const acceptCaregiver = useCallback(
		async (linkId: number): Promise<ClientCaregiverLink> => {
			const updated = await acceptMyCaregiverLink(linkId);
			replaceLink(updated);
			return updated;
		},
		[replaceLink]
	);

	const rejectCaregiver = useCallback(
		async (linkId: number): Promise<ClientCaregiverLink> => {
			const updated = await rejectMyCaregiverLink(linkId);
			replaceLink(updated);
			return updated;
		},
		[replaceLink]
	);

	const revokeCaregiver = useCallback(
		async (linkId: number): Promise<ClientCaregiverLink> => {
			const updated = await revokeMyCaregiverLink(linkId);
			replaceLink(updated);
			return updated;
		},
		[replaceLink]
	);

	return {
		links,
		isLoading,
		error,
		forceReload,
		acceptCaregiver,
		rejectCaregiver,
		revokeCaregiver,
	};
}
