import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Topbar } from '@/components/layouts';
import type { CurrentUser } from '@/api/generated/model';
import { renderWithProviders } from '@/testing/test-utils';

const mockNavigate = vi.fn();
const mockApiLogout = vi.fn();

vi.mock('react-router-dom', async () => {
	const actual = await vi.importActual('react-router-dom');
	return {
		...actual,
		useNavigate: () => mockNavigate,
	};
});

vi.mock('@/api/generated/auth', () => ({
	getCurrentUser: vi.fn(),
	login: vi.fn(),
	register: vi.fn(),
	logout: (...args: unknown[]) => mockApiLogout(...args),
}));

describe('Topbar', () => {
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
		renderWithProviders(<Topbar variant="public" />, { user: null });

		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /zaloguj się/i })).toHaveAttribute('href', '/login');
		expect(screen.getByRole('link', { name: /zarejestruj się/i })).toHaveAttribute(
			'href',
			'/register'
		);
		expect(screen.queryByRole('button', { name: /wyloguj się/i })).not.toBeInTheDocument();
	});

	it('renders panel link and logout button outside dashboard and navigates home on logout', async () => {
		const user = userEvent.setup();
		mockApiLogout.mockResolvedValueOnce({ status: 204, data: undefined, headers: new Headers() });

		renderWithProviders(<Topbar variant="public" />, { user: mockUser });

		expect(screen.getByRole('link', { name: /przejdź do panelu/i })).toHaveAttribute(
			'href',
			'/dashboard'
		);
		const logoutBtn = screen.getByRole('button', { name: /wyloguj się/i });
		expect(logoutBtn).toBeInTheDocument();

		await user.click(logoutBtn);
		expect(mockApiLogout).toHaveBeenCalledTimes(1);
		expect(mockNavigate).toHaveBeenCalledWith('/');
	});

	it('renders Strona główna link instead of logout and panel buttons in dashboard variant', () => {
		renderWithProviders(<Topbar variant="dashboard" />, { user: mockUser });

		expect(screen.getByRole('link', { name: /strona główna/i })).toHaveAttribute('href', '/');
		expect(screen.queryByRole('button', { name: /wyloguj się/i })).not.toBeInTheDocument();
		expect(screen.queryByRole('link', { name: /przejdź do panelu/i })).not.toBeInTheDocument();
	});

	it('hides auth action buttons in minimal variant for public SMS links', () => {
		renderWithProviders(<Topbar variant="minimal" />, { user: null });

		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.queryByRole('link', { name: /zaloguj się/i })).not.toBeInTheDocument();
		expect(screen.queryByRole('link', { name: /zarejestruj się/i })).not.toBeInTheDocument();
	});
});
