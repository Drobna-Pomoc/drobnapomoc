import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Topbar from '../src/components/layout/Topbar';
import * as useAuth from '../src/hooks/useAuth'
import type { CurrentUser } from '../src/api/generated/model';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
	const actual = await vi.importActual('react-router-dom');
	return {
		...actual,
		useNavigate: () => mockNavigate,
	};
});

describe('Topbar', () => {
	const mockLogout = vi.fn();
	const mockUser: CurrentUser = {
		id: 1,
		email: 'anna@example.com',
		firstName: 'Anna',
		lastName: 'Kowalska',
		phone: '+48123456789',
		roles: ['CLIENT'],
	};

	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('renders phone number and login/register buttons when user is guest', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: false,
			login: vi.fn(),
			logout: mockLogout,
			register: vi.fn(),
		});

		render(
			<MemoryRouter initialEntries={['/']}>
				<Topbar />
			</MemoryRouter>
		);

		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /zaloguj się/i })).toHaveAttribute('href', '/login');
		expect(screen.getByRole('link', { name: /zarejestruj się/i })).toHaveAttribute('href', '/register');
		expect(screen.queryByRole('button', { name: /wyloguj się/i })).not.toBeInTheDocument();
	});

	it('renders panel link and logout button outside dashboard and navigates home on logout', async () => {
		const user = userEvent.setup();
		mockLogout.mockResolvedValueOnce(undefined);

		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: mockUser,
			isLoading: false,
			login: vi.fn(),
			logout: mockLogout,
			register: vi.fn(),
		});

		render(
			<MemoryRouter initialEntries={['/']}>
				<Topbar />
			</MemoryRouter>
		);

		expect(screen.getByRole('link', { name: /przejdź do panelu/i })).toHaveAttribute('href', '/dashboard');
		const logoutBtn = screen.getByRole('button', { name: /wyloguj się/i });
		expect(logoutBtn).toBeInTheDocument();

		await user.click(logoutBtn);
		expect(mockLogout).toHaveBeenCalledTimes(1);
		expect(mockNavigate).toHaveBeenCalledWith('/');
	});

	it('renders Strona główna link instead of logout and panel buttons on dashboard', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: mockUser,
			isLoading: false,
			login: vi.fn(),
			logout: mockLogout,
			register: vi.fn(),
		});

		render(
			<MemoryRouter initialEntries={['/dashboard']}>
				<Topbar />
			</MemoryRouter>
		);

		expect(screen.getByRole('link', { name: /strona główna/i })).toHaveAttribute('href', '/');
		expect(screen.queryByRole('button', { name: /wyloguj się/i })).not.toBeInTheDocument();
		expect(screen.queryByRole('link', { name: /przejdź do panelu/i })).not.toBeInTheDocument();
	});

	it('hides auth action buttons on public SMS access link routes', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: false,
			login: vi.fn(),
			logout: mockLogout,
			register: vi.fn(),
		});

		render(
			<MemoryRouter initialEntries={['/l/some-token']}>
				<Topbar />
			</MemoryRouter>
		);

		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.queryByRole('link', { name: /zaloguj się/i })).not.toBeInTheDocument();
		expect(screen.queryByRole('link', { name: /zarejestruj się/i })).not.toBeInTheDocument();
	});
});
