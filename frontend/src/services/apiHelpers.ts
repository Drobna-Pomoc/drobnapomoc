import { getCsrfToken } from '../api/csrf';

export const SERVER_CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';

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

export function getCsrfHeaders(): Record<string, string> {
	const csrfToken = getCsrfToken();
	return csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};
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

export async function unwrapApiResponse<T>(
	request: () => Promise<ApiResponseLike>,
	options: {
		expectedStatus?: number;
		fallbackError: string;
	}
): Promise<T> {
	let response: ApiResponseLike;
	try {
		response = await request();
	} catch {
		throw new ApiError(SERVER_CONNECTION_ERROR, 0);
	}

	const expectedStatus = options.expectedStatus ?? 200;
	if (response.status === expectedStatus) {
		return response.data as T;
	}
	if (response.status >= 500) {
		throw new ApiError(SERVER_CONNECTION_ERROR, response.status);
	}
	throw new ApiError(
		extractApiErrorMessage(response.data, options.fallbackError),
		response.status,
		extractApiErrorCode(response.data)
	);
}

export function getErrorMessage(error: unknown, fallback = SERVER_CONNECTION_ERROR): string {
	if (error instanceof Error && error.message) {
		return error.message;
	}
	return fallback;
}
