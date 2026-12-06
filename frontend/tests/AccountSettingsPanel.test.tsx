import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AccountSettingsPanel from '../src/components/panels/AccountSettingsPanel';
import * as useAuth from '../src/hooks/useAuth';
import * as consentsApi from '../src/api/generated/consents';
import { fetchMyConsents } from '../src/services/consentsService';
import type { Consent } from '../src/api/generated/consents-model';
import type { CurrentUser } from '../src/api/generated/model';

vi.mock('../src/api/generated/consents', () => ({
	listMyConsents: vi.fn(),
}));

describe('AccountSettingsPanel', () => {
	const mockUser: CurrentUser = {
		id: 12,
		email: 'anna.klient@drobnapomoc.dev',
		firstName: 'Anna',
		lastName: 'Klient',
		phone: '+48600123456',
		roles: ['CLIENT', 'CAREGIVER'],
	};

	const dataProcessingConsent: Consent = {
		id: 101,
		type: 'DATA_PROCESSING',
		source: 'ACCOUNT_REGISTRATION',
		accountId: 12,
		policyVersion: '1.0',
		givenAt: '2026-11-28T10:00:00Z',
	};

	const withdrawnRepresentationConsent: Consent = {
		id: 102,
		type: 'CAREGIVER_REPRESENTATION',
		source: 'WEB_FORM',
		accountId: 12,
		clientId: 15,
		policyVersion: '1.0',
		givenAt: '2026-11-30T12:00:00Z',
		withdrawnAt: '2026-12-02T15:30:00Z',
	};

	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: mockUser,
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});
	});

	it('renders nothing when user is not available', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		const { container } = render(<AccountSettingsPanel />);

		expect(container).toBeEmptyDOMElement();
		expect(consentsApi.listMyConsents).not.toHaveBeenCalled();
	});

	it('renders profile overview with Polish role labels and filterable GDPR consent history', async () => {
		const user = userEvent.setup();
		vi.mocked(consentsApi.listMyConsents)
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [dataProcessingConsent, withdrawnRepresentationConsent] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [dataProcessingConsent] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [dataProcessingConsent, withdrawnRepresentationConsent] },
				headers: new Headers(),
			});

		render(<AccountSettingsPanel />);

		expect(screen.getByRole('heading', { name: 'Ustawienia konta' })).toBeInTheDocument();
		expect(screen.getByText('Anna Klient')).toBeInTheDocument();
		expect(screen.getByText('anna.klient@drobnapomoc.dev')).toBeInTheDocument();
		expect(screen.getByText('+48600123456')).toBeInTheDocument();
		expect(screen.getByText('Zleceniodawca')).toBeInTheDocument();
		expect(screen.getByText('Opiekun')).toBeInTheDocument();
		expect(screen.getByText('Ładowanie historii zgód RODO...')).toBeInTheDocument();

		await waitFor(() => {
			expect(
				screen.getByRole('heading', { name: 'Przetwarzanie danych osobowych (RODO)' })
			).toBeInTheDocument();
		});

		expect(
			screen.getByRole('heading', { name: 'Reprezentowanie przez opiekuna' })
		).toBeInTheDocument();
		expect(screen.getByText('Rejestracja konta')).toBeInTheDocument();
		expect(screen.getByText('Formularz internetowy')).toBeInTheDocument();
		expect(screen.getByText('Aktywna')).toBeInTheDocument();
		expect(screen.getByText('Wycofana')).toBeInTheDocument();
		expect(screen.getByText('Data wycofania:')).toBeInTheDocument();

		const filterSelect = screen.getByLabelText(/typ zgody/i);
		await user.selectOptions(filterSelect, 'DATA_PROCESSING');
		await waitFor(() => {
			expect(
				screen.queryByRole('heading', { name: 'Reprezentowanie przez opiekuna' })
			).not.toBeInTheDocument();
		});
		expect(consentsApi.listMyConsents).toHaveBeenLastCalledWith({ type: 'DATA_PROCESSING' });
		expect(
			screen.getByRole('heading', { name: 'Przetwarzanie danych osobowych (RODO)' })
		).toBeInTheDocument();

		await user.selectOptions(filterSelect, 'ALL');
		await waitFor(() => {
			expect(
				screen.getByRole('heading', { name: 'Reprezentowanie przez opiekuna' })
			).toBeInTheDocument();
		});
		expect(consentsApi.listMyConsents).toHaveBeenLastCalledWith(undefined);
	});

	it('shows empty filter state and resets when clicking Pokaż wszystkie', async () => {
		const user = userEvent.setup();
		vi.mocked(consentsApi.listMyConsents)
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [dataProcessingConsent] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [dataProcessingConsent] },
				headers: new Headers(),
			});

		render(<AccountSettingsPanel />);

		await waitFor(() => {
			expect(
				screen.getByRole('heading', { name: 'Przetwarzanie danych osobowych (RODO)' })
			).toBeInTheDocument();
		});

		await user.selectOptions(screen.getByLabelText(/typ zgody/i), 'CAREGIVER_REPRESENTATION');
		await waitFor(() => {
			expect(screen.getByText('Brak zgód wybranego typu.')).toBeInTheDocument();
		});
		expect(consentsApi.listMyConsents).toHaveBeenLastCalledWith({
			type: 'CAREGIVER_REPRESENTATION',
		});

		await user.click(screen.getByRole('button', { name: 'Pokaż wszystkie' }));
		await waitFor(() => {
			expect(
				screen.getByRole('heading', { name: 'Przetwarzanie danych osobowych (RODO)' })
			).toBeInTheDocument();
		});
	});

	it('shows empty state when no consents are recorded', async () => {
		vi.mocked(consentsApi.listMyConsents).mockResolvedValueOnce({
			status: 200,
			data: { data: [] },
			headers: new Headers(),
		});

		render(<AccountSettingsPanel />);

		await waitFor(() => {
			expect(
				screen.getByText('Nie zarejestrowano jeszcze żadnych zgód RODO dla tego konta.')
			).toBeInTheDocument();
		});
	});

	it('shows informational notice when consents endpoint returns 404 or 501', async () => {
		vi.mocked(consentsApi.listMyConsents).mockResolvedValueOnce({
			status: 501,
			data: {},
			headers: new Headers(),
		} as never);

		const { unmount } = render(<AccountSettingsPanel />);

		await waitFor(() => {
			expect(
				screen.getByText(/Historia zgód RODO nie jest jeszcze dostępna/i)
			).toBeInTheDocument();
		});
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
		unmount();

		vi.mocked(consentsApi.listMyConsents).mockResolvedValueOnce({
			status: 404,
			data: { code: 'NOT_FOUND', message: 'Not Found' },
			headers: new Headers(),
		} as never);

		render(<AccountSettingsPanel />);

		await waitFor(() => {
			expect(
				screen.getByText(/Historia zgód RODO nie jest jeszcze dostępna/i)
			).toBeInTheDocument();
		});
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	it('shows error state on server failure and retries successfully', async () => {
		const user = userEvent.setup();
		vi.mocked(consentsApi.listMyConsents)
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [dataProcessingConsent] },
				headers: new Headers(),
			});

		render(<AccountSettingsPanel />);

		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

		await waitFor(() => {
			expect(
				screen.getByRole('heading', { name: 'Przetwarzanie danych osobowych (RODO)' })
			).toBeInTheDocument();
		});
	});

	it('forwards optional consent type filter in fetchMyConsents', async () => {
		vi.mocked(consentsApi.listMyConsents).mockResolvedValueOnce({
			status: 200,
			data: { data: [dataProcessingConsent] },
			headers: new Headers(),
		});

		const result = await fetchMyConsents('DATA_PROCESSING');

		expect(consentsApi.listMyConsents).toHaveBeenCalledWith({ type: 'DATA_PROCESSING' });
		expect(result).toEqual([dataProcessingConsent]);
	});
});
