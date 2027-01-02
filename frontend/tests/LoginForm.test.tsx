import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as authApi from '@/api/generated/auth';
import { LoginForm } from '@/features/auth/components/login-form';
import { renderWithProviders } from '@/testing/test-utils';

vi.mock('@/api/generated/auth', () => ({
	login: vi.fn(),
	logout: vi.fn(),
	register: vi.fn(),
	getCurrentUser: vi.fn(),
}));

describe('LoginForm', () => {
	const mockUser = {
		id: 1,
		email: 'anna@example.com',
		firstName: 'Anna',
		lastName: 'Kowalska',
		phone: '+48123456789',
		roles: ['CLIENT' as const],
	};

	beforeEach(() => {
		vi.clearAllMocks();
		document.cookie = 'XSRF-TOKEN=xsrf-123; path=/';
	});

	it('renders email and password inputs and a submit button', () => {
		renderWithProviders(<LoginForm />);

		expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/hasło/i)).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /zaloguj się/i })).toBeInTheDocument();
	});

	it('updates input values as user types', async () => {
		const user = userEvent.setup();
		renderWithProviders(<LoginForm />);

		const emailInput = screen.getByLabelText(/e-mail/i);
		const passwordInput = screen.getByLabelText(/hasło/i);

		await user.type(emailInput, 'test@example.com');
		await user.type(passwordInput, 'sekret123');

		expect(emailInput).toHaveValue('test@example.com');
		expect(passwordInput).toHaveValue('sekret123');
	});

	it('validates required email and password via Zod before submitting', async () => {
		const user = userEvent.setup();
		renderWithProviders(<LoginForm />);

		await user.click(screen.getByRole('button', { name: /zaloguj się/i }));
		expect(await screen.findByText('Podaj adres e-mail')).toBeInTheDocument();
		expect(authApi.login).not.toHaveBeenCalled();

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.click(screen.getByRole('button', { name: /zaloguj się/i }));
		expect(await screen.findByText('Podaj hasło')).toBeInTheDocument();
		expect(authApi.login).not.toHaveBeenCalled();
	});

	it('submits form, calls login API, and invokes onSuccess', async () => {
		const user = userEvent.setup();
		const onSuccess = vi.fn();
		vi.mocked(authApi.login).mockResolvedValueOnce({
			status: 204,
			data: undefined,
			headers: new Headers(),
		});
		vi.mocked(authApi.getCurrentUser).mockResolvedValueOnce({
			status: 200,
			data: mockUser,
			headers: new Headers(),
		});

		renderWithProviders(<LoginForm onSuccess={onSuccess} />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/hasło/i), 'sekret123');
		await user.click(screen.getByRole('button', { name: /zaloguj się/i }));

		await waitFor(() => {
			expect(authApi.login).toHaveBeenCalledWith(
				{ email: 'anna@example.com', password: 'sekret123' },
				{ headers: { 'X-XSRF-TOKEN': 'xsrf-123' } }
			);
			expect(onSuccess).toHaveBeenCalledTimes(1);
		});
	});

	it('displays error message when login fails with 401', async () => {
		const user = userEvent.setup();
		const onSuccess = vi.fn();
		vi.mocked(authApi.login).mockResolvedValueOnce({
			status: 401,
			data: { code: 'INVALID_CREDENTIALS', message: 'Niepoprawny email lub hasło.' },
			headers: new Headers(),
		});

		renderWithProviders(<LoginForm onSuccess={onSuccess} />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/hasło/i), 'wrong');
		await user.click(screen.getByRole('button', { name: /zaloguj się/i }));

		await waitFor(() => {
			expect(screen.getByText('Niepoprawny email lub hasło.')).toBeInTheDocument();
		});
		expect(onSuccess).not.toHaveBeenCalled();
	});

	it('disables submit button and shows loading text while submitting', async () => {
		const user = userEvent.setup();
		let resolveLogin!: (value: Awaited<ReturnType<typeof authApi.login>>) => void;
		vi.mocked(authApi.login).mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					resolveLogin = resolve;
				})
		);
		vi.mocked(authApi.getCurrentUser).mockResolvedValueOnce({
			status: 200,
			data: mockUser,
			headers: new Headers(),
		});

		renderWithProviders(<LoginForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/hasło/i), 'sekret123');
		const submitButton = screen.getByRole('button', { name: /zaloguj się/i });

		await user.click(submitButton);

		await waitFor(() => {
			expect(submitButton).toBeDisabled();
			expect(submitButton).toHaveTextContent('Logowanie...');
		});

		resolveLogin({ status: 204, data: undefined, headers: new Headers() });

		await waitFor(() => {
			expect(submitButton).not.toBeDisabled();
			expect(submitButton).toHaveTextContent('Zaloguj się');
		});
	});
});
