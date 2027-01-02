import { useEffect } from 'react';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { getLinkAssignment } from '@/api/generated/assignments';
import type { LinkAssignment } from '@/api/generated/assignments-model';
import { getLinkCaregiverInvitation } from '@/api/generated/caregivers';
import type { LinkCaregiverInvitation } from '@/api/generated/caregivers-model';
import { listServiceCategories } from '@/api/generated/dictionaries';
import type { ServiceCategory } from '@/api/generated/dictionaries-model';
import { getLink } from '@/api/generated/links';
import type { Link } from '@/api/generated/links-model';
import { listLinkOffers } from '@/api/generated/offers';
import type { LinkOffer } from '@/api/generated/offers-model';
import { getLinkServiceRequest } from '@/api/generated/service-requests';
import type { LinkServiceRequest } from '@/api/generated/service-requests-model';
import {
	ApiError,
	SERVER_CONNECTION_ERROR,
	ensureCsrfToken,
	extractApiErrorMessage,
	getErrorMessage,
} from '@/lib/api-client';

export const LINK_SERVER_ERROR = SERVER_CONNECTION_ERROR;

export type LinkFetchResult<T> =
	| { status: 200; data: T }
	| { status: number; data?: unknown };

export const accessLinksKeys = {
	all: ['access-links'] as const,
	meta: (token: string) => [...accessLinksKeys.all, 'meta', token] as const,
	trackRequest: (token: string) => [...accessLinksKeys.all, 'track-request', token] as const,
	offers: (token: string) => [...accessLinksKeys.all, 'offers', token] as const,
	assignment: (token: string) => [...accessLinksKeys.all, 'assignment', token] as const,
	caregiverInvitation: (token: string) =>
		[...accessLinksKeys.all, 'caregiver-invitation', token] as const,
};

export type ResolvedLinkResult =
	| { status: 'ready'; link: Link }
	| { status: 'expired' }
	| { status: 'not_found' };

export async function resolveAccessLink(token: string): Promise<ResolvedLinkResult> {
	let res;
	try {
		res = await getLink(token);
	} catch {
		throw new ApiError(LINK_SERVER_ERROR, 0);
	}
	if (res.status === 200) {
		return { status: 'ready', link: res.data };
	}
	if (res.status === 410) {
		return { status: 'expired' };
	}
	if (res.status === 404 || res.status === 400) {
		return { status: 'not_found' };
	}
	throw new ApiError(LINK_SERVER_ERROR, res.status);
}

export function getAccessLinkQueryOptions(token: string) {
	return queryOptions({
		queryKey: accessLinksKeys.meta(token),
		queryFn: () => resolveAccessLink(token),
		retry: false,
	});
}

export function useAccessLink(token: string | undefined) {
	return useQuery({
		...getAccessLinkQueryOptions(token ?? ''),
		enabled: Boolean(token),
	});
}

async function unwrapLinkQuery<T>(
	fetcher: () => Promise<LinkFetchResult<T>>,
	loadErrorMessage: string
): Promise<T> {
	let res: LinkFetchResult<T>;
	try {
		res = await fetcher();
	} catch {
		throw new ApiError(LINK_SERVER_ERROR, 0);
	}
	if (res.status === 410) {
		throw new ApiError('Link wygasł', 410);
	}
	if (res.status === 200 && 'data' in res) {
		return res.data as T;
	}
	throw new ApiError(loadErrorMessage, res.status);
}

function useNotifyExpired(error: unknown, onLinkExpired: () => void) {
	useEffect(() => {
		if (error instanceof ApiError && error.status === 410) {
			onLinkExpired();
		}
	}, [error, onLinkExpired]);
}

export interface TrackRequestBundle {
	request: LinkServiceRequest;
	assignment: LinkAssignment | null;
	categories: ServiceCategory[];
}

export async function fetchTrackRequestBundle(token: string): Promise<TrackRequestBundle> {
	return unwrapLinkQuery<TrackRequestBundle>(async () => {
		const [reqRes, assignmentRes, categoriesRes] = await Promise.all([
			getLinkServiceRequest(token),
			getLinkAssignment(token).catch(() => null),
			listServiceCategories().catch(() => null),
		]);
		if (reqRes.status !== 200) {
			return { status: reqRes.status };
		}
		return {
			status: 200,
			data: {
				request: reqRes.data,
				assignment:
					assignmentRes && assignmentRes.status === 200 ? assignmentRes.data : null,
				categories:
					categoriesRes && categoriesRes.status === 200 ? categoriesRes.data.data : [],
			},
		};
	}, 'Nie udało się pobrać informacji o zleceniu.');
}

export function useLinkTrackRequest(token: string, onLinkExpired: () => void) {
	const query = useQuery({
		queryKey: accessLinksKeys.trackRequest(token),
		queryFn: () => fetchTrackRequestBundle(token),
		retry: false,
	});
	useNotifyExpired(query.error, onLinkExpired);

	return {
		data: query.data ?? null,
		isLoading: query.isLoading,
		error:
			query.error && !(query.error instanceof ApiError && query.error.status === 410)
				? getErrorMessage(query.error, LINK_SERVER_ERROR)
				: null,
		reload: () => {
			void query.refetch();
		},
	};
}

export interface LinkAssignmentBundle {
	assignment: LinkAssignment;
	categories: ServiceCategory[];
}

export async function fetchLinkAssignmentBundle(token: string): Promise<LinkAssignmentBundle> {
	return unwrapLinkQuery<LinkAssignmentBundle>(async () => {
		const [assignmentRes, categoriesRes] = await Promise.all([
			getLinkAssignment(token),
			listServiceCategories().catch(() => null),
		]);
		if (assignmentRes.status !== 200) {
			return { status: assignmentRes.status };
		}
		return {
			status: 200,
			data: {
				assignment: assignmentRes.data,
				categories:
					categoriesRes && categoriesRes.status === 200 ? categoriesRes.data.data : [],
			},
		};
	}, 'Nie udało się pobrać danych realizacji.');
}

export function useLinkAssignmentData(token: string, onLinkExpired: () => void) {
	const query = useQuery({
		queryKey: accessLinksKeys.assignment(token),
		queryFn: () => fetchLinkAssignmentBundle(token),
		retry: false,
	});
	useNotifyExpired(query.error, onLinkExpired);

	return {
		data: query.data ?? null,
		isLoading: query.isLoading,
		error:
			query.error && !(query.error instanceof ApiError && query.error.status === 410)
				? getErrorMessage(query.error, LINK_SERVER_ERROR)
				: null,
		reload: () => {
			void query.refetch();
		},
	};
}

export async function fetchLinkOffers(token: string): Promise<LinkOffer[]> {
	return unwrapLinkQuery<LinkOffer[]>(async () => {
		const res = await listLinkOffers(token);
		if (res.status !== 200) {
			return { status: res.status };
		}
		return { status: 200, data: res.data.data };
	}, 'Nie udało się pobrać listy ofert.');
}

export function useLinkOffers(token: string, onLinkExpired: () => void) {
	const query = useQuery({
		queryKey: accessLinksKeys.offers(token),
		queryFn: () => fetchLinkOffers(token),
		retry: false,
	});
	useNotifyExpired(query.error, onLinkExpired);

	return {
		data: query.data ?? null,
		isLoading: query.isLoading,
		error:
			query.error && !(query.error instanceof ApiError && query.error.status === 410)
				? getErrorMessage(query.error, LINK_SERVER_ERROR)
				: null,
		reload: () => {
			void query.refetch();
		},
	};
}

export async function fetchLinkCaregiverInvitation(
	token: string
): Promise<LinkCaregiverInvitation> {
	return unwrapLinkQuery(
		() => getLinkCaregiverInvitation(token),
		'Nie udało się wczytać zaproszenia od opiekuna.'
	);
}

export function useLinkCaregiverInvitation(token: string, onLinkExpired: () => void) {
	const query = useQuery({
		queryKey: accessLinksKeys.caregiverInvitation(token),
		queryFn: () => fetchLinkCaregiverInvitation(token),
		retry: false,
	});
	useNotifyExpired(query.error, onLinkExpired);

	return {
		data: query.data ?? null,
		isLoading: query.isLoading,
		error:
			query.error && !(query.error instanceof ApiError && query.error.status === 410)
				? getErrorMessage(query.error, LINK_SERVER_ERROR)
				: null,
		reload: () => {
			void query.refetch();
		},
	};
}

export async function runLinkMutation<T>(
	request: () => Promise<LinkFetchResult<T>>,
	options: {
		fallbackError: string;
		onSuccess: (data: T) => void;
		onExpired: () => void;
		onError: (message: string) => void;
	}
): Promise<void> {
	try {
		await ensureCsrfToken();
		const res = await request();
		if (res.status === 410) {
			options.onExpired();
			return;
		}
		if (res.status === 200 && 'data' in res) {
			options.onSuccess(res.data as T);
		} else if (res.status >= 500) {
			options.onError(LINK_SERVER_ERROR);
		} else {
			options.onError(extractApiErrorMessage(res.data, options.fallbackError));
		}
	} catch {
		options.onError(LINK_SERVER_ERROR);
	}
}
