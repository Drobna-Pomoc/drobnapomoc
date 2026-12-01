import { getCsrfToken } from '../../api/csrf';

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
