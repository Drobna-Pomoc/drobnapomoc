import { createContext } from "react";
import type { CurrentUser, LoginInput, RegisterInput } from "../api/generated/model";

export interface AuthContextType {
	user: CurrentUser | null;
	isLoading: boolean;
	login: (credentials: LoginInput) => Promise<void>;
	logout: () => Promise<void>;
	register: (data: RegisterInput) => Promise<void>;
	refreshUser?: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
