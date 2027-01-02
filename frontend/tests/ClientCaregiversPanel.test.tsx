import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ClientCaregiversPanel } from '@/features/caregivers/components/client-caregivers-panel';
import * as caregiversApi from '@/api/generated/caregivers';
import * as consentsApi from '@/api/generated/consents';
import type { ClientCaregiverLink } from '@/api/generated/caregivers-model';
import { renderWithProviders } from '@/testing/test-utils';

vi.mock('@/api/generated/caregivers', () => ({
	listMyCaregivers: vi.fn(),
	acceptCaregiverLink: vi.fn(),
	rejectCaregiverLink: vi.fn(),
	revokeMyCaregiver: vi.fn(),
}));

vi.mock('@/api/generated/consents', () => ({
	getConsentPolicy: vi.fn(),
}));

describe('ClientCaregiversPanel', () => {
	const activeLink: ClientCaregiverLink = {
		id: 1,
		clientId: 15,
		status: 'ACTIVE',
		caregiver: {
			id: 21,
			firstName: 'Barbara',
			lastName: 'Opiekun',
			phone: '+48600111222',
		},
		createdAt: '2026-11-28T10:00:00Z',
		decidedAt: '2026-11-28T11:30:00Z',
	};

	const pendingLink: ClientCaregiverLink = {
		id: 2,
		clientId: 15,
		status: 'PENDING',
		caregiver: {
			id: 22,
			firstName: 'Marek',
			lastName: 'Nowak',
			phone: '+48600333444',
		},
		createdAt: '2026-12-01T09:00:00Z',
	};

	const rejectedLink: ClientCaregiverLink = {
		id: 3,
		clientId: 15,
		status: 'REJECTED',
		caregiver: {
			id: 23,
			firstName: 'Tomasz',
			lastName: 'Kowal',
			phone: '+48600555666',
		},
		createdAt: '2026-11-20T08:00:00Z',
		decidedAt: '2026-11-20T09:00:00Z',
	};

	const revokedLink: ClientCaregiverLink = {
		id: 4,
		clientId: 15,
		status: 'REVOKED',
		caregiver: {
			id: 24,
			firstName: 'Katarzyna',
			lastName: 'Wiśniewska',
			phone: '+48600777888',
		},
		createdAt: '2026-11-10T08:00:00Z',
		decidedAt: '2026-11-10T09:00:00Z',
		revokedAt: '2026-11-15T12:00:00Z',
	};

	beforeEach(() => {
		vi.clearAllMocks();
		document.cookie = 'XSRF-TOKEN=xsrf-caregiver-token; path=/';
		vi.mocked(consentsApi.getConsentPolicy).mockResolvedValue({
			status: 200,
			data: {
				policyVersion: '1.0',
				effectiveFrom: '2026-01-01',
				dataProcessingClause: 'Klauzula RODO.',
				caregiverRepresentationClause:
					'Wyrażam zgodę na reprezentowanie mnie przez wskazanego opiekuna w systemie DrobnaPomoc.',
			},
			headers: new Headers(),
		});
	});

	it('loads caregivers sorted with PENDING first, formats metadata, and filters by status', async () => {
		const user = userEvent.setup();
		vi.mocked(caregiversApi.listMyCaregivers)
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [revokedLink, activeLink, rejectedLink, pendingLink] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [pendingLink] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [revokedLink, activeLink, rejectedLink, pendingLink] },
				headers: new Headers(),
			});

		renderWithProviders(<ClientCaregiversPanel />);

		expect(screen.getByText('Ładowanie listy opiekunów...')).toBeInTheDocument();

		await waitFor(() => {
			expect(screen.getByText('Marek Nowak')).toBeInTheDocument();
		});

		const items = screen.getAllByRole('listitem');
		expect(within(items[0]).getByText('Marek Nowak')).toBeInTheDocument();
		expect(within(items[1]).getByText('Barbara Opiekun')).toBeInTheDocument();
		expect(within(items[2]).getByText('Tomasz Kowal')).toBeInTheDocument();
		expect(within(items[3]).getByText('Katarzyna Wiśniewska')).toBeInTheDocument();

		expect(screen.getByRole('link', { name: '+48600111222' })).toHaveAttribute(
			'href',
			'tel:+48600111222'
		);
		expect(screen.getByText('Data odrzucenia:')).toBeInTheDocument();
		expect(screen.getByText('Data odwołania:')).toBeInTheDocument();

		const filterSelect = screen.getByLabelText(/status powiązania/i);
		await user.selectOptions(filterSelect, 'PENDING');
		await waitFor(() => {
			expect(screen.queryByText('Barbara Opiekun')).not.toBeInTheDocument();
		});
		expect(caregiversApi.listMyCaregivers).toHaveBeenLastCalledWith({ status: 'PENDING' });
		expect(screen.getByText('Marek Nowak')).toBeInTheDocument();

		await user.selectOptions(filterSelect, 'ALL');
		await waitFor(() => {
			expect(screen.getByText('Barbara Opiekun')).toBeInTheDocument();
		});
		expect(caregiversApi.listMyCaregivers).toHaveBeenLastCalledWith(undefined);
	});

	it('shows empty state when there are no caregivers or invitations', async () => {
		vi.mocked(caregiversApi.listMyCaregivers).mockResolvedValueOnce({
			status: 200,
			data: { data: [] },
			headers: new Headers(),
		});

		renderWithProviders(<ClientCaregiversPanel />);

		await waitFor(() => {
			expect(
				screen.getByText('Nie masz obecnie żadnych zaproszeń ani przypisanych opiekunów.')
			).toBeInTheDocument();
		});
	});

	it('shows empty filter state and resets filter when clicking Pokaż wszystkich', async () => {
		const user = userEvent.setup();
		vi.mocked(caregiversApi.listMyCaregivers)
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [activeLink, pendingLink] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [activeLink, pendingLink] },
				headers: new Headers(),
			});

		renderWithProviders(<ClientCaregiversPanel />);

		await waitFor(() => {
			expect(screen.getByText('Marek Nowak')).toBeInTheDocument();
		});

		await user.selectOptions(screen.getByLabelText(/status powiązania/i), 'REVOKED');
		await waitFor(() => {
			expect(screen.getByText('Brak opiekunów o wybranym statusie.')).toBeInTheDocument();
		});
		expect(caregiversApi.listMyCaregivers).toHaveBeenLastCalledWith({ status: 'REVOKED' });

		await user.click(screen.getByRole('button', { name: 'Pokaż wszystkich' }));
		await waitFor(() => {
			expect(screen.getByText('Marek Nowak')).toBeInTheDocument();
		});
	});

	it('shows error state on load failure and recovers on retry', async () => {
		const user = userEvent.setup();
		vi.mocked(caregiversApi.listMyCaregivers)
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [activeLink] },
				headers: new Headers(),
			});

		renderWithProviders(<ClientCaregiversPanel />);

		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się pobrać listy opiekunów. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

		await waitFor(() => {
			expect(screen.getByText('Barbara Opiekun')).toBeInTheDocument();
		});
	});

	it('accepts a pending invitation with representation clause confirmation and updates status', async () => {
		const user = userEvent.setup();
		vi.mocked(caregiversApi.listMyCaregivers).mockResolvedValueOnce({
			status: 200,
			data: { data: [pendingLink] },
			headers: new Headers(),
		});
		vi.mocked(caregiversApi.acceptCaregiverLink).mockResolvedValueOnce({
			status: 200,
			data: { ...pendingLink, status: 'ACTIVE', decidedAt: '2026-12-02T10:00:00Z' },
			headers: new Headers(),
		});

		renderWithProviders(<ClientCaregiversPanel />);

		await waitFor(() => {
			expect(screen.getByText('Marek Nowak')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Potwierdź opiekuna' }));
		expect(screen.getByRole('dialog')).toBeInTheDocument();
		expect(
			screen.getByText(
				/Wyrażam zgodę na reprezentowanie mnie przez wskazanego opiekuna w systemie DrobnaPomoc\./i
			)
		).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));

		await waitFor(() => {
			expect(screen.getByText('Marek Nowak jest teraz Twoim opiekunem.')).toBeInTheDocument();
		});
		expect(caregiversApi.acceptCaregiverLink).toHaveBeenCalledWith(2, {
			headers: { 'X-XSRF-TOKEN': 'xsrf-caregiver-token' },
		});
		expect(screen.getByRole('button', { name: 'Odbierz dostęp' })).toBeInTheDocument();
	});

	it('rejects a pending invitation and revokes an active caregiver via ConfirmModal', async () => {
		const user = userEvent.setup();
		vi.mocked(caregiversApi.listMyCaregivers).mockResolvedValueOnce({
			status: 200,
			data: { data: [pendingLink, activeLink] },
			headers: new Headers(),
		});
		vi.mocked(caregiversApi.rejectCaregiverLink).mockResolvedValueOnce({
			status: 200,
			data: { ...pendingLink, status: 'REJECTED', decidedAt: '2026-12-02T10:05:00Z' },
			headers: new Headers(),
		});
		vi.mocked(caregiversApi.revokeMyCaregiver).mockResolvedValueOnce({
			status: 200,
			data: { ...activeLink, status: 'REVOKED', revokedAt: '2026-12-02T10:10:00Z' },
			headers: new Headers(),
		});

		renderWithProviders(<ClientCaregiversPanel />);

		await waitFor(() => {
			expect(screen.getByText('Marek Nowak')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Odrzuć zaproszenie' }));
		await user.click(screen.getByRole('button', { name: 'Wróć' }));
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Odrzuć zaproszenie' }));
		await user.click(screen.getByRole('button', { name: 'Tak, odrzuć zaproszenie' }));

		await waitFor(() => {
			expect(
				screen.getByText('Zaproszenie od Marek Nowak zostało odrzucone.')
			).toBeInTheDocument();
		});
		expect(caregiversApi.rejectCaregiverLink).toHaveBeenCalledWith(2, {
			headers: { 'X-XSRF-TOKEN': 'xsrf-caregiver-token' },
		});

		await user.click(screen.getByRole('button', { name: 'Odbierz dostęp' }));
		await user.click(screen.getByRole('button', { name: 'Tak, odbierz dostęp' }));

		await waitFor(() => {
			expect(
				screen.getByText('Dostęp opiekuna Barbara Opiekun został odwołany.')
			).toBeInTheDocument();
		});
		expect(caregiversApi.revokeMyCaregiver).toHaveBeenCalledWith(1, {
			headers: { 'X-XSRF-TOKEN': 'xsrf-caregiver-token' },
		});
	});

	it('displays error banner when caregiver action fails with API error', async () => {
		const user = userEvent.setup();
		vi.mocked(caregiversApi.listMyCaregivers).mockResolvedValueOnce({
			status: 200,
			data: { data: [activeLink] },
			headers: new Headers(),
		});
		vi.mocked(caregiversApi.revokeMyCaregiver).mockResolvedValueOnce({
			status: 409,
			data: {
				code: 'CAREGIVER_LINK_STATE_CONFLICT',
				message: 'To powiązanie zostało już wcześniej odwołane.',
			},
			headers: new Headers(),
		});

		renderWithProviders(<ClientCaregiversPanel />);

		await waitFor(() => {
			expect(screen.getByText('Barbara Opiekun')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Odbierz dostęp' }));
		await user.click(screen.getByRole('button', { name: 'Tak, odbierz dostęp' }));

		await waitFor(() => {
			expect(
				screen.getByText('To powiązanie zostało już wcześniej odwołane.')
			).toBeInTheDocument();
		});
	});
});
