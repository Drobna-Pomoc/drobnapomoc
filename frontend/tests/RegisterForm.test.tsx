import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import RegisterForm from '../src/components/forms/RegisterForm';
import * as useAuth from '../src/hooks/useAuth';
import * as consentsApi from '../src/api/generated/consents';

const mockNavigate = vi.fn();

vi.mock('../src/api/generated/consents', () => ({
	getConsentPolicy: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
	const actual = await vi.importActual('react-router-dom');
	return {
		...actual,
		useNavigate: () => mockNavigate,
	};
});

describe('RegisterForm', () => {
	const mockRegister = vi.fn();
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
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: mockRegister,
		});
		vi.mocked(consentsApi.getConsentPolicy).mockResolvedValue({
			status: 200,
			data: mockConsentPolicy,
			headers: new Headers(),
		});
	});

	it('renders all fields, consent clause from API, and register button', async () => {
		render(<RegisterForm />);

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
		render(<RegisterForm />);

		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(screen.getByText('Podaj adres e-mail')).toBeInTheDocument();
		expect(mockRegister).not.toHaveBeenCalled();
	});

	it('shows validation error when firstName is empty', async () => {
		const user = userEvent.setup();
		render(<RegisterForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(screen.getByText('Podaj imię')).toBeInTheDocument();
		expect(mockRegister).not.toHaveBeenCalled();
	});

	it('shows validation error when lastName is empty', async () => {
		const user = userEvent.setup();
		render(<RegisterForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(screen.getByText('Podaj nazwisko')).toBeInTheDocument();
		expect(mockRegister).not.toHaveBeenCalled();
	});

	it('shows validation error when phone format is invalid', async () => {
		const user = userEvent.setup();
		render(<RegisterForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.type(screen.getByLabelText(/nazwisko/i), 'Kowalska');
		await user.type(screen.getByLabelText(/nr telefonu/i), '123');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(
			screen.getByText('Podaj poprawny numer telefonu')
		).toBeInTheDocument();
		expect(mockRegister).not.toHaveBeenCalled();
	});

	it('shows validation error when password is shorter than 8 characters', async () => {
		const user = userEvent.setup();
		render(<RegisterForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.type(screen.getByLabelText(/nazwisko/i), 'Kowalska');
		await user.type(screen.getByLabelText(/nr telefonu/i), '+48123456789');
		await user.type(screen.getByLabelText(/^hasło:/i), '1234567');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(screen.getByText('Hasło musi mieć przynajmniej 8 znaków')).toBeInTheDocument();
		expect(mockRegister).not.toHaveBeenCalled();
	});

	it('shows validation error when passwords do not match', async () => {
		const user = userEvent.setup();
		render(<RegisterForm />);

		await user.type(screen.getByLabelText(/e-mail/i), 'anna@example.com');
		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.type(screen.getByLabelText(/nazwisko/i), 'Kowalska');
		await user.type(screen.getByLabelText(/nr telefonu/i), '+48123456789');
		await user.type(screen.getByLabelText(/^hasło:/i), 'sekret123');
		await user.type(screen.getByLabelText(/powtórz hasło/i), 'innehaslo123');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(screen.getByText('Hasła nie są zgodne')).toBeInTheDocument();
		expect(mockRegister).not.toHaveBeenCalled();
	});

	it('shows validation error when GDPR consent checkbox is not checked', async () => {
		const user = userEvent.setup();
		render(<RegisterForm />);

		await fillValidForm(user, '+48123456789', false);
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(
			screen.getByText('Wymagana jest zgoda na przetwarzanie danych osobowych')
		).toBeInTheDocument();
		expect(mockRegister).not.toHaveBeenCalled();
	});

	it('falls back silently to the default clause when consent policy fails to load', async () => {
		vi.mocked(consentsApi.getConsentPolicy).mockRejectedValueOnce(new TypeError('Failed to fetch'));

		render(<RegisterForm />);

		await waitFor(() => {
			expect(consentsApi.getConsentPolicy).toHaveBeenCalledTimes(1);
		});
		expect(
			screen.getByText(/Wyrażam zgodę na przetwarzanie moich danych osobowych/i)
		).toBeInTheDocument();
		expect(screen.queryByText(/Polityka prywatności — wersja/i)).not.toBeInTheDocument();
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	it('submits form, normalizes phone spaces, calls register, and navigates to /dashboard on success', async () => {
		const user = userEvent.setup();
		mockRegister.mockResolvedValueOnce(undefined);

		render(<RegisterForm />);

		await fillValidForm(user, '+48 123 456 789');
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		expect(mockRegister).toHaveBeenCalledWith({
			email: 'anna@example.com',
			firstName: 'Anna',
			lastName: 'Kowalska',
			phone: '+48123456789',
			password: 'sekret123',
			dataProcessingConsent: true,
		});
		expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
	});

	it('displays error message when register rejects with Error', async () => {
		const user = userEvent.setup();
		mockRegister.mockRejectedValueOnce(new Error('Konto z tym adresem email już istnieje.'));

		render(<RegisterForm />);

		await fillValidForm(user);
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		await waitFor(() => {
			expect(screen.getByText('Konto z tym adresem email już istnieje.')).toBeInTheDocument();
		});
		expect(mockNavigate).not.toHaveBeenCalled();
	});

	it('displays fallback error message when register rejects with non-Error', async () => {
		const user = userEvent.setup();
		mockRegister.mockRejectedValueOnce('Unexpected failure');

		render(<RegisterForm />);

		await fillValidForm(user);
		await user.click(screen.getByRole('button', { name: /zarejestruj się/i }));

		await waitFor(() => {
			expect(screen.getByText('Wystąpił nieoczekiwany błąd podczas rejestracji')).toBeInTheDocument();
		});
	});

	it('disables submit button and shows loading text while submitting', async () => {
		const user = userEvent.setup();
		let resolveRegister!: () => void;
		mockRegister.mockImplementationOnce(
			() =>
				new Promise<void>((resolve) => {
					resolveRegister = resolve;
				})
		);

		render(<RegisterForm />);

		await fillValidForm(user);
		const submitButton = screen.getByRole('button', { name: /zarejestruj się/i });

		await user.click(submitButton);

		expect(submitButton).toBeDisabled();
		expect(submitButton).toHaveTextContent('Rejestracja...');

		resolveRegister();

		await waitFor(() => {
			expect(submitButton).not.toBeDisabled();
			expect(submitButton).toHaveTextContent('Zarejestruj się');
		});
	});
});
