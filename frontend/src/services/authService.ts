import { login as apiLogin, logout as apiLogout, register as apiRegister, getCurrentUser } from '../api/generated/auth';
import type { CurrentUser, LoginInput, RegisterInput } from '../api/generated/model';
import { getCsrfToken } from '../api/csrf';
import { getCsrfHeaders } from './apiHelpers';

const SERVER_CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';

export async function fetchCurrentUser(): Promise<CurrentUser | null> {
    try {
        const response = await getCurrentUser();
        return response.status === 200 ? response.data : null;
    } catch {
        return null;
    }
}

async function ensureCsrfToken(): Promise<void> {
    if (!getCsrfToken()) {
        await fetchCurrentUser();
    }
}

export async function loginService(credentials: LoginInput): Promise<CurrentUser> {
    let response;
    try {
        await ensureCsrfToken();
        response = await apiLogin(credentials, { headers: getCsrfHeaders() });
    } catch {
        throw new Error(SERVER_CONNECTION_ERROR);
    }

    if (response.status === 204) {
        const user = await fetchCurrentUser();
        if (!user) {
            throw new Error(SERVER_CONNECTION_ERROR);
        }
        return user;
    }
    if (response.status >= 500) {
        throw new Error(SERVER_CONNECTION_ERROR);
    }
    throw new Error(response.data?.message || 'Błąd logowania');
};

export async function logoutService() {
    await apiLogout({ headers: getCsrfHeaders() });
};

export async function registerService(data: RegisterInput): Promise<CurrentUser> {
    let response;
    try {
        await ensureCsrfToken();
        response = await apiRegister(data, { headers: getCsrfHeaders() });
    } catch {
        throw new Error(SERVER_CONNECTION_ERROR);
    }

    if (response.status === 201) {
        return loginService({ email: data.email, password: data.password });
    }
    if (response.status >= 500) {
        throw new Error(SERVER_CONNECTION_ERROR);
    }
    throw new Error(response.data.message || 'Błąd rejestracji');
};
