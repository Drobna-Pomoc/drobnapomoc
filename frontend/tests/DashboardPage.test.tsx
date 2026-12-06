import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import DashboardPage from '../src/pages/DashboardPage';
import * as useAuth from '../src/hooks/useAuth';
import type { AccountRole, CurrentUser } from '../src/api/generated/model';
import type { ClientSubView } from '../src/components/panels/ClientPanel';

vi.mock('../src/components/panels/AccountSettingsPanel', () => ({
	default: () => (
		<div data-testid="account-settings-panel-mock">
			<h2>Ustawienia konta</h2>
		</div>
	),
}));

vi.mock('../src/components/panels/ClientPanel', () => ({
	default: ({
		activeView,
		onViewChange,
		requestIdParam,
		onBackFromRequestDetails,
	}: {
		activeView: ClientSubView;
		onViewChange: (view: ClientSubView) => void;
		requestIdParam?: string;
		onBackFromRequestDetails?: (targetView?: ClientSubView) => void;
	}) =>
		requestIdParam ? (
			<div data-testid="service-request-details-mock" data-request-id={requestIdParam}>
				<button type="button" onClick={() => onBackFromRequestDetails?.('history')}>
					Wróć do historii
				</button>
			</div>
		) : (
			<div data-testid="client-panel-mock" data-active-view={activeView}>
				<button type="button" onClick={() => onViewChange('new')}>
					Przejdź do formularza
				</button>
			</div>
		),
}));

describe('DashboardPage', () => {
	const createUser = (roles: AccountRole[]): CurrentUser => ({
		id: 1,
		email: 'user@drobnapomoc.dev',
		firstName: 'Anna',
		lastName: 'Klient',
		phone: '+48600000001',
		roles,
	});

	const renderDashboard = (initialEntry = '/dashboard') =>
		render(
			<MemoryRouter initialEntries={[initialEntry]}>
				<Routes>
					<Route path="/" element={<div>Strona główna</div>} />
					<Route path="/dashboard/*" element={<DashboardPage />} />
					<Route path="/login" element={<div>Strona logowania</div>} />
				</Routes>
			</MemoryRouter>
		);

	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('shows loading indicator while session is being checked', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: true,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.getByText('Ładowanie...')).toBeInTheDocument();
	});

	it('redirects unauthenticated user to /login', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.getByText('Strona logowania')).toBeInTheDocument();
	});

	it('shows Zleceniodawca tab with submenu and switches to contractor panel for CLIENT role', async () => {
		const user = userEvent.setup();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CLIENT']),
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.getByText('Witaj, Anna!')).toBeInTheDocument();
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-expanded',
			'true'
		);
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'active'
		);
		expect(screen.getByRole('button', { name: 'Aktualne zlecenia' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		expect(screen.queryByRole('button', { name: 'Moi podopieczni' })).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Moi opiekunowie' })).toBeInTheDocument();
		expect(screen.queryByRole('tab', { name: 'Konsultant' })).not.toBeInTheDocument();
		expect(screen.queryByRole('tab', { name: 'Administrator' })).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Historia zleceń' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'history'
		);

		await user.click(screen.getByRole('button', { name: 'Nowe zlecenie' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute('data-active-view', 'new');

		await user.click(screen.getByRole('button', { name: 'Moi opiekunowie' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'caregivers'
		);

		await user.click(screen.getByRole('tab', { name: 'Wykonawca' }));
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-expanded',
			'false'
		);
		expect(screen.queryByRole('button', { name: 'Aktualne zlecenia' })).not.toBeInTheDocument();
		expect(screen.getByRole('heading', { name: 'Panel wykonawcy' })).toBeInTheDocument();
		expect(
			screen.getByText(/Twoje konto nie posiada jeszcze roli wykonawcy/i)
		).toBeInTheDocument();
	});

	it('shows Zleceniodawca tab and ClientPanel for CAREGIVER role', async () => {
		const user = userEvent.setup();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CAREGIVER']),
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'active'
		);

		await user.click(screen.getByRole('button', { name: 'Moi podopieczni' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'clients'
		);

		await user.click(screen.getByRole('button', { name: 'Moi opiekunowie' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'caregivers'
		);

		await user.click(screen.getByRole('button', { name: 'Przejdź do formularza' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute('data-active-view', 'new');
	});

	it('shows contractor panel when user has CONTRACTOR role', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CONTRACTOR']),
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.queryByRole('tab', { name: 'Zleceniodawca' })).not.toBeInTheDocument();
		expect(screen.getByRole('tab', { name: 'Wykonawca' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		expect(screen.getByRole('heading', { name: 'Panel wykonawcy' })).toBeInTheDocument();
	});

	it('shows all role tabs, settings view, and logs out to home page from sidebar', async () => {
		const user = userEvent.setup();
		const mockLogout = vi.fn().mockResolvedValueOnce(undefined);
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CLIENT', 'CONTRACTOR', 'CONSULTANT', 'ADMIN']),
			isLoading: false,
			login: vi.fn(),
			logout: mockLogout,
			register: vi.fn(),
		});

		renderDashboard();

		await user.click(screen.getByRole('tab', { name: 'Konsultant' }));
		expect(screen.getByRole('heading', { name: 'Panel konsultanta' })).toBeInTheDocument();

		await user.click(screen.getByRole('tab', { name: 'Administrator' }));
		expect(screen.getByRole('heading', { name: 'Panel administratora' })).toBeInTheDocument();

		await user.click(screen.getByRole('tab', { name: 'Wykonawca' }));
		expect(screen.getByRole('heading', { name: 'Panel wykonawcy' })).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Ustawienia konta' }));
		expect(screen.getByRole('heading', { name: 'Ustawienia konta' })).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Wyloguj się' }));
		expect(mockLogout).toHaveBeenCalledTimes(1);
		expect(screen.getByText('Strona główna')).toBeInTheDocument();
	});

	it('renders ServiceRequestDetails on /dashboard/requests/:requestId and exits via back or sidebar', async () => {
		const user = userEvent.setup();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CLIENT', 'CONTRACTOR']),
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		const first = renderDashboard('/dashboard/requests/42');

		expect(screen.getByTestId('service-request-details-mock')).toHaveAttribute(
			'data-request-id',
			'42'
		);
		expect(screen.getByRole('button', { name: 'Aktualne zlecenia' })).not.toHaveAttribute(
			'aria-current'
		);

		await user.click(screen.getByRole('button', { name: 'Wróć do historii' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'history'
		);

		first.unmount();
		const second = renderDashboard('/dashboard/requests/42');
		await user.click(screen.getByRole('button', { name: 'Nowe zlecenie' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute('data-active-view', 'new');

		second.unmount();
		renderDashboard('/dashboard/requests/42');
		await user.click(screen.getByRole('tab', { name: 'Wykonawca' }));
		expect(screen.getByRole('heading', { name: 'Panel wykonawcy' })).toBeInTheDocument();
	});
});
