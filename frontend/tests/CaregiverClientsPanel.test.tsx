import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CaregiverClientsPanel } from '@/features/caregivers/components/caregiver-clients-panel';
import * as caregiversApi from '@/api/generated/caregivers';
import * as dictionariesApi from '@/api/generated/dictionaries';
import * as serviceRequestsApi from '@/api/generated/service-requests';
import type { CaregiverClientLink } from '@/api/generated/caregivers-model';
import type { City } from '@/api/generated/dictionaries-model';
import type { ServiceRequest } from '@/api/generated/service-requests-model';
import { renderWithProviders } from '@/testing/test-utils';

vi.mock('@/api/generated/caregivers', () => ({
	listMyClients: vi.fn(),
	getMyClient: vi.fn(),
	requestCaregiverLink: vi.fn(),
	updateMyClient: vi.fn(),
	revokeMyClientLink: vi.fn(),
}));

vi.mock('@/api/generated/dictionaries', () => ({
	listCities: vi.fn(),
	listServiceCategories: vi.fn(),
}));

vi.mock('@/api/generated/service-requests', () => ({
	listMyServiceRequests: vi.fn(),
}));

describe('CaregiverClientsPanel', () => {
	const mockCities: City[] = [
		{
			id: 1,
			name: 'Warszawa',
			districts: [
				{ id: 10, name: 'Mokotów' },
				{ id: 11, name: 'Wola' },
			],
		},
	];

	const activeLink: CaregiverClientLink = {
		id: 1,
		clientId: 15,
		status: 'ACTIVE',
		client: {
			id: 15,
			firstName: 'Janina',
			lastName: 'Nowak',
			phone: '+48600123456',
			street: 'ul. Lipowa',
			houseNumber: '12A',
			apartmentNumber: '5',
			postalCode: '02-001',
			districtId: 10,
			hasAccount: true,
		},
		createdAt: '2026-11-28T10:00:00Z',
		decidedAt: '2026-11-28T10:15:00Z',
	};

	const pendingLink: CaregiverClientLink = {
		id: 2,
		clientId: 16,
		status: 'PENDING',
		client: {
			id: 16,
			firstName: 'Henryk',
			lastName: 'Zieliński',
			phone: '+48600987654',
			street: 'ul. Słoneczna',
			houseNumber: '4',
			postalCode: '01-200',
			districtId: 11,
			hasAccount: false,
		},
		createdAt: '2026-12-01T09:00:00Z',
	};

	const rejectedLink: CaregiverClientLink = {
		id: 3,
		clientId: 17,
		status: 'REJECTED',
		client: {
			id: 17,
			firstName: 'Zofia',
			lastName: 'Kowalczyk',
			phone: '+48600555666',
			street: 'ul. Krótka',
			houseNumber: '8',
			postalCode: '00-100',
			districtId: 10,
			hasAccount: false,
		},
		createdAt: '2026-11-20T09:00:00Z',
		decidedAt: '2026-11-20T12:00:00Z',
	};

	const revokedLink: CaregiverClientLink = {
		id: 4,
		clientId: 18,
		status: 'REVOKED',
		client: {
			id: 18,
			firstName: 'Marek',
			lastName: 'Wiśniewski',
			phone: '+48600777888',
			street: 'ul. Długa',
			houseNumber: '22',
			postalCode: '00-200',
			districtId: 11,
			hasAccount: true,
		},
		createdAt: '2026-11-10T09:00:00Z',
		revokedAt: '2026-11-15T12:00:00Z',
	};

	beforeEach(() => {
		vi.clearAllMocks();
		document.cookie = 'XSRF-TOKEN=test-xsrf-token; path=/';
		vi.mocked(dictionariesApi.listCities).mockResolvedValue({
			status: 200,
			data: { data: mockCities },
			headers: new Headers(),
		});
		vi.mocked(dictionariesApi.listServiceCategories).mockResolvedValue({
			status: 200,
			data: { data: [{ id: 1, name: 'Hydraulik' }] },
			headers: new Headers(),
		});
		vi.mocked(serviceRequestsApi.listMyServiceRequests).mockResolvedValue({
			status: 200,
			data: { data: [] },
			headers: new Headers(),
		});
		vi.mocked(caregiversApi.listMyClients).mockResolvedValue({
			status: 200,
			data: { data: [revokedLink, pendingLink, rejectedLink, activeLink] },
			headers: new Headers(),
		});
	});

	it('loads and sorts caregiver client links, displays details, and filters by status', async () => {
		const user = userEvent.setup();
		renderWithProviders(<CaregiverClientsPanel />);

		expect(screen.getByText('Ładowanie listy podopiecznych...')).toBeInTheDocument();

		await waitFor(() => {
			expect(screen.getByText('Janina Nowak')).toBeInTheDocument();
		});

		const items = screen.getAllByRole('listitem');
		expect(within(items[0]).getByText('Janina Nowak')).toBeInTheDocument();
		expect(within(items[1]).getByText('Henryk Zieliński')).toBeInTheDocument();
		expect(within(items[2]).getByText('Zofia Kowalczyk')).toBeInTheDocument();
		expect(within(items[3]).getByText('Marek Wiśniewski')).toBeInTheDocument();

		expect(
			screen.getByText('ul. Lipowa 12A/5, 02-001 Warszawa, Mokotów')
		).toBeInTheDocument();
		expect(screen.getByRole('link', { name: '+48600123456' })).toHaveAttribute(
			'href',
			'tel:+48600123456'
		);
		expect(screen.getAllByText('Nie (obsługa przez SMS)').length).toBeGreaterThan(0);

		const filterSelect = screen.getByLabelText(/status powiązania/i);
		await user.selectOptions(filterSelect, 'PENDING');
		await waitFor(() => {
			expect(screen.queryByText('Janina Nowak')).not.toBeInTheDocument();
		});
		expect(caregiversApi.listMyClients).toHaveBeenLastCalledWith({ status: 'PENDING' });
		expect(screen.getByText('Henryk Zieliński')).toBeInTheDocument();

		await user.selectOptions(filterSelect, 'ALL');
		await waitFor(() => {
			expect(screen.getByText('Janina Nowak')).toBeInTheDocument();
		});
		expect(caregiversApi.listMyClients).toHaveBeenLastCalledWith(undefined);
	});

	it('uses initialCities without calling listCities and shows empty state', async () => {
		vi.mocked(caregiversApi.listMyClients).mockResolvedValueOnce({
			status: 200,
			data: { data: [] },
			headers: new Headers(),
		});

		renderWithProviders(<CaregiverClientsPanel initialCities={mockCities} />);

		await waitFor(() => {
			expect(
				screen.getByText('Nie masz jeszcze żadnych dodanych podopiecznych.')
			).toBeInTheDocument();
		});

		expect(screen.queryByRole('button', { name: 'Dodaj podopiecznego' })).not.toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Dodaj pierwszego podopiecznego' })
		).toBeInTheDocument();
		expect(dictionariesApi.listCities).not.toHaveBeenCalled();
	});

	it('shows error state when loading fails and allows retrying', async () => {
		const user = userEvent.setup();
		vi.mocked(caregiversApi.listMyClients)
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [activeLink] },
				headers: new Headers(),
			});

		renderWithProviders(<CaregiverClientsPanel initialCities={mockCities} />);

		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się pobrać listy podopiecznych. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: /spróbuj ponownie/i }));

		await waitFor(() => {
			expect(screen.getByText('Janina Nowak')).toBeInTheDocument();
		});
	});

	it('validates add form, handles API errors, and adds a new pending client', async () => {
		const user = userEvent.setup();
		vi.mocked(caregiversApi.listMyClients).mockResolvedValueOnce({
			status: 200,
			data: { data: [] },
			headers: new Headers(),
		});

		renderWithProviders(<CaregiverClientsPanel initialCities={mockCities} />);

		await waitFor(() => {
			expect(
				screen.getByRole('button', { name: /dodaj pierwszego podopiecznego/i })
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: /dodaj pierwszego podopiecznego/i }));

		const submitBtn = screen.getByRole('button', { name: /wyślij zaproszenie/i });
		await user.click(submitBtn);
		expect(screen.getByText('Podaj imię podopiecznego')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/^imię:/i), 'Stanisław');
		await user.click(submitBtn);
		expect(screen.getByText('Podaj nazwisko podopiecznego')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/^nazwisko:/i), 'Kowalski');
		await user.type(screen.getByLabelText(/nr telefonu podopiecznego/i), '123');
		await user.click(submitBtn);
		expect(
			screen.getByText('Podaj poprawny numer telefonu (9 cyfr, opcjonalnie z +48)')
		).toBeInTheDocument();

		await user.clear(screen.getByLabelText(/nr telefonu podopiecznego/i));
		await user.type(screen.getByLabelText(/nr telefonu podopiecznego/i), '600333444');
		await user.click(submitBtn);
		expect(screen.getByText('Wybierz dzielnicę')).toBeInTheDocument();

		await user.selectOptions(screen.getByLabelText(/dzielnica/i), '10');
		await user.click(submitBtn);
		expect(screen.getByText('Podaj ulicę')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/ulica/i), 'ul. Polna');
		await user.click(submitBtn);
		expect(screen.getByText('Podaj numer domu')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/nr domu/i), '7');
		await user.type(screen.getByLabelText(/kod pocztowy/i), '00123');
		await user.click(submitBtn);
		expect(screen.getByText('Podaj kod pocztowy w formacie XX-XXX')).toBeInTheDocument();

		await user.clear(screen.getByLabelText(/kod pocztowy/i));
		await user.type(screen.getByLabelText(/kod pocztowy/i), '02-500');
		await user.type(screen.getByLabelText(/nr mieszkania/i), '3');

		vi.mocked(caregiversApi.requestCaregiverLink).mockResolvedValueOnce({
			status: 409,
			data: {
				code: 'CAREGIVER_LINK_ALREADY_EXISTS',
				message: 'Powiązanie z podopiecznym o tym numerze telefonu już istnieje.',
			},
			headers: new Headers(),
		});
		await user.click(submitBtn);
		await waitFor(() => {
			expect(
				screen.getByText('Powiązanie z podopiecznym o tym numerze telefonu już istnieje.')
			).toBeInTheDocument();
		});

		vi.mocked(caregiversApi.requestCaregiverLink).mockResolvedValueOnce({
			status: 422,
			data: {
				code: 'VALIDATION_FAILED',
				message: 'Dane nie przeszły walidacji.',
				errors: [
					{
						field: 'phone',
						message: 'Nie można powiązać własnego numeru telefonu jako podopiecznego.',
					},
				],
			},
			headers: new Headers(),
		});
		await user.click(submitBtn);
		await waitFor(() => {
			expect(
				screen.getByText('Nie można powiązać własnego numeru telefonu jako podopiecznego.')
			).toBeInTheDocument();
		});

		const createdLink: CaregiverClientLink = {
			id: 99,
			clientId: 55,
			status: 'PENDING',
			client: {
				id: 55,
				firstName: 'Stanisław',
				lastName: 'Kowalski',
				phone: '+48600333444',
				street: 'ul. Polna',
				houseNumber: '7',
				apartmentNumber: '3',
				postalCode: '02-500',
				districtId: 10,
				hasAccount: false,
			},
			createdAt: '2026-12-01T14:00:00Z',
		};
		vi.mocked(caregiversApi.requestCaregiverLink).mockResolvedValueOnce({
			status: 201,
			data: createdLink,
			headers: new Headers(),
		});

		await user.click(submitBtn);

		await waitFor(() => {
			expect(
				screen.getByText(/Zaproszenie dla Stanisław Kowalski zostało wysłane/i)
			).toBeInTheDocument();
		});
		expect(caregiversApi.requestCaregiverLink).toHaveBeenLastCalledWith(
			{
				firstName: 'Stanisław',
				lastName: 'Kowalski',
				phone: '600333444',
				street: 'ul. Polna',
				houseNumber: '7',
				apartmentNumber: '3',
				postalCode: '02-500',
				districtId: 10,
			},
			{ headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' } }
		);
		expect(screen.getByText('Stanisław Kowalski')).toBeInTheDocument();
	});

	it('edits an active client without sending phone and calls onCreateRequestForClient', async () => {
		const user = userEvent.setup();
		const onCreateRequestForClient = vi.fn();

		vi.mocked(caregiversApi.listMyClients).mockResolvedValueOnce({
			status: 200,
			data: { data: [activeLink] },
			headers: new Headers(),
		});

		renderWithProviders(
			<CaregiverClientsPanel
				initialCities={mockCities}
				onCreateRequestForClient={onCreateRequestForClient}
			/>
		);

		await waitFor(() => {
			expect(screen.getByText('Janina Nowak')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Złóż zlecenie' }));
		expect(onCreateRequestForClient).toHaveBeenCalledWith(15);

		await user.click(screen.getByRole('button', { name: 'Edytuj dane' }));
		expect(
			screen.getByText(/nie może zostać zmieniony w istniejącym powiązaniu/i)
		).toBeInTheDocument();

		const streetInput = screen.getByLabelText(/ulica/i);
		await user.clear(streetInput);
		await user.type(streetInput, 'ul. Brzozowa');

		const updatedLink: CaregiverClientLink = {
			...activeLink,
			client: {
				...activeLink.client,
				street: 'ul. Brzozowa',
			},
		};
		vi.mocked(caregiversApi.updateMyClient).mockResolvedValueOnce({
			status: 200,
			data: updatedLink,
			headers: new Headers(),
		});

		await user.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));

		await waitFor(() => {
			expect(
				screen.getByText('Zapisano zaktualizowane dane podopiecznego Janina Nowak.')
			).toBeInTheDocument();
		});

		expect(caregiversApi.updateMyClient).toHaveBeenCalledWith(
			1,
			{
				firstName: 'Janina',
				lastName: 'Nowak',
				street: 'ul. Brzozowa',
				houseNumber: '12A',
				apartmentNumber: '5',
				postalCode: '02-001',
				districtId: 10,
			},
			{ headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' } }
		);
		expect(
			screen.getByText('ul. Brzozowa 12A/5, 02-001 Warszawa, Mokotów')
		).toBeInTheDocument();
	});

	it('cancels a pending invitation and unlinks an active client via ConfirmModal', async () => {
		const user = userEvent.setup();
		vi.mocked(caregiversApi.listMyClients).mockResolvedValueOnce({
			status: 200,
			data: { data: [activeLink, pendingLink] },
			headers: new Headers(),
		});

		renderWithProviders(<CaregiverClientsPanel initialCities={mockCities} />);

		await waitFor(() => {
			expect(screen.getByText('Henryk Zieliński')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Anuluj zaproszenie' }));
		expect(screen.getByRole('dialog')).toBeInTheDocument();
		expect(screen.getByText('Anulować zaproszenie?')).toBeInTheDocument();

		vi.mocked(caregiversApi.revokeMyClientLink).mockResolvedValueOnce({
			status: 200,
			data: {
				...pendingLink,
				status: 'REVOKED',
				revokedAt: '2026-12-01T15:00:00Z',
			},
			headers: new Headers(),
		});

		await user.click(screen.getByRole('button', { name: 'Tak, anuluj zaproszenie' }));

		await waitFor(() => {
			expect(
				screen.getByText('Zaproszenie dla Henryk Zieliński zostało anulowane.')
			).toBeInTheDocument();
		});
		expect(caregiversApi.revokeMyClientLink).toHaveBeenCalledWith(2, {
			headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' },
		});

		await user.click(screen.getByRole('button', { name: 'Odepnij podopiecznego' }));
		expect(screen.getByText('Odpiąć podopiecznego?')).toBeInTheDocument();

		vi.mocked(caregiversApi.revokeMyClientLink).mockResolvedValueOnce({
			status: 200,
			data: {
				...activeLink,
				status: 'REVOKED',
				revokedAt: '2026-12-01T15:05:00Z',
			},
			headers: new Headers(),
		});

		await user.click(screen.getByRole('button', { name: 'Tak, odepnij podopiecznego' }));

		await waitFor(() => {
			expect(
				screen.getByText('Podopieczny Janina Nowak został odpięty od Twojego konta.')
			).toBeInTheDocument();
		});
	});

	it('handles empty filter match and revoke/edit server errors gracefully', async () => {
		const user = userEvent.setup();
		vi.mocked(caregiversApi.listMyClients)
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

		renderWithProviders(<CaregiverClientsPanel initialCities={mockCities} />);

		await waitFor(() => {
			expect(screen.getByText('Janina Nowak')).toBeInTheDocument();
		});

		await user.selectOptions(screen.getByLabelText(/status powiązania/i), 'REJECTED');
		await waitFor(() => {
			expect(screen.getByText('Brak podopiecznych o wybranym statusie.')).toBeInTheDocument();
		});
		expect(caregiversApi.listMyClients).toHaveBeenLastCalledWith({ status: 'REJECTED' });
		await user.click(screen.getByRole('button', { name: 'Pokaż wszystkich' }));
		await waitFor(() => {
			expect(screen.getByText('Janina Nowak')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Odepnij podopiecznego' }));
		vi.mocked(caregiversApi.revokeMyClientLink).mockResolvedValueOnce({
			status: 409,
			data: {
				code: 'CAREGIVER_LINK_STATE_CONFLICT',
				message: 'Operacja nie jest dozwolona w bieżącym statusie powiązania.',
			},
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Tak, odepnij podopiecznego' }));

		await waitFor(() => {
			expect(
				screen.getByText('Operacja nie jest dozwolona w bieżącym statusie powiązania.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Edytuj dane' }));
		vi.mocked(caregiversApi.updateMyClient).mockRejectedValueOnce(
			new TypeError('Failed to fetch')
		);
		await user.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));

		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Anuluj' }));
		expect(screen.queryByRole('button', { name: 'Zapisz zmiany' })).not.toBeInTheDocument();
	});

	it('supports switching city and editing all fields, and handles 500 and non-200 responses', async () => {
		const user = userEvent.setup();
		const multiCities: City[] = [
			...mockCities,
			{ id: 2, name: 'Lublin', districts: [{ id: 20, name: 'Śródmieście' }] },
		];

		vi.mocked(caregiversApi.listMyClients)
			.mockResolvedValueOnce({
				status: 403,
				data: { code: 'FORBIDDEN', message: 'Brak dostępu.' },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: {
					data: [
						{
							...activeLink,
							client: {
								...activeLink.client,
								districtId: 999,
								apartmentNumber: undefined,
							},
						},
					],
				},
				headers: new Headers(),
			});

		renderWithProviders(<CaregiverClientsPanel initialCities={multiCities} />);

		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się pobrać listy podopiecznych. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: /spróbuj ponownie/i }));
		await waitFor(() => {
			expect(screen.getByText('Janina Nowak')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Dodaj podopiecznego' }));
		await user.selectOptions(screen.getByLabelText(/miasto/i), '2');
		await user.selectOptions(screen.getByLabelText(/dzielnica/i), '20');
		await user.type(screen.getByLabelText(/^imię:/i), 'Adam');
		await user.type(screen.getByLabelText(/^nazwisko:/i), 'Nowy');
		await user.type(screen.getByLabelText(/nr telefonu podopiecznego/i), '+48600222333');
		await user.type(screen.getByLabelText(/ulica/i), 'ul. Nowa');
		await user.type(screen.getByLabelText(/nr domu/i), '1');
		await user.type(screen.getByLabelText(/kod pocztowy/i), '20-001');

		vi.mocked(caregiversApi.requestCaregiverLink).mockResolvedValueOnce({
			status: 500,
			data: {},
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof caregiversApi.requestCaregiverLink>>);
		await user.click(screen.getByRole('button', { name: /wyślij zaproszenie/i }));
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		vi.mocked(caregiversApi.requestCaregiverLink).mockRejectedValueOnce(
			new TypeError('Failed to fetch')
		);
		await user.click(screen.getByRole('button', { name: /wyślij zaproszenie/i }));
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Ukryj formularz' }));
		expect(screen.queryByRole('button', { name: /wyślij zaproszenie/i })).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Edytuj dane' }));
		await user.clear(screen.getByLabelText(/^imię:/i));
		await user.type(screen.getByLabelText(/^imię:/i), 'Janina Maria');
		await user.clear(screen.getByLabelText(/^nazwisko:/i));
		await user.type(screen.getByLabelText(/^nazwisko:/i), 'Nowak-Kowalska');
		await user.selectOptions(screen.getByLabelText(/miasto/i), '2');
		await user.selectOptions(screen.getByLabelText(/dzielnica/i), '20');
		await user.clear(screen.getByLabelText(/nr domu/i));
		await user.type(screen.getByLabelText(/nr domu/i), '14B');
		await user.type(screen.getByLabelText(/nr mieszkania/i), '9');
		await user.clear(screen.getByLabelText(/kod pocztowy/i));
		await user.type(screen.getByLabelText(/kod pocztowy/i), '20-002');

		vi.mocked(caregiversApi.updateMyClient).mockResolvedValueOnce({
			status: 500,
			data: {},
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof caregiversApi.updateMyClient>>);
		await user.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Anuluj' }));

		await user.click(screen.getByRole('button', { name: 'Odepnij podopiecznego' }));
		vi.mocked(caregiversApi.revokeMyClientLink).mockRejectedValueOnce(
			new TypeError('Failed to fetch')
		);
		await user.click(screen.getByRole('button', { name: 'Tak, odepnij podopiecznego' }));
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});
	});

	it('expands a linked client inline with senior service request history, refreshes details, and handles errors', async () => {
		const user = userEvent.setup();
		const refreshedLink: CaregiverClientLink = {
			...activeLink,
			client: {
				...activeLink.client,
				street: 'ul. Świeża',
			},
		};
		const seniorRequest: ServiceRequest = {
			id: 77,
			clientId: 15,
			status: 'COMPLETED',
			channel: 'WEB_FORM',
			categoryId: 1,
			description: 'Naprawa gniazdka w pokoju.',
			notifyTarget: 'CAREGIVER',
			client: {
				firstName: 'Janina',
				lastName: 'Nowak',
				phone: '+48600123456',
				street: 'ul. Lipowa',
				houseNumber: '12A',
				apartmentNumber: '5',
				postalCode: '02-001',
				districtId: 10,
			},
			expiresAt: '2026-12-10T12:00:00Z',
			createdAt: '2026-12-01T10:00:00Z',
			updatedAt: '2026-12-02T10:00:00Z',
		};
		const otherClientRequest: ServiceRequest = {
			...seniorRequest,
			id: 88,
			clientId: 99,
			description: 'Zlecenie innego klienta.',
		};
		vi.mocked(caregiversApi.listMyClients).mockResolvedValueOnce({
			status: 200,
			data: { data: [activeLink] },
			headers: new Headers(),
		});
		vi.mocked(caregiversApi.getMyClient)
			.mockResolvedValueOnce({
				status: 200,
				data: refreshedLink,
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 404,
				data: { code: 'NOT_FOUND', message: 'Nie znaleziono podopiecznego.' },
				headers: new Headers(),
			});
		vi.mocked(serviceRequestsApi.listMyServiceRequests)
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [seniorRequest, otherClientRequest] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [] },
				headers: new Headers(),
			});

		renderWithProviders(<CaregiverClientsPanel initialCities={mockCities} />);

		await waitFor(() => {
			expect(screen.getByText('Janina Nowak')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Szczegóły' }));

		await waitFor(() => {
			expect(
				screen.getByRole('region', { name: 'Szczegóły podopiecznego Janina Nowak' })
			).toBeInTheDocument();
		});
		expect(caregiversApi.getMyClient).toHaveBeenCalledWith(1);
		expect(serviceRequestsApi.listMyServiceRequests).toHaveBeenCalledWith({ size: 100 });
		expect(screen.getByText(/Powiązanie #1 • Profil podopiecznego #15/)).toBeInTheDocument();
		expect(
			screen.getAllByText('ul. Świeża 12A/5, 02-001 Warszawa, Mokotów').length
		).toBeGreaterThan(0);
		expect(screen.getByText('Historia zleceń podopiecznego')).toBeInTheDocument();
		expect(screen.getByText('Naprawa gniazdka w pokoju.')).toBeInTheDocument();
		expect(screen.queryByText('Zlecenie innego klienta.')).not.toBeInTheDocument();
		expect(screen.getByRole('link', { name: /Otwórz zlecenie/ })).toHaveAttribute(
			'href',
			'/dashboard/requests/77'
		);

		await user.click(screen.getByRole('button', { name: 'Odśwież szczegóły' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent('Nie znaleziono podopiecznego.');
		});
		expect(
			screen.getByText('Ten podopieczny nie ma jeszcze żadnych zleceń.')
		).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Zamknij szczegóły' }));
		expect(
			screen.queryByRole('region', { name: 'Szczegóły podopiecznego Janina Nowak' })
		).not.toBeInTheDocument();
	});
});
