import { describe, it, expect, beforeEach } from 'vitest';
import { getCsrfToken } from '@/lib/api-client';

describe('getCsrfToken', () => {
	beforeEach(() => {
		document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
		document.cookie = 'OTHER=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
	});

	it('returns null when XSRF-TOKEN cookie is not set', () => {
		document.cookie = 'OTHER=abc; path=/';
		expect(getCsrfToken()).toBeNull();
	});

	it('returns decoded token value including equals signs', () => {
		document.cookie = 'OTHER=abc; path=/';
		document.cookie = 'XSRF-TOKEN=token%3D123==; path=/';
		expect(getCsrfToken()).toBe('token=123==');
	});
});
