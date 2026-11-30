import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import DashboardPage from '../src/pages/DashboardPage';
import * as useAuth from '../src/hooks/useAuth'
import type { AccountRole, CurrentUser } from '../src/api/generated/model';

vi.mock('../src/components/forms/ServiceRequestForm', () => ({
	default: () => <div data-testid="service-request-form-mock">Formularz zlecenia</div>,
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

	const renderDashboard = () =>
		render(
			<MemoryRouter initialEntries={['/dashboard']}>
				<Routes>
					<Route path="/" element={<div>Strona główna</div>} />
					<Route path="/dashboard" element={<DashboardPage />} />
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

	it('shows Zleceniodawca and Zostań wykonawcą tabs for CLIENT role', async () => {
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
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByTestId('service-request-form-mock')).toBeInTheDocument();
		expect(screen.queryByRole('tab', { name: 'Konsultant' })).not.toBeInTheDocument();
		expect(screen.queryByRole('tab', { name: 'Administrator' })).not.toBeInTheDocument();

		await user.click(screen.getByRole('tab', { name: 'Wykonawca' }));
		expect(screen.getByRole('heading', { name: 'Panel wykonawcy' })).toBeInTheDocument();
		expect(
			screen.getByText(/Twoje konto nie posiada jeszcze roli wykonawcy/i)
		).toBeInTheDocument();
	});

	it('shows Zleceniodawca tab for CAREGIVER role', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CAREGIVER']),
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByTestId('service-request-form-mock')).toBeInTheDocument();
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
		expect(screen.getByRole('tab', { name: 'Wykonawca' })).toHaveAttribute('aria-selected', 'true');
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
});
