import { useCallback } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as z from 'zod';
import {
	getCurrentUser,
	login as apiLogin,
	logout as apiLogout,
	register as apiRegister,
} from '@/api/generated/auth';
import type { CurrentUser, LoginInput, RegisterInput } from '@/api/generated/model';
import { paths } from '@/config/paths';
import {
	SERVER_CONNECTION_ERROR,
	ensureCsrfToken,
	getCsrfHeaders,
} from '@/lib/api-client';
import { REGISTER_PHONE_PATTERN } from '@/utils/format';

export const userQueryKey = ['authenticated-user'] as const;

export const loginInputSchema = z.object({
	email: z.string().refine((v) => v.trim().length > 0, 'Podaj adres e-mail'),
	password: z.string().min(1, 'Podaj hasło'),
});

export type LoginFormInput = z.infer<typeof loginInputSchema>;

export const registerInputSchema = z
	.object({
		email: z.string().refine((v) => v.trim().length > 0, 'Podaj adres e-mail'),
		firstName: z.string().refine((v) => v.trim().length > 0, 'Podaj imię'),
		lastName: z.string().refine((v) => v.trim().length > 0, 'Podaj nazwisko'),
		phone: z
			.string()
			.refine(
				(v) => REGISTER_PHONE_PATTERN.test(v.replace(/\s+/g, '')),
				'Podaj poprawny numer telefonu'
			),
		password: z.string().min(8, 'Hasło musi mieć przynajmniej 8 znaków'),
		confirmPassword: z.string(),
		dataProcessingConsent: z.boolean().refine((val) => val === true, {
			message: 'Wymagana jest zgoda na przetwarzanie danych osobowych',
		}),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: 'Hasła nie są zgodne',
		path: ['confirmPassword'],
	});

export type RegisterFormInput = z.infer<typeof registerInputSchema>;

export async function getUser(): Promise<CurrentUser | null> {
	try {
		const response = await getCurrentUser();
		return response.status === 200 ? response.data : null;
	} catch {
		return null;
	}
}

export async function loginWithEmailAndPassword(credentials: LoginInput): Promise<CurrentUser> {
	let response;
	try {
		await ensureCsrfToken();
		response = await apiLogin(credentials, { headers: getCsrfHeaders() });
	} catch {
		throw new Error(SERVER_CONNECTION_ERROR);
	}

	if (response.status === 204) {
		const user = await getUser();
		if (!user) {
			throw new Error(SERVER_CONNECTION_ERROR);
		}
		return user;
	}
	if (response.status >= 500) {
		throw new Error(SERVER_CONNECTION_ERROR);
	}
	throw new Error(response.data?.message || 'Błąd logowania');
}

export async function registerWithEmailAndPassword(data: RegisterInput): Promise<CurrentUser> {
	let response;
	try {
		await ensureCsrfToken();
		response = await apiRegister(data, { headers: getCsrfHeaders() });
	} catch {
		throw new Error(SERVER_CONNECTION_ERROR);
	}

	if (response.status === 201) {
		return loginWithEmailAndPassword({ email: data.email, password: data.password });
	}
	if (response.status >= 500) {
		throw new Error(SERVER_CONNECTION_ERROR);
	}
	throw new Error(response.data?.message || 'Błąd rejestracji');
}

export async function logout(): Promise<void> {
	await apiLogout({ headers: getCsrfHeaders() });
}

export function useUser() {
	return useQuery({
		queryKey: userQueryKey,
		queryFn: getUser,
		staleTime: 1000 * 60 * 5,
		retry: false,
	});
}

export function useLogin(options?: { onSuccess?: (user: CurrentUser) => void }) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: loginWithEmailAndPassword,
		onSuccess: (user) => {
			queryClient.setQueryData(userQueryKey, user);
			options?.onSuccess?.(user);
		},
	});
}

export function useRegister(options?: { onSuccess?: (user: CurrentUser) => void }) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: registerWithEmailAndPassword,
		onSuccess: (user) => {
			queryClient.setQueryData(userQueryKey, user);
			options?.onSuccess?.(user);
		},
	});
}

export function useLogout(options?: { onSuccess?: () => void }) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: logout,
		onSuccess: () => {
			queryClient.clear();
			queryClient.setQueryData(userQueryKey, null);
			options?.onSuccess?.();
		},
	});
}

export function useRefreshUser() {
	const queryClient = useQueryClient();

	return useCallback(async (): Promise<CurrentUser | null> => {
		const updated = await getUser();
		queryClient.setQueryData(userQueryKey, updated);
		return updated;
	}, [queryClient]);
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
	const user = useUser();
	const location = useLocation();

	if (user.isLoading) {
		return (
			<div className="dashboard-loading-wrapper">
				<p className="dashboard-loading">Ładowanie...</p>
			</div>
		);
	}

	if (!user.data) {
		const redirectTo = `${location.pathname}${location.search}`;
		return <Navigate to={paths.auth.login.getHref(redirectTo)} replace />;
	}

	return <>{children}</>;
}
