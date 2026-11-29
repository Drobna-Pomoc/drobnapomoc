import { login as apiLogin, logout as apiLogout, register as apiRegister, getCurrentUser } from '../api/generated/auth';
import type { CurrentUser, LoginInput, RegisterInput } from '../api/generated/model';

const SERVER_CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';

export async function fetchCurrentUser(): Promise<CurrentUser | null> {
    try {
        const response = await getCurrentUser();
        return response.status === 200 ? response.data : null;
    } catch {
        return null;
    }
}
export async function loginService(credentials: LoginInput): Promise<CurrentUser> {
    let response;
    try {
        response = await apiLogin(credentials);
    } catch {
        throw new Error(SERVER_CONNECTION_ERROR);
    }

    if (response.status === 200) {
        return response.data;
    }
    if (response.status >= 500) {
        throw new Error(SERVER_CONNECTION_ERROR);
    }
    throw new Error(response.data.message || 'Błąd logowania');
};

export async function logoutService() {
    await apiLogout();
};

export async function registerService(data: RegisterInput): Promise<CurrentUser> {
    let response;
    try {
        response = await apiRegister(data);
    } catch {
        throw new Error(SERVER_CONNECTION_ERROR);
    }

    if (response.status === 201) {
        return response.data;
    }
    if (response.status >= 500) {
        throw new Error(SERVER_CONNECTION_ERROR);
    }
    throw new Error(response.data.message || 'Błąd rejestracji');
};