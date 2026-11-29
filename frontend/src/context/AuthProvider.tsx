import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { CurrentUser, LoginInput, RegisterInput } from '../api/generated/model';
import { fetchCurrentUser, loginService, registerService, logoutService } from '../services/authService';
import { AuthContext } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<CurrentUser | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		void fetchCurrentUser()
			.then(setUser)
			.catch(() => {
				setUser(null);
			})
			.finally(() => setIsLoading(false));
	}, []);

	const login = async (credentials: LoginInput) => {
		const updated = await loginService(credentials);
        setUser(updated);
	};

	const logout = async () => {
		logoutService();
		setUser(null);
	};

	const register = async (data: RegisterInput) => {
		const updated = await registerService(data);
        setUser(updated);
	};

	return (
		<AuthContext.Provider value={{ user, isLoading, login, logout, register }}>
			{children}
		</AuthContext.Provider>
	);
}