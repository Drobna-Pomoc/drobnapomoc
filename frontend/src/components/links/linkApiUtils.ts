import { useEffect, useState } from 'react';
import { getCsrfToken } from '../../api/csrf';
import { getLinkAssignment } from '../../api/generated/assignments';
import type { LinkAssignment } from '../../api/generated/assignments-model';
import { listServiceCategories } from '../../api/generated/dictionaries';
import type { ServiceCategory } from '../../api/generated/dictionaries-model';

export const LINK_SERVER_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';

export function getCsrfHeaders(): Record<string, string> {
	const csrfToken = getCsrfToken();
	return csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};
}

export function extractLinkErrorMessage(data: unknown, fallback: string): string {
	if (data && typeof data === 'object') {
		const record = data as {
			message?: string;
			errors?: { message?: string }[];
		};
		const firstFieldError = record.errors?.[0]?.message;
		if (firstFieldError) {
			return firstFieldError;
		}
		if (record.message) {
			return record.message;
		}
	}
	return fallback;
}

export type LinkFetchResult<T> =
	| { status: 200; data: T }
	| { status: number; data?: unknown };

export function useLinkResource<T>(
	token: string,
	fetcher: (token: string) => Promise<LinkFetchResult<T>>,
	onLinkExpired: () => void,
	loadErrorMessage: string
) {
	const [data, setData] = useState<T | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		let cancelled = false;

		void fetcher(token)
			.then((res) => {
				if (cancelled) {
					return;
				}
				if (res.status === 410) {
					onLinkExpired();
					return;
				}
				if (res.status === 200 && 'data' in res) {
					setData(res.data as T);
				} else {
					setError(loadErrorMessage);
				}
			})
			.catch(() => {
				if (!cancelled) {
					setError(LINK_SERVER_ERROR);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setIsLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [token, fetcher, onLinkExpired, loadErrorMessage, reloadKey]);

	const reload = () => {
		setIsLoading(true);
		setError(null);
		setReloadKey((prev) => prev + 1);
	};

	return { data, setData, isLoading, error, reload };
}

export interface LinkAssignmentBundle {
	assignment: LinkAssignment;
	categories: ServiceCategory[];
}

async function fetchAssignmentBundle(
	token: string
): Promise<LinkFetchResult<LinkAssignmentBundle>> {
	const [assignmentRes, categoriesRes] = await Promise.all([
		getLinkAssignment(token),
		listServiceCategories().catch(() => null),
	]);
	if (assignmentRes.status !== 200) {
		return { status: assignmentRes.status };
	}
	const categories =
		categoriesRes && categoriesRes.status === 200 ? categoriesRes.data.data : [];
	return {
		status: 200,
		data: {
			assignment: assignmentRes.data,
			categories,
		},
	};
}

export function useLinkAssignmentData(token: string, onLinkExpired: () => void) {
	return useLinkResource(
		token,
		fetchAssignmentBundle,
		onLinkExpired,
		'Nie udało się pobrać danych realizacji.'
	);
}

export function resolveCategoryName(
	categories: readonly ServiceCategory[],
	categoryId: number
): string {
	return categories.find((cat) => cat.id === categoryId)?.name ?? `Kategoria #${categoryId}`;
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
			options.onError(extractLinkErrorMessage(res.data, options.fallbackError));
		}
	} catch {
		options.onError(LINK_SERVER_ERROR);
	}
}
