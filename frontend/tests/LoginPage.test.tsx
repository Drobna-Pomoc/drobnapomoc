import { screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LoginRoute } from '@/app/routes/auth/login';
import { RegisterRoute } from '@/app/routes/auth/register';
import { renderWithProviders } from '@/testing/test-utils';

vi.mock('@/api/generated/auth', () => ({
	login: vi.fn(),
	logout: vi.fn(),
	register: vi.fn(),
	getCurrentUser: vi.fn().mockResolvedValue({
		status: 401,
		data: { code: 'UNAUTHENTICATED', message: 'Brak sesji' },
		headers: new Headers(),
	}),
}));

vi.mock('@/api/generated/consents', () => ({
	getConsentPolicy: vi.fn().mockResolvedValue({
		status: 200,
		data: {
			policyVersion: '1.0',
			effectiveFrom: '2026-01-01',
			dataProcessingClause: 'Wyrażam zgodę na przetwarzanie danych osobowych.',
			caregiverRepresentationClause:
				'Wyrażam zgodę na reprezentowanie mnie przez opiekuna.',
		},
		headers: new Headers(),
	}),
}));

describe('LoginRoute and RegisterRoute', () => {
	it('renders LoginRoute with LoginForm and register link', () => {
		renderWithProviders(<LoginRoute />, { user: null });

		expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /zarejestruj się/i })).toHaveAttribute(
			'href',
			'/register'
		);
	});

	it('renders RegisterRoute with RegisterForm and login link', async () => {
		renderWithProviders(<RegisterRoute />, { user: null });

		expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
		await waitFor(() => {
			expect(screen.getByRole('link', { name: /zaloguj się/i })).toHaveAttribute(
				'href',
				'/login'
			);
		});
	});
});
