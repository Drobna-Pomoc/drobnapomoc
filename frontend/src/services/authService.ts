import { login as apiLogin, logout as apiLogout, register as apiRegister, getCurrentUser } from '../api/generated/auth';
import type { CurrentUser, LoginInput, RegisterInput } from '../api/generated/model';
import { handleApi } from './apiGateway';

export async function fetchCurrentUser(): Promise<CurrentUser | null> {
    return handleApi(getCurrentUser, [200]);
}
export async function loginService(credentials: LoginInput): Promise<CurrentUser> {
    return handleApi(() => apiLogin(credentials), [200]);
};

export async function logoutService(): Promise<void> {
    return handleApi(apiLogout, [200, 204])
};

export async function registerService(data: RegisterInput): Promise<CurrentUser> {
    return handleApi(() => apiRegister(data), [201]);
};