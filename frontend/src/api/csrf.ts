export function getCsrfToken(): string | null {
	const match = document.cookie
		.split('; ')
		.find((cookie) => cookie.startsWith('XSRF-TOKEN='));

	if (!match) {
		return null;
	}

	return decodeURIComponent(match.split('=').slice(1).join('='));
}
