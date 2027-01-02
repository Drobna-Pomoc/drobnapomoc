import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CurrentUser } from '@/api/generated/model';
import { LoginRoute } from '@/app/routes/auth/login';
import { ClientActiveRoute } from '@/app/routes/dashboard/client/active';
import { ClientCaregiversRoute } from '@/app/routes/dashboard/client/caregivers';
import { ClientHistoryRoute } from '@/app/routes/dashboard/client/history';
import { ClientNewRoute } from '@/app/routes/dashboard/client/new';
import { Topbar } from '@/components/layouts';
import { Notifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { isSafeRedirectPath, paths } from '@/config/paths';
import { Authorization, POLICIES, ROLES } from '@/lib/authorization';
import { useNotifications } from '@/stores/notifications';
import { renderWithProviders } from '@/testing/test-utils';

const mockGetCurrentUser = vi.fn();

vi.mock('@/api/generated/auth', () => ({
	getCurrentUser: (...args: unknown[]) => mockGetCurrentUser(...args),
	login: vi.fn(),
	register: vi.fn(),
	logout: vi.fn(),
}));

const adminOnlyUser: CurrentUser = {
	id: 99,
	email: 'admin@example.com',
	firstName: 'Adam',
	lastName: 'Admin',
	phone: '+48600000099',
	roles: ['ADMIN'],
};

const clientCaregiverUser: CurrentUser = {
	id: 1,
	email: 'anna@example.com',
	firstName: 'Anna',
	lastName: 'Kowalska',
	phone: '+48600000001',
	roles: ['CLIENT', 'CAREGIVER'],
};

describe('Core Architecture: env, paths, authorization, notifications, and guards', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('provides validated env defaults and safe redirect path checks', () => {
		expect(env.API_URL).toBe('/v1');
		expect(env.SUPPORT_PHONE).toBe('22 112 17 17');
		expect(env.IS_TEST).toBe(true);

		expect(isSafeRedirectPath('/dashboard/client/active')).toBe(true);
		expect(isSafeRedirectPath('/dashboard/requests/42?tab=offers')).toBe(true);
		expect(isSafeRedirectPath('//evil.example/phish')).toBe(false);
		expect(isSafeRedirectPath('https://evil.example')).toBe(false);
		expect(isSafeRedirectPath('')).toBe(false);
		expect(isSafeRedirectPath(null)).toBe(false);

		expect(paths.app.client.new.getHref()).toBe('/dashboard/client/new');
		expect(paths.app.client.new.getHref({ clientId: 15 })).toBe(
			'/dashboard/client/new?clientId=15'
		);
		expect(paths.app.requestDetails.getHref('42')).toBe('/dashboard/requests/42');
	});

	it('evaluates RBAC and PBAC policies correctly for multi-role users', () => {
		expect(POLICIES['dashboard:client'](clientCaregiverUser)).toBe(true);
		expect(POLICIES['dashboard:caregiver'](clientCaregiverUser)).toBe(true);
		expect(POLICIES['contractor:onboard'](clientCaregiverUser)).toBe(true);
		expect(POLICIES['operator:manage'](clientCaregiverUser)).toBe(false);
		expect(POLICIES['operator:manage'](adminOnlyUser)).toBe(true);

		renderWithProviders(
			<div>
				<Authorization
					allowedRoles={[ROLES.ADMIN]}
					forbiddenFallback={<span>Brak dostępu admina</span>}
				>
					<span>Sekcja admina</span>
				</Authorization>
				<Authorization policyCheck={POLICIES['dashboard:caregiver'](clientCaregiverUser)}>
					<span>Sekcja opiekuna</span>
				</Authorization>
			</div>,
			{ user: clientCaregiverUser }
		);

		expect(screen.getByText('Brak dostępu admina')).toBeInTheDocument();
		expect(screen.queryByText('Sekcja admina')).not.toBeInTheDocument();
		expect(screen.getByText('Sekcja opiekuna')).toBeInTheDocument();
	});

	it('adds and dismisses Zustand notifications cleanly', async () => {
		const user = userEvent.setup();
		renderWithProviders(<Notifications />);

		act(() => {
			useNotifications.getState().addNotification({
				type: 'success',
				title: 'Zapisano zmiany',
				message: 'Wszystko gotowe.',
			});
		});

		expect(await screen.findByText('Zapisano zmiany')).toBeInTheDocument();
		expect(screen.getByText('Wszystko gotowe.')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Zamknij powiadomienie' }));
		expect(screen.queryByText('Zapisano zmiany')).not.toBeInTheDocument();
	});

	it('guards all 4 client routes against non-client users', () => {
		const routesToCheck = [
			{ path: '/dashboard/client/active', element: <ClientActiveRoute /> },
			{ path: '/dashboard/client/history', element: <ClientHistoryRoute /> },
			{ path: '/dashboard/client/new', element: <ClientNewRoute /> },
			{ path: '/dashboard/client/caregivers', element: <ClientCaregiversRoute /> },
		];

		for (const route of routesToCheck) {
			const { unmount } = renderWithProviders(
				<Routes>
					<Route path="/dashboard" element={<div>Dashboard root</div>} />
					<Route path={route.path} element={route.element} />
				</Routes>,
				{ user: adminOnlyUser, initialEntries: [route.path] }
			);

			expect(screen.getByText('Dashboard root')).toBeInTheDocument();
			unmount();
		}
	});

	it('does not fetch /auth/me when Topbar renders in minimal variant for SMS links', () => {
		renderWithProviders(<Topbar variant="minimal" />);
		expect(mockGetCurrentUser).not.toHaveBeenCalled();
	});

	it('redirects already authenticated users away from LoginRoute and blocks unsafe redirectTo', () => {
		renderWithProviders(
			<Routes>
				<Route path="/login" element={<LoginRoute />} />
				<Route path="/dashboard" element={<div>Dashboard home</div>} />
			</Routes>,
			{
				user: clientCaregiverUser,
				initialEntries: ['/login?redirectTo=//evil.example/steal'],
			}
		);

		expect(screen.getByText('Dashboard home')).toBeInTheDocument();
	});
});
