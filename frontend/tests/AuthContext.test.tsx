import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as authApi from '@/api/generated/auth';
import type { CurrentUser } from '@/api/generated/model';
import {
	useLogin,
	useLogout,
	useRefreshUser,
	useRegister,
	useUser,
} from '@/lib/auth';
import { createTestQueryClient } from '@/testing/test-utils';

vi.mock('@/api/generated/auth', () => ({
	login: vi.fn(),
	logout: vi.fn().mockResolvedValue({ status: 204, data: {}, headers: new Headers() }),
	register: vi.fn(),
	getCurrentUser: vi.fn().mockResolvedValue({
		status: 401,
		data: { code: 'UNAUTHENTICATED', message: 'Brak sesji' },
		headers: new Headers(),
	}),
}));

function useAuthHooksBundle() {
	const userQuery = useUser();
	const loginMutation = useLogin();
	const registerMutation = useRegister();
	const logoutMutation = useLogout();
	const refreshUser = useRefreshUser();

	return {
		user: userQuery.data ?? null,
		isLoading: userQuery.isLoading,
		login: loginMutation.mutateAsync,
		register: registerMutation.mutateAsync,
		logout: logoutMutation.mutateAsync,
		refreshUser,
	};
}

describe('React Query Auth (src/lib/auth.tsx)', () => {
	const mockUser: CurrentUser = {
		id: 1,
		email: 'anna.kowalska@example.com',
		firstName: 'Anna',
		lastName: 'Kowalska',
		phone: '+48123456789',
		roles: ['CLIENT'],
	};

	const setupAuth = () => {
		const queryClient = createTestQueryClient();
		const wrapper = ({ children }: { children: ReactNode }) => (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		);
		return renderHook(() => useAuthHooksBundle(), { wrapper });
	};

	const performSuccessfulLogin = async (result: ReturnType<typeof setupAuth>['result']) => {
		vi.mocked(authApi.login).mockResolvedValueOnce({
			status: 204,
			data: undefined,
			headers: new Headers(),
		});
		vi.mocked(authApi.getCurrentUser).mockResolvedValueOnce({
			status: 200,
			data: mockUser,
			headers: new Headers(),
		});

		await act(async () => {
			await result.current.login({
				email: 'anna.kowalska@example.com',
				password: 'sekret123',
			});
		});
	};

	beforeEach(() => {
		vi.clearAllMocks();
		document.cookie = 'XSRF-TOKEN=xsrf-123; path=/';
		vi.mocked(authApi.getCurrentUser).mockResolvedValue({
			status: 401,
			data: { code: 'UNAUTHENTICATED', message: 'Brak sesji' },
			headers: new Headers(),
		});
	});

	it('provides null user initially when session is unauthenticated', async () => {
		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));
		expect(result.current.user).toBeNull();
	});

	it('restores user session on mount when getCurrentUser returns 200 and supports refreshUser', async () => {
		vi.mocked(authApi.getCurrentUser)
			.mockResolvedValueOnce({
				status: 200,
				data: mockUser,
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { ...mockUser, roles: ['CLIENT', 'CONTRACTOR'] },
				headers: new Headers(),
			});

		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));
		expect(result.current.user).toEqual(mockUser);

		await act(async () => {
			await result.current.refreshUser();
		});
		await waitFor(() => {
			expect(result.current.user?.roles).toEqual(['CLIENT', 'CONTRACTOR']);
		});
	});

	it('sets user to null and stops loading when getCurrentUser rejects with network error', async () => {
		vi.mocked(authApi.getCurrentUser).mockRejectedValueOnce(new TypeError('Failed to fetch'));

		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));
		expect(result.current.user).toBeNull();
	});

	it('successfully logs in a user when API returns 204', async () => {
		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));
		await performSuccessfulLogin(result);

		await waitFor(() => {
			expect(result.current.user).toEqual(mockUser);
		});
	});

	it('successfully registers and logs in a user when API returns 201', async () => {
		vi.mocked(authApi.register).mockResolvedValueOnce({
			status: 201,
			data: mockUser,
			headers: new Headers(),
		});
		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));
		vi.mocked(authApi.login).mockResolvedValueOnce({
			status: 204,
			data: undefined,
			headers: new Headers(),
		});
		vi.mocked(authApi.getCurrentUser).mockResolvedValueOnce({
			status: 200,
			data: mockUser,
			headers: new Headers(),
		});

		await act(async () => {
			await result.current.register({
				email: 'anna.kowalska@example.com',
				password: 'sekret123',
				firstName: 'Anna',
				lastName: 'Kowalska',
				phone: '+48123456789',
				dataProcessingConsent: true,
			});
		});

		await waitFor(() => {
			expect(result.current.user).toEqual(mockUser);
		});
	});

	it('throws an error when register returns non-201 status', async () => {
		vi.mocked(authApi.register).mockResolvedValueOnce({
			status: 409,
			data: {
				code: 'EMAIL_TAKEN',
				message: 'Konto z tym adresem email juz istnieje.',
			},
			headers: new Headers(),
		});

		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));

		await expect(
			result.current.register({
				email: 'anna.kowalska@example.com',
				password: 'sekret123',
				firstName: 'Anna',
				lastName: 'Kowalska',
				phone: '+48123456789',
				dataProcessingConsent: true,
			})
		).rejects.toThrow('Konto z tym adresem email juz istnieje.');

		expect(result.current.user).toBeNull();
	});

	it('throws a default error message when register returns non-201 without message', async () => {
		vi.mocked(authApi.register).mockResolvedValueOnce({
			status: 400,
			data: {} as never,
			headers: new Headers(),
		});

		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));

		await expect(
			result.current.register({
				email: 'test@example.com',
				password: 'sekret123',
				firstName: 'Jan',
				lastName: 'Test',
				phone: '+48123456789',
				dataProcessingConsent: true,
			})
		).rejects.toThrow('Błąd rejestracji');

		expect(result.current.user).toBeNull();
	});

	it('throws a connection error when register fails due to network error', async () => {
		vi.mocked(authApi.register).mockRejectedValueOnce(new TypeError('Failed to fetch'));

		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));

		await expect(
			result.current.register({
				email: 'anna.kowalska@example.com',
				password: 'sekret123',
				firstName: 'Anna',
				lastName: 'Kowalska',
				phone: '+48123456789',
				dataProcessingConsent: true,
			})
		).rejects.toThrow('Nie udało się połączyć z serwerem. Spróbuj ponownie.');

		expect(result.current.user).toBeNull();
	});

	it('throws a connection error when register returns status 500 or higher', async () => {
		vi.mocked(authApi.register).mockResolvedValueOnce({
			status: 500,
			data: {},
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof authApi.register>>);

		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));

		await expect(
			result.current.register({
				email: 'anna.kowalska@example.com',
				password: 'sekret123',
				firstName: 'Anna',
				lastName: 'Kowalska',
				phone: '+48123456789',
				dataProcessingConsent: true,
			})
		).rejects.toThrow('Nie udało się połączyć z serwerem. Spróbuj ponownie.');

		expect(result.current.user).toBeNull();
	});

	it('throws an error when API returns 401', async () => {
		vi.mocked(authApi.login).mockResolvedValueOnce({
			status: 401,
			data: {
				code: 'INVALID_CREDENTIALS',
				message: 'Niepoprawny email lub hasło.',
			},
			headers: new Headers(),
		});

		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));

		await expect(
			result.current.login({
				email: 'anna.kowalska@example.com',
				password: 'wrong',
			})
		).rejects.toThrow('Niepoprawny email lub hasło.');

		expect(result.current.user).toBeNull();
	});

	it('throws a default error message when API returns 403 without message', async () => {
		vi.mocked(authApi.login).mockResolvedValueOnce({
			status: 403,
			data: {} as never,
			headers: new Headers(),
		});

		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));

		await expect(
			result.current.login({
				email: 'test@example.com',
				password: '123',
			})
		).rejects.toThrow('Błąd logowania');

		expect(result.current.user).toBeNull();
	});

	it('throws a connection error when login fails due to network error', async () => {
		vi.mocked(authApi.login).mockRejectedValueOnce(new TypeError('Failed to fetch'));

		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));

		await expect(
			result.current.login({
				email: 'anna.kowalska@example.com',
				password: 'sekret123',
			})
		).rejects.toThrow('Nie udało się połączyć z serwerem. Spróbuj ponownie.');

		expect(result.current.user).toBeNull();
	});

	it('throws a connection error when login returns status 500 or higher', async () => {
		vi.mocked(authApi.login).mockResolvedValueOnce({
			status: 500,
			data: {},
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof authApi.login>>);

		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));

		await expect(
			result.current.login({
				email: 'anna.kowalska@example.com',
				password: 'sekret123',
			})
		).rejects.toThrow('Nie udało się połączyć z serwerem. Spróbuj ponownie.');

		expect(result.current.user).toBeNull();
	});

	it('logs out a user and resets user to null', async () => {
		const { result } = setupAuth();
		await waitFor(() => expect(result.current.isLoading).toBe(false));
		await performSuccessfulLogin(result);
		await waitFor(() => expect(result.current.user).toEqual(mockUser));

		await act(async () => {
			await result.current.logout();
		});

		await waitFor(() => {
			expect(result.current.user).toBeNull();
		});
	});
});
