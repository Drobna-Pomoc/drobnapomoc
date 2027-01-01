import { getCurrentUser } from '@/api/generated/auth';
import { useNotifications } from '@/components/ui/notifications';
import { paths } from '@/config/paths';

export const SERVER_CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';

export function getCsrfToken(): string | null {
	const match = document.cookie
		.split('; ')
		.find((cookie) => cookie.startsWith('XSRF-TOKEN='));

	if (!match) {
		return null;
	}

	return decodeURIComponent(match.split('=').slice(1).join('='));
}

export function getCsrfHeaders(): Record<string, string> {
	const csrfToken = getCsrfToken();
	return csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};
}

export async function ensureCsrfToken(): Promise<void> {
	if (!getCsrfToken()) {
		try {
			await getCurrentUser();
		} catch {
			// Ignore bootstrap errors; subsequent request will handle connection issues.
		}
	}
}

export class ApiError extends Error {
	readonly status: number;
	readonly code?: string;

	constructor(message: string, status: number, code?: string) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
	}
}

export function extractApiErrorMessage(data: unknown, fallback: string): string {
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

function extractApiErrorCode(data: unknown): string | undefined {
	if (data && typeof data === 'object' && 'code' in data) {
		const code = (data as { code?: unknown }).code;
		return typeof code === 'string' ? code : undefined;
	}
	return undefined;
}

export interface ApiResponseLike<T = unknown> {
	status: number;
	data?: T;
}

export interface UnwrapApiOptions {
	expectedStatus?: number;
	fallbackError: string;
	notifyError?: boolean;
	skipUnauthorizedRedirect?: boolean;
}

function handleUnauthorizedSession(): void {
	if (typeof window === 'undefined' || import.meta.env.MODE === 'test') {
		return;
	}
	const { pathname, search } = window.location;
	if (!pathname.startsWith('/dashboard')) {
		return;
	}
	const redirectTo = `${pathname}${search}`;
	window.location.href = paths.auth.login.getHref(redirectTo);
}

export async function unwrapApiResponse<T>(
	request: () => Promise<ApiResponseLike>,
	options: UnwrapApiOptions
): Promise<T> {
	let response: ApiResponseLike;
	try {
		response = await request();
	} catch {
		if (options.notifyError) {
			useNotifications.getState().addNotification({
				type: 'error',
				title: 'Błąd połączenia',
				message: SERVER_CONNECTION_ERROR,
			});
		}
		throw new ApiError(SERVER_CONNECTION_ERROR, 0);
	}

	const expectedStatus = options.expectedStatus ?? 200;
	if (response.status === expectedStatus) {
		return response.data as T;
	}

	if (response.status === 401 && !options.skipUnauthorizedRedirect) {
		handleUnauthorizedSession();
	}

	if (response.status >= 500) {
		if (options.notifyError) {
			useNotifications.getState().addNotification({
				type: 'error',
				title: 'Błąd serwera',
				message: SERVER_CONNECTION_ERROR,
			});
		}
		throw new ApiError(SERVER_CONNECTION_ERROR, response.status);
	}

	const message = extractApiErrorMessage(response.data, options.fallbackError);
	if (options.notifyError) {
		useNotifications.getState().addNotification({
			type: 'error',
			title: 'Błąd',
			message,
		});
	}

	throw new ApiError(message, response.status, extractApiErrorCode(response.data));
}

export function getErrorMessage(error: unknown, fallback = SERVER_CONNECTION_ERROR): string {
	if (error instanceof Error && error.message) {
		return error.message;
	}
	return fallback;
}
