import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DashboardRoot } from '@/app/routes/dashboard/root';
import { DashboardIndexRoute } from '@/app/routes/dashboard/index';
import type { AccountRole, CurrentUser } from '@/api/generated/model';
import { ProtectedRoute } from '@/lib/auth';
import { createTestQueryClient, renderWithProviders } from '@/testing/test-utils';

const mockGetCurrentUser = vi.fn();
const mockApiLogout = vi.fn();

vi.mock('@/api/generated/auth', () => ({
	getCurrentUser: (...args: unknown[]) => mockGetCurrentUser(...args),
	login: vi.fn(),
	register: vi.fn(),
	logout: (...args: unknown[]) => mockApiLogout(...args),
}));

describe('Dashboard Routing & Sidebar', () => {
	const createUser = (roles: AccountRole[]): CurrentUser => ({
		id: 1,
		email: 'user@drobnapomoc.dev',
		firstName: 'Anna',
		lastName: 'Klient',
		phone: '+48600000001',
		roles,
	});

	const renderDashboardRoutes = (options: {
		initialEntry?: string;
		user?: CurrentUser | null;
		loading?: boolean;
	}) => {
		const queryClient = options.loading
			? createTestQueryClient()
			: createTestQueryClient({ user: options.user ?? null });

		return renderWithProviders(
			<Routes>
				<Route path="/" element={<div>Strona główna</div>} />
				<Route path="/login" element={<div>Strona logowania</div>} />
				<Route
					path="/dashboard"
					element={
						<ProtectedRoute>
							<DashboardRoot />
						</ProtectedRoute>
					}
				>
					<Route index element={<DashboardIndexRoute />} />
					<Route path="settings" element={<h2>Ustawienia konta</h2>} />
					<Route
						path="requests/:requestId"
						element={<div data-testid="request-details-view">Szczegóły zlecenia</div>}
					/>
					<Route
						path="client/active"
						element={<div data-testid="view-client-active">Aktualne</div>}
					/>
					<Route
						path="client/history"
						element={<div data-testid="view-client-history">Historia</div>}
					/>
					<Route
						path="client/new"
						element={<div data-testid="view-client-new">Nowe</div>}
					/>
					<Route
						path="client/clients"
						element={<div data-testid="view-client-clients">Podopieczni</div>}
					/>
					<Route
						path="client/caregivers"
						element={<div data-testid="view-client-caregivers">Opiekunowie</div>}
					/>
					<Route
						path="contractor/requests"
						element={<div data-testid="view-contractor-requests">Dostępne</div>}
					/>
					<Route
						path="contractor/offers"
						element={<div data-testid="view-contractor-offers">Oferty</div>}
					/>
					<Route
						path="contractor/assignments"
						element={<div data-testid="view-contractor-assignments">Realizacje</div>}
					/>
					<Route
						path="contractor/history"
						element={<div data-testid="view-contractor-history">Historia wyk.</div>}
					/>
					<Route
						path="contractor/profile"
						element={<div data-testid="view-contractor-profile">Profil wyk.</div>}
					/>
					<Route
						path="consultant/overview"
						element={<div data-testid="view-consultant-overview">Przegląd</div>}
					/>
					<Route
						path="consultant/consents"
						element={<div data-testid="view-consultant-consents">Zgody</div>}
					/>
					<Route
						path="admin/requests"
						element={<div data-testid="view-admin-requests">Admin zgłoszenia</div>}
					/>
					<Route
						path="admin/contractors"
						element={<div data-testid="view-admin-contractors">Admin wykonawcy</div>}
					/>
					<Route
						path="admin/complaints"
						element={<div data-testid="view-admin-complaints">Admin reklamacje</div>}
					/>
				</Route>
			</Routes>,
			{
				queryClient,
				initialEntries: [options.initialEntry ?? '/dashboard'],
			}
		);
	};

	beforeEach(() => {
		vi.clearAllMocks();
		mockGetCurrentUser.mockResolvedValue({
			status: 401,
			data: { code: 'UNAUTHENTICATED', message: 'Brak sesji' },
			headers: new Headers(),
		});
	});

	it('shows loading indicator while session is being checked', () => {
		mockGetCurrentUser.mockImplementation(() => new Promise(() => {}));

		renderDashboardRoutes({ loading: true });

		expect(screen.getByText('Ładowanie...')).toBeInTheDocument();
	});

	it('redirects unauthenticated user to /login', () => {
		renderDashboardRoutes({ user: null });

		expect(screen.getByText('Strona logowania')).toBeInTheDocument();
	});

	it('shows Zleceniodawca tab with submenu and onboarding contractor tab for CLIENT role', async () => {
		const user = userEvent.setup();
		renderDashboardRoutes({ user: createUser(['CLIENT']) });

		expect(screen.getAllByText('Witaj, Anna!').length).toBeGreaterThanOrEqual(1);
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-expanded',
			'true'
		);
		expect(screen.getByTestId('view-client-active')).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Aktualne zlecenia' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		expect(screen.queryByRole('link', { name: 'Moi podopieczni' })).not.toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Moi opiekunowie' })).toBeInTheDocument();
		expect(screen.queryByRole('tab', { name: 'Konsultant' })).not.toBeInTheDocument();
		expect(screen.queryByRole('tab', { name: 'Administrator' })).not.toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Historia zleceń' }));
		expect(screen.getByTestId('view-client-history')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Nowe zlecenie' }));
		expect(screen.getByTestId('view-client-new')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Moi opiekunowie' }));
		expect(screen.getByTestId('view-client-caregivers')).toBeInTheDocument();

		await user.click(screen.getByRole('tab', { name: 'Wykonawca' }));
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-expanded',
			'false'
		);
		expect(screen.getByTestId('view-contractor-profile')).toBeInTheDocument();
	});

	it('shows Moi podopieczni submenu item for CAREGIVER role', async () => {
		const user = userEvent.setup();
		renderDashboardRoutes({ user: createUser(['CAREGIVER']) });

		expect(screen.getByTestId('view-client-active')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Moi podopieczni' }));
		expect(screen.getByTestId('view-client-clients')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Moi opiekunowie' }));
		expect(screen.getByTestId('view-client-caregivers')).toBeInTheDocument();
	});

	it('shows contractor submenu when user has CONTRACTOR role', async () => {
		const user = userEvent.setup();
		renderDashboardRoutes({ user: createUser(['CONTRACTOR']) });

		expect(screen.queryByRole('tab', { name: 'Zleceniodawca' })).not.toBeInTheDocument();
		expect(screen.getByRole('tab', { name: 'Wykonawca' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		expect(screen.getByTestId('view-contractor-requests')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Moje oferty' }));
		expect(screen.getByTestId('view-contractor-offers')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Moje realizacje' }));
		expect(screen.getByTestId('view-contractor-assignments')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Historia realizacji' }));
		expect(screen.getByTestId('view-contractor-history')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Profil wykonawcy' }));
		expect(screen.getByTestId('view-contractor-profile')).toBeInTheDocument();
	});

	it('supports multi-role navigation, settings link, and logout', async () => {
		const user = userEvent.setup();
		mockApiLogout.mockResolvedValueOnce({ status: 204, data: undefined, headers: new Headers() });

		renderDashboardRoutes({
			user: createUser(['CLIENT', 'CONTRACTOR', 'CONSULTANT', 'ADMIN']),
		});

		await user.click(screen.getByRole('tab', { name: 'Konsultant' }));
		expect(screen.getByTestId('view-consultant-overview')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Zgody RODO' }));
		expect(screen.getByTestId('view-consultant-consents')).toBeInTheDocument();

		await user.click(screen.getByRole('tab', { name: 'Administrator' }));
		expect(screen.getByTestId('view-admin-requests')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Wykonawcy' }));
		expect(screen.getByTestId('view-admin-contractors')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Reklamacje' }));
		expect(screen.getByTestId('view-admin-complaints')).toBeInTheDocument();

		await user.click(screen.getByRole('link', { name: 'Ustawienia konta' }));
		expect(screen.getByRole('heading', { name: 'Ustawienia konta' })).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Wyloguj się' }));
		await waitFor(() => {
			expect(mockApiLogout).toHaveBeenCalledTimes(1);
			expect(screen.getByText('Strona główna')).toBeInTheDocument();
		});
	});

	it('keeps Zleceniodawca tab active without active submenu item on /dashboard/requests/:requestId', async () => {
		const user = userEvent.setup();
		renderDashboardRoutes({
			user: createUser(['CLIENT', 'CONTRACTOR']),
			initialEntry: '/dashboard/requests/42',
		});

		expect(screen.getByTestId('request-details-view')).toBeInTheDocument();
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		expect(screen.getByRole('link', { name: 'Aktualne zlecenia' })).not.toHaveAttribute(
			'aria-current'
		);

		await user.click(screen.getByRole('link', { name: 'Nowe zlecenie' }));
		expect(screen.getByTestId('view-client-new')).toBeInTheDocument();
	});
});
