import { useCallback } from 'react';
import type { ReactNode } from 'react';
import type { AccountRole, CurrentUser } from '@/api/generated/model';
import { useUser } from './auth';

export const ROLES = {
	CLIENT: 'CLIENT',
	CAREGIVER: 'CAREGIVER',
	CONTRACTOR: 'CONTRACTOR',
	CONSULTANT: 'CONSULTANT',
	ADMIN: 'ADMIN',
} as const satisfies Record<AccountRole, AccountRole>;

export type RoleTypes = keyof typeof ROLES;

export const POLICIES = {
	'dashboard:client': (user: CurrentUser) =>
		user.roles.includes(ROLES.CLIENT) || user.roles.includes(ROLES.CAREGIVER),
	'dashboard:caregiver': (user: CurrentUser) => user.roles.includes(ROLES.CAREGIVER),
	'dashboard:contractor': (user: CurrentUser) => user.roles.includes(ROLES.CONTRACTOR),
	'dashboard:consultant': (user: CurrentUser) => user.roles.includes(ROLES.CONSULTANT),
	'dashboard:admin': (user: CurrentUser) => user.roles.includes(ROLES.ADMIN),
	'operator:manage': (user: CurrentUser) =>
		user.roles.includes(ROLES.ADMIN) || user.roles.includes(ROLES.CONSULTANT),
	'contractor:onboard': (user: CurrentUser) => !user.roles.includes(ROLES.CONTRACTOR),
} as const;

export function useAuthorization() {
	const userQuery = useUser();
	const user = userQuery.data ?? null;

	const checkAccess = useCallback(
		({ allowedRoles }: { allowedRoles: readonly RoleTypes[] }): boolean => {
			if (!user) {
				return false;
			}
			if (allowedRoles.length === 0) {
				return true;
			}
			return user.roles.some((role) => allowedRoles.includes(role));
		},
		[user]
	);

	return {
		checkAccess,
		roles: user?.roles ?? [],
		user,
	};
}

type AuthorizationProps = {
	forbiddenFallback?: ReactNode;
	children: ReactNode;
} & (
	| {
			allowedRoles: readonly RoleTypes[];
			policyCheck?: never;
	  }
	| {
			allowedRoles?: never;
			policyCheck: boolean;
	  }
);

export function Authorization({
	policyCheck,
	allowedRoles,
	forbiddenFallback = null,
	children,
}: AuthorizationProps) {
	const { checkAccess } = useAuthorization();

	let canAccess = false;

	if (allowedRoles) {
		canAccess = checkAccess({ allowedRoles });
	}

	if (typeof policyCheck !== 'undefined') {
		canAccess = policyCheck;
	}

	return <>{canAccess ? children : forbiddenFallback}</>;
}
