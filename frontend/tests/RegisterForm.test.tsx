import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as authApi from '@/api/generated/auth';
import * as consentsApi from '@/api/generated/consents';
import { RegisterForm } from '@/features/auth/components/register-form';
import { renderWithProviders } from '@/testing/test-utils';

vi.mock('@/api/generated/auth', () => ({
	login: vi.fn(),
	logout: vi.fn(),
	register: vi.fn(),
	getCurrentUser: vi.fn(),
}));

vi.mock('@/api/generated/consents', () => ({
	getConsentPolicy: vi.fn(),
}));

describe('RegisterForm', () => {
	const mockUser = {
		id: 1,
		email: 'anna@example.com',
		firstName: 'Anna',
		lastName: 'Kowalska',
		phone: '+48123456789',
		roles: ['CLIENT' as const],
	};

	const mockConsentPolicy = {
		policyVersion: '1.0',
		effectiveFrom: '2026-01-01',
		dataProcessingClause:
			'Wyrażam zgodę na przetwarzanie moich danych osobowych przez DrobnaPomoc zgodnie z Polityką Prywatności.',
		caregiverRepresentationClause:
			'Wyrażam zgodę na reprezentowanie mnie przez wskazanego opiekuna w systemie DrobnaPomoc.',
	};

	const fillValidForm = async (
		user: ReturnType<typeof userEvent.setup>,
		phone = '+48123456789',
		checkConsent = true
	) => {
		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.type(screen.getByLabelText(/nazwisko/i), 'Kowalska');
		await user.type(screen.getByLabelText(/nr telefonu/i), phone);
		await user.type(screen.getByLabelText(/^hasło:/i), 'sekret123');
		await user.type(screen.getByLabelText(/powtórz hasło/i), 'sekret123');
		if (checkConsent) {
			await user.click(screen.getByRole('checkbox'));
		}
	};

	beforeEach(() => {
		vi.clearAllMocks();
		document.cookie = 'XSRF-TOKEN=xsrf-123; path=/';
		vi.mocked(consentsApi.getConsentPolicy).mockResolvedValue({
			status: 200,
			data: mockConsentPolicy,
			headers: new Headers(),
		});
	});

	it('renders all fields, consent clause from API, and register button', async () => {
		renderWithProviders(<RegisterForm />);

		expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/imię/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/nazwisko/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/nr telefonu/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/^hasło:/i)).toBeInTheDocument();
		expect(screen.getByLabelText(/powtórz hasło/i)).toBeInTheDocument();
		expect(screen.getByRole('checkbox')).not.toBeChecked();
		expect(screen.getByRole('button', { name: /zarejestruj się/i })).toBeInTheDocument();

		await waitFor(() => {
			expect(screen.getByText('Polityka prywatności — wersja 1.0')).toBeInTheDocument();
		});
		expect(screen.getByText(mockConsentPolicy.dataProcessingClause)).toBeInTheDocument();
	});

	it('shows validation error when email is empty', async () => {
		const user = userEvent.setup();
		renderWithProviders(<RegisterForm />);

		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(await screen.findByText('Podaj adres e-mail')).toBeInTheDocument();
		expect(authApi.register).not.toHaveBeenCalled();
	});

	it('shows validation error when firstName is empty', async () => {
		const user = userEvent.setup();
		renderWithProviders(<RegisterForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(await screen.findByText('Podaj imię')).toBeInTheDocument();
		expect(authApi.register).not.toHaveBeenCalled();
	});

	it('shows validation error when lastName is empty', async () => {
		const user = userEvent.setup();
		renderWithProviders(<RegisterForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(await screen.findByText('Podaj nazwisko')).toBeInTheDocument();
		expect(authApi.register).not.toHaveBeenCalled();
	});

	it('shows validation error when phone format is invalid', async () => {
		const user = userEvent.setup();
		renderWithProviders(<RegisterForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.type(screen.getByLabelText(/nazwisko/i), 'Kowalska');
		await user.type(screen.getByLabelText(/nr telefonu/i), '123');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(await screen.findByText('Podaj poprawny numer telefonu')).toBeInTheDocument();
		expect(authApi.register).not.toHaveBeenCalled();
	});

	it('shows validation error when password is shorter than 8 characters', async () => {
		const user = userEvent.setup();
		renderWithProviders(<RegisterForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.type(screen.getByLabelText(/nazwisko/i), 'Kowalska');
		await user.type(screen.getByLabelText(/nr telefonu/i), '+48123456789');
		await user.type(screen.getByLabelText(/^hasło:/i), '1234567');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(
			await screen.findByText('Hasło musi mieć przynajmniej 8 znaków')
		).toBeInTheDocument();
		expect(authApi.register).not.toHaveBeenCalled();
	});

	it('shows validation error when passwords do not match', async () => {
		const user = userEvent.setup();
		renderWithProviders(<RegisterForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.type(screen.getByLabelText(/nazwisko/i), 'Kowalska');
		await user.type(screen.getByLabelText(/nr telefonu/i), '+48123456789');
		await user.type(screen.getByLabelText(/^hasło:/i), 'sekret123');
		await user.type(screen.getByLabelText(/powtórz hasło/i), 'innehaslo123');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(await screen.findByText('Hasła nie są zgodne')).toBeInTheDocument();
		expect(authApi.register).not.toHaveBeenCalled();
	});

	it('shows validation error when GDPR consent checkbox is not checked', async () => {
		const user = userEvent.setup();
		renderWithProviders(<RegisterForm />);

		await fillValidForm(user, '+48123456789', false);
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(
			await screen.findByText('Wymagana jest zgoda na przetwarzanie danych osobowych')
		).toBeInTheDocument();
		expect(authApi.register).not.toHaveBeenCalled();
	});

	it('falls back silently to the default clause when consent policy fails to load', async () => {
		vi.mocked(consentsApi.getConsentPolicy).mockRejectedValueOnce(
			new TypeError('Failed to fetch')
		);

		renderWithProviders(<RegisterForm />);

		await waitFor(() => {
			expect(consentsApi.getConsentPolicy).toHaveBeenCalledTimes(1);
		});
		expect(
			screen.getByText(/Wyrażam zgodę na przetwarzanie moich danych osobowych/i)
		).toBeInTheDocument();
		expect(screen.queryByText(/Polityka prywatności — wersja/i)).not.toBeInTheDocument();
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	it('submits form, normalizes phone spaces, calls register, and invokes onSuccess', async () => {
		const user = userEvent.setup();
		const onSuccess = vi.fn();
		vi.mocked(authApi.register).mockResolvedValueOnce({
			status: 201,
			data: mockUser,
			headers: new Headers(),
		});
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

		renderWithProviders(<RegisterForm onSuccess={onSuccess} />);

		await fillValidForm(user, '+48 123 456 789');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		await waitFor(() => {
			expect(authApi.register).toHaveBeenCalledWith(
				{
					email: 'anna@example.com',
					firstName: 'Anna',
					lastName: 'Kowalska',
					phone: '+48123456789',
					password: 'sekret123',
					dataProcessingConsent: true,
				},
				{ headers: { 'X-XSRF-TOKEN': 'xsrf-123' } }
			);
			expect(onSuccess).toHaveBeenCalledTimes(1);
		});
	});

	it('displays error message when register fails with 409', async () => {
		const user = userEvent.setup();
		const onSuccess = vi.fn();
		vi.mocked(authApi.register).mockResolvedValueOnce({
			status: 409,
			data: { code: 'EMAIL_TAKEN', message: 'Konto z tym adresem email już istnieje.' },
			headers: new Headers(),
		});

		renderWithProviders(<RegisterForm onSuccess={onSuccess} />);

		await fillValidForm(user);
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		await waitFor(() => {
			expect(
				screen.getByText('Konto z tym adresem email już istnieje.')
			).toBeInTheDocument();
		});
		expect(onSuccess).not.toHaveBeenCalled();
	});

	it('disables submit button and shows loading text while submitting', async () => {
		const user = userEvent.setup();
		let resolveRegister!: (value: Awaited<ReturnType<typeof authApi.register>>) => void;
		vi.mocked(authApi.register).mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					resolveRegister = resolve;
				})
		);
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

		renderWithProviders(<RegisterForm />);

		await fillValidForm(user);
		const submitButton = screen.getByRole('button', { name: /zarejestruj się/i });

		await user.click(submitButton);

		await waitFor(() => {
			expect(submitButton).toBeDisabled();
			expect(submitButton).toHaveTextContent('Rejestracja...');
		});

		resolveRegister({ status: 201, data: mockUser, headers: new Headers() });

		await waitFor(() => {
			expect(submitButton).not.toBeDisabled();
			expect(submitButton).toHaveTextContent('Zarejestruj się');
		});
	});
});
