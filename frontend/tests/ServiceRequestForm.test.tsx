import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ServiceRequestForm from '../src/components/forms/ServiceRequestForm';
import * as useAuth from '../src/hooks/useAuth';
import * as caregiversApi from '../src/api/generated/caregivers';
import * as consentsApi from '../src/api/generated/consents';
import * as dictionariesApi from '../src/api/generated/dictionaries';
import * as serviceRequestsApi from '../src/api/generated/service-requests';
import * as csrf from '../src/api/csrf';
import type { CaregiverClientLink } from '../src/api/generated/caregivers-model';
import type { CurrentUser } from '../src/api/generated/model';
import type { ServiceRequest } from '../src/api/generated/service-requests-model';

vi.mock('../src/api/generated/caregivers', () => ({
	listMyClients: vi.fn(),
}));

vi.mock('../src/api/generated/consents', () => ({
	getConsentPolicy: vi.fn(),
}));

vi.mock('../src/api/generated/dictionaries', () => ({
	listCities: vi.fn(),
	listServiceCategories: vi.fn(),
}));

vi.mock('../src/api/generated/service-requests', () => ({
	createServiceRequest: vi.fn(),
}));

describe('ServiceRequestForm', () => {
	const mockUser: CurrentUser = {
		id: 1,
		email: 'client@drobnapomoc.dev',
		firstName: 'Anna',
		lastName: 'Klient',
		phone: '+48600000001',
		roles: ['CLIENT'],
	};

	const mockCategories = [
		{ id: 1, name: 'Hydraulik' },
		{ id: 2, name: 'Elektryk' },
	];

	const mockCities = [
		{
			id: 1,
			name: 'Warszawa',
			districts: [
				{ id: 10, name: 'Mokotów' },
				{ id: 11, name: 'Wola' },
			],
		},
	];

	const mockCreatedRequest: ServiceRequest = {
		id: 1024,
		clientId: 15,
		status: 'PRICED',
		channel: 'WEB_FORM',
		categoryId: 1,
		description: 'Cieknie kran w kuchni, trzeba wymienić uszczelkę.',
		notifyTarget: 'CLIENT',
		client: {
			firstName: 'Anna',
			lastName: 'Klient',
			phone: '+48600000001',
			street: 'ul. Lipowa',
			houseNumber: '12A',
			postalCode: '00-001',
			districtId: 10,
		},
		estimateMinMinor: 8000,
		estimateMaxMinor: 15050,
		expiresAt: '2026-12-07T12:00:00Z',
		createdAt: '2026-11-28T12:00:00Z',
		updatedAt: '2026-11-28T12:00:00Z',
	};

	const mockConsentPolicy = {
		policyVersion: '1.0',
		effectiveFrom: '2026-01-01',
		dataProcessingClause:
			'Wyrażam zgodę na przetwarzanie moich danych osobowych przez DrobnaPomoc w celu realizacji usług platformy zgodnie z Polityką Prywatności.',
		caregiverRepresentationClause:
			'Wyrażam zgodę na reprezentowanie mnie przez wskazanego opiekuna w systemie DrobnaPomoc.',
	};

	const fillRequiredFields = async (
		user: ReturnType<typeof userEvent.setup>,
		checkConsent = true
	) => {
		await user.selectOptions(screen.getByLabelText(/kategoria usługi/i), '1');
		await user.type(
			screen.getByLabelText(/opis problemu/i),
			'Cieknie kran w kuchni, trzeba wymienić uszczelkę.'
		);
		await user.selectOptions(screen.getByLabelText(/dzielnica/i), '10');
		await user.type(screen.getByLabelText(/ulica/i), 'ul. Lipowa');
		await user.type(screen.getByLabelText(/nr domu/i), '12A');
		await user.type(screen.getByLabelText(/kod pocztowy/i), '00-001');
		if (checkConsent) {
			await user.click(screen.getByRole('checkbox'));
		}
	};

	const scrollIntoViewMock = vi.fn();

	beforeEach(() => {
		vi.clearAllMocks();
		HTMLElement.prototype.scrollIntoView = scrollIntoViewMock;
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: mockUser,
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});
		vi.spyOn(csrf, 'getCsrfToken').mockReturnValue('test-xsrf-token');
		vi.mocked(dictionariesApi.listServiceCategories).mockResolvedValue({
			status: 200,
			data: { data: mockCategories },
			headers: new Headers(),
		});
		vi.mocked(dictionariesApi.listCities).mockResolvedValue({
			status: 200,
			data: { data: mockCities },
			headers: new Headers(),
		});
		vi.mocked(caregiversApi.listMyClients).mockResolvedValue({
			status: 200,
			data: { data: [] },
			headers: new Headers(),
		});
		vi.mocked(consentsApi.getConsentPolicy).mockResolvedValue({
			status: 200,
			data: mockConsentPolicy,
			headers: new Headers(),
		});
	});

	it('loads dictionaries, pre-selects single city, and prefills client fields from user', async () => {
		render(<ServiceRequestForm />);

		expect(screen.getByText('Ładowanie formularza...')).toBeInTheDocument();

		await waitFor(() => {
			expect(screen.getByLabelText(/kategoria usługi/i)).toBeInTheDocument();
		});

		expect(screen.getByLabelText(/imię/i)).toHaveValue('Anna');
		expect(screen.getByLabelText(/nazwisko/i)).toHaveValue('Klient');
		expect(screen.getByLabelText(/nr telefonu/i)).toHaveValue('+48600000001');
		expect(screen.getByLabelText(/miasto/i)).toHaveValue('1');
		expect(screen.getByLabelText(/powiadomienia/i)).toHaveValue('CLIENT');
	});

	it('defaults notifyTarget to CAREGIVER when user has only CAREGIVER role', async () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: { ...mockUser, roles: ['CAREGIVER'] },
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		render(<ServiceRequestForm />);

		await waitFor(() => {
			expect(screen.getByLabelText(/powiadomienia/i)).toHaveValue('CAREGIVER');
		});
	});

	it('allows switching city and resets selected district when multiple cities exist', async () => {
		const user = userEvent.setup();
		vi.mocked(dictionariesApi.listCities).mockResolvedValueOnce({
			status: 200,
			data: {
				data: [
					...mockCities,
					{ id: 2, name: 'Lublin', districts: [{ id: 20, name: 'Śródmieście' }] },
				],
			},
			headers: new Headers(),
		});

		render(<ServiceRequestForm />);

		await waitFor(() => {
			expect(screen.getByLabelText(/miasto/i)).toBeInTheDocument();
		});

		expect(screen.getByLabelText(/dzielnica/i)).toBeDisabled();

		await user.selectOptions(screen.getByLabelText(/miasto/i), '2');
		expect(screen.getByLabelText(/dzielnica/i)).not.toBeDisabled();
		await user.selectOptions(screen.getByLabelText(/dzielnica/i), '20');
		expect(screen.getByLabelText(/dzielnica/i)).toHaveValue('20');

		await user.selectOptions(screen.getByLabelText(/miasto/i), '1');
		expect(screen.getByLabelText(/dzielnica/i)).toHaveValue('');
	});

	it('shows error when dictionary request returns non-200 status', async () => {
		vi.mocked(dictionariesApi.listCities).mockResolvedValueOnce({
			status: 500,
			data: [],
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof dictionariesApi.listCities>>);

		render(<ServiceRequestForm />);

		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się pobrać listy kategorii i lokalizacji.')
			).toBeInTheDocument();
		});
	});

	it('shows error when dictionary request rejects due to network failure', async () => {
		vi.mocked(dictionariesApi.listServiceCategories).mockRejectedValueOnce(
			new TypeError('Failed to fetch')
		);

		render(<ServiceRequestForm />);

		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem, aby pobrać słowniki.')
			).toBeInTheDocument();
		});
	});

	it('validates all required fields and date range before submitting', async () => {
		const user = userEvent.setup();
		render(<ServiceRequestForm />);

		await waitFor(() => {
			expect(screen.getByLabelText(/kategoria usługi/i)).toBeInTheDocument();
		});

		const submitBtn = screen.getByRole('button', { name: /wyślij zlecenie/i });

		await user.click(submitBtn);
		expect(screen.getByText('Wybierz kategorię usługi')).toBeInTheDocument();
		expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

		await user.selectOptions(screen.getByLabelText(/kategoria usługi/i), '1');
		await user.type(screen.getByLabelText(/opis problemu/i), 'Krótki');
		await user.click(submitBtn);
		expect(screen.getByText('Opis zlecenia musi mieć przynajmniej 10 znaków')).toBeInTheDocument();

		await user.clear(screen.getByLabelText(/opis problemu/i));
		await user.type(screen.getByLabelText(/opis problemu/i), 'Naprawa cieknącego kranu w kuchni');
		await user.clear(screen.getByLabelText(/imię/i));
		await user.click(submitBtn);
		expect(screen.getByText('Podaj imię osoby, dla której jest zlecenie')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.clear(screen.getByLabelText(/nazwisko/i));
		await user.click(submitBtn);
		expect(screen.getByText('Podaj nazwisko osoby, dla której jest zlecenie')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/nazwisko/i), 'Klient');
		await user.clear(screen.getByLabelText(/nr telefonu/i));
		await user.type(screen.getByLabelText(/nr telefonu/i), '123');
		await user.click(submitBtn);
		expect(
			screen.getByText('Podaj poprawny numer telefonu (9 cyfr, opcjonalnie z +48)')
		).toBeInTheDocument();

		await user.clear(screen.getByLabelText(/nr telefonu/i));
		await user.type(screen.getByLabelText(/nr telefonu/i), '600123456');
		await user.click(submitBtn);
		expect(screen.getByText('Podaj ulicę')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/ulica/i), 'ul. Lipowa');
		await user.click(submitBtn);
		expect(screen.getByText('Podaj numer domu')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/nr domu/i), '12A');
		await user.type(screen.getByLabelText(/kod pocztowy/i), '00001');
		await user.click(submitBtn);
		expect(screen.getByText('Podaj kod pocztowy w formacie XX-XXX')).toBeInTheDocument();

		await user.clear(screen.getByLabelText(/kod pocztowy/i));
		await user.type(screen.getByLabelText(/kod pocztowy/i), '00-001');
		await user.click(submitBtn);
		expect(screen.getByText('Wybierz dzielnicę')).toBeInTheDocument();

		await user.selectOptions(screen.getByLabelText(/dzielnica/i), '10');
		await user.click(screen.getByLabelText(/termin od/i));
		await user.click(screen.getByRole('button', { name: '15' }));
		await user.click(screen.getByRole('button', { name: 'Gotowe' }));

		await user.click(screen.getByLabelText(/termin do/i));
		await user.click(screen.getByRole('button', { name: '10' }));
		await user.click(screen.getByRole('button', { name: 'Gotowe' }));

		await user.click(submitBtn);
		expect(
			screen.getByText('Koniec preferowanego terminu nie może być wcześniej niż jego początek')
		).toBeInTheDocument();

		await user.click(screen.getByLabelText(/termin do/i));
		await user.click(screen.getByRole('button', { name: '20' }));
		await user.click(screen.getByRole('button', { name: 'Gotowe' }));

		await user.click(submitBtn);
		expect(
			screen.getByText('Wymagana jest zgoda na przetwarzanie danych osobowych')
		).toBeInTheDocument();

		expect(serviceRequestsApi.createServiceRequest).not.toHaveBeenCalled();
	});

	it('submits service request with CSRF token, shows estimate, and resets fields', async () => {
		const user = userEvent.setup();
		vi.mocked(serviceRequestsApi.createServiceRequest).mockResolvedValueOnce({
			status: 201,
			data: mockCreatedRequest,
			headers: new Headers(),
		});

		render(<ServiceRequestForm />);

		await waitFor(() => {
			expect(screen.getByLabelText(/kategoria usługi/i)).toBeInTheDocument();
		});

		await fillRequiredFields(user);
		await user.type(screen.getByLabelText(/nr mieszkania/i), '5');

		await user.click(screen.getByLabelText(/termin od/i));
		await user.click(screen.getByRole('button', { name: '10' }));
		await user.selectOptions(screen.getByLabelText(/godzina/i), '09:00');
		await user.click(screen.getByRole('button', { name: 'Gotowe' }));

		await user.click(screen.getByLabelText(/termin do/i));
		await user.click(screen.getByRole('button', { name: '10' }));
		await user.selectOptions(screen.getByLabelText(/godzina/i), '15:00');
		await user.click(screen.getByRole('button', { name: 'Gotowe' }));

		await user.selectOptions(screen.getByLabelText(/powiadomienia/i), 'CAREGIVER');

		await user.click(screen.getByRole('button', { name: /wyślij zlecenie/i }));

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #1024 zostało przyjęte!')).toBeInTheDocument();
		});
		expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
		expect(screen.getByText(/80 zł – 150,50 zł/)).toBeInTheDocument();
		expect(serviceRequestsApi.createServiceRequest).toHaveBeenCalledWith(
			expect.objectContaining({
				categoryId: 1,
				dataProcessingConsent: true,
				notifyTarget: 'CAREGIVER',
				client: expect.objectContaining({
					apartmentNumber: '5',
					districtId: 10,
				}),
			}),
			{ headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' } }
		);
		expect(screen.getByLabelText(/opis problemu/i)).toHaveValue('');
		expect(screen.getByRole('checkbox')).not.toBeChecked();
		expect(screen.getByText('Polityka prywatności — wersja 1.0')).toBeInTheDocument();
	});

	it('submits without CSRF header when token is missing and shows success without estimate', async () => {
		const user = userEvent.setup();
		vi.spyOn(csrf, 'getCsrfToken').mockReturnValue(null);
		vi.mocked(serviceRequestsApi.createServiceRequest).mockResolvedValueOnce({
			status: 201,
			data: { ...mockCreatedRequest, estimateMinMinor: undefined, estimateMaxMinor: undefined },
			headers: new Headers(),
		});

		render(<ServiceRequestForm />);

		await waitFor(() => {
			expect(screen.getByLabelText(/kategoria usługi/i)).toBeInTheDocument();
		});

		await fillRequiredFields(user);
		await user.click(screen.getByRole('button', { name: /wyślij zlecenie/i }));

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #1024 zostało przyjęte!')).toBeInTheDocument();
		});
		expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
		expect(screen.queryByText(/szacunkowy koszt/i)).not.toBeInTheDocument();
		expect(serviceRequestsApi.createServiceRequest).toHaveBeenCalledWith(
			expect.anything(),
			{ headers: {} }
		);
	});

	it('displays backend 422 field error, 403 error, 500 error, and network error', async () => {
		const user = userEvent.setup();
		render(<ServiceRequestForm />);

		await waitFor(() => {
			expect(screen.getByLabelText(/kategoria usługi/i)).toBeInTheDocument();
		});

		await fillRequiredFields(user);
		const submitBtn = screen.getByRole('button', { name: /wyślij zlecenie/i });

		vi.mocked(serviceRequestsApi.createServiceRequest).mockResolvedValueOnce({
			status: 422,
			data: {
				code: 'VALIDATION_FAILED',
				message: 'Dane nie przeszły walidacji.',
				errors: [{ field: 'categoryId', message: 'Wybrana kategoria nie istnieje.' }],
			},
			headers: new Headers(),
		});
		await user.click(submitBtn);
		await waitFor(() => {
			expect(screen.getByText('Wybrana kategoria nie istnieje.')).toBeInTheDocument();
		});

		vi.mocked(serviceRequestsApi.createServiceRequest).mockResolvedValueOnce({
			status: 403,
			data: { code: 'CSRF_INVALID', message: 'Brakujący lub niepoprawny token CSRF.' },
			headers: new Headers(),
		});
		await user.click(submitBtn);
		await waitFor(() => {
			expect(screen.getByText('Brakujący lub niepoprawny token CSRF.')).toBeInTheDocument();
		});

		vi.mocked(serviceRequestsApi.createServiceRequest).mockResolvedValueOnce({
			status: 400,
			data: {} as never,
			headers: new Headers(),
		});
		await user.click(submitBtn);
		await waitFor(() => {
			expect(screen.getByText('Nie udało się wysłać zlecenia')).toBeInTheDocument();
		});

		vi.mocked(serviceRequestsApi.createServiceRequest).mockResolvedValueOnce({
			status: 500,
			data: {},
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof serviceRequestsApi.createServiceRequest>>);
		await user.click(submitBtn);
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		vi.mocked(serviceRequestsApi.createServiceRequest).mockRejectedValueOnce(
			new TypeError('Failed to fetch')
		);
		await user.click(submitBtn);
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});
	});

	it('disables submit button while request is in flight', async () => {
		const user = userEvent.setup();
		let resolveRequest!: (value: Awaited<ReturnType<typeof serviceRequestsApi.createServiceRequest>>) => void;
		vi.mocked(serviceRequestsApi.createServiceRequest).mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					resolveRequest = resolve;
				})
		);

		render(<ServiceRequestForm />);

		await waitFor(() => {
			expect(screen.getByLabelText(/kategoria usługi/i)).toBeInTheDocument();
		});

		await fillRequiredFields(user);
		const submitBtn = screen.getByRole('button', { name: /wyślij zlecenie/i });

		await user.click(submitBtn);
		expect(submitBtn).toBeDisabled();
		expect(submitBtn).toHaveTextContent('Wysyłanie zlecenia...');

		resolveRequest({
			status: 201,
			data: mockCreatedRequest,
			headers: new Headers(),
		});

		await waitFor(() => {
			expect(submitBtn).not.toBeDisabled();
			expect(submitBtn).toHaveTextContent('Wyślij zlecenie');
		});
	});

	it('hides notifyTarget and shows SMS and account links on success for unauthenticated user', async () => {
		const user = userEvent.setup();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});
		vi.mocked(serviceRequestsApi.createServiceRequest).mockResolvedValueOnce({
			status: 201,
			data: mockCreatedRequest,
			headers: new Headers(),
		});

		render(
			<MemoryRouter>
				<ServiceRequestForm showDashboardLinkOnSuccess />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByLabelText(/kategoria usługi/i)).toBeInTheDocument();
		});

		expect(screen.queryByLabelText(/powiadomienia/i)).not.toBeInTheDocument();
		expect(screen.getByText('Preferowany termin (opcjonalnie)')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/imię/i), 'Anna');
		await user.type(screen.getByLabelText(/nazwisko/i), 'Klient');
		await user.type(screen.getByLabelText(/nr telefonu/i), '600000001');
		await fillRequiredFields(user);

		await user.click(screen.getByRole('button', { name: /wyślij zlecenie/i }));

		await waitFor(() => {
			expect(screen.getByText(/Zlecenie #1024 zostało przyjęte!/i)).toBeInTheDocument();
		});

		expect(serviceRequestsApi.createServiceRequest).toHaveBeenCalledWith(
			expect.objectContaining({ notifyTarget: 'CLIENT' }),
			{ headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' } }
		);
		expect(screen.getByText(/wyślemy SMS-em na podany numer telefonu/i)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /załóż konto/i })).toHaveAttribute('href', '/register');
		expect(screen.getByRole('link', { name: /zaloguj się/i })).toHaveAttribute('href', '/login');
		expect(screen.queryByRole('link', { name: /przejdź do panelu/i })).not.toBeInTheDocument();
	});

	it('shows dashboard link on success for authenticated user when showDashboardLinkOnSuccess is true', async () => {
		const user = userEvent.setup();
		vi.mocked(serviceRequestsApi.createServiceRequest).mockResolvedValueOnce({
			status: 201,
			data: mockCreatedRequest,
			headers: new Headers(),
		});

		render(
			<MemoryRouter>
				<ServiceRequestForm showDashboardLinkOnSuccess />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByLabelText(/kategoria usługi/i)).toBeInTheDocument();
		});

		await fillRequiredFields(user);
		await user.click(screen.getByRole('button', { name: /wyślij zlecenie/i }));

		await waitFor(() => {
			expect(screen.getByRole('link', { name: /przejdź do panelu użytkownika/i })).toHaveAttribute(
				'href',
				'/dashboard'
			);
		});
		expect(screen.queryByRole('link', { name: /załóż konto/i })).not.toBeInTheDocument();
	});

	it('allows caregiver to select an active linked client and submits clientId without client object', async () => {
		const user = userEvent.setup();
		const activeLinkedClients: CaregiverClientLink[] = [
			{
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
			},
			{
				id: 2,
				clientId: 25,
				status: 'ACTIVE',
				client: {
					id: 25,
					firstName: 'Henryk',
					lastName: 'Zieliński',
					phone: '+48600987654',
					street: 'ul. Słoneczna',
					houseNumber: '4',
					postalCode: '01-200',
					districtId: 11,
					hasAccount: false,
				},
				createdAt: '2026-11-29T10:00:00Z',
			},
		];

		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: { ...mockUser, roles: ['CLIENT', 'CAREGIVER'] },
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});
		vi.mocked(caregiversApi.listMyClients).mockResolvedValueOnce({
			status: 200,
			data: { data: activeLinkedClients },
			headers: new Headers(),
		});
		vi.mocked(serviceRequestsApi.createServiceRequest).mockResolvedValueOnce({
			status: 201,
			data: mockCreatedRequest,
			headers: new Headers(),
		});

		render(<ServiceRequestForm />);

		await waitFor(() => {
			expect(
				screen.getByRole('radio', { name: 'Dla mojego podopiecznego' })
			).toBeInTheDocument();
		});

		expect(caregiversApi.listMyClients).toHaveBeenCalledWith({ status: 'ACTIVE' });

		await user.click(screen.getByRole('radio', { name: 'Dla mojego podopiecznego' }));

		expect(screen.queryByLabelText(/^ulica:/i)).not.toBeInTheDocument();
		expect(screen.getByLabelText(/powiadomienia/i)).toHaveValue('CAREGIVER');

		await user.selectOptions(screen.getByLabelText(/kategoria usługi/i), '1');
		await user.type(
			screen.getByLabelText(/opis problemu/i),
			'Cieknie kran w kuchni, trzeba wymienić uszczelkę.'
		);

		await user.click(screen.getByRole('button', { name: /wyślij zlecenie/i }));
		expect(screen.getByText('Wybierz podopiecznego z listy')).toBeInTheDocument();

		await user.selectOptions(screen.getByLabelText(/wybierz podopiecznego/i), '25');
		expect(screen.getByText('Henryk Zieliński')).toBeInTheDocument();
		expect(
			screen.getByText('ul. Słoneczna 4, 01-200 Warszawa, Wola')
		).toBeInTheDocument();

		await user.click(screen.getByRole('checkbox'));
		await user.click(screen.getByRole('button', { name: /wyślij zlecenie/i }));

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #1024 zostało przyjęte!')).toBeInTheDocument();
		});

		const submittedPayload = vi.mocked(serviceRequestsApi.createServiceRequest).mock.calls[0][0];
		expect(submittedPayload).toMatchObject({
			categoryId: 1,
			description: 'Cieknie kran w kuchni, trzeba wymienić uszczelkę.',
			dataProcessingConsent: true,
			notifyTarget: 'CAREGIVER',
			clientId: 25,
		});
		expect(submittedPayload).not.toHaveProperty('client');
	});

	it('shows empty state with navigation callback when caregiver has no active clients', async () => {
		const user = userEvent.setup();
		const onNavigateToClients = vi.fn();

		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: { ...mockUser, roles: ['CLIENT', 'CAREGIVER'] },
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		render(<ServiceRequestForm onNavigateToClients={onNavigateToClients} />);

		await waitFor(() => {
			expect(
				screen.getByRole('radio', { name: 'Dla mojego podopiecznego' })
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('radio', { name: 'Dla mojego podopiecznego' }));

		expect(
			screen.getByText(/Nie masz jeszcze aktywnych podopiecznych/i)
		).toBeInTheDocument();

		await user.click(
			screen.getByRole('button', { name: 'Przejdź do sekcji Moi podopieczni' })
		);
		expect(onNavigateToClients).toHaveBeenCalledTimes(1);
	});

	it('preselects linked client when initialSelectedClientId is provided and auto-selects single active client', async () => {
		const singleClient: CaregiverClientLink = {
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
				postalCode: '02-001',
				districtId: 10,
				hasAccount: true,
			},
			createdAt: '2026-11-28T10:00:00Z',
		};

		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: { ...mockUser, roles: ['CLIENT', 'CAREGIVER'] },
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});
		vi.mocked(caregiversApi.listMyClients).mockResolvedValueOnce({
			status: 200,
			data: { data: [singleClient] },
			headers: new Headers(),
		});

		render(<ServiceRequestForm initialSelectedClientId={15} />);

		await waitFor(() => {
			expect(screen.getByLabelText(/wybierz podopiecznego/i)).toHaveValue('15');
		});
		expect(screen.getByText('Janina Nowak')).toBeInTheDocument();
		expect(screen.queryByLabelText(/^ulica:/i)).not.toBeInTheDocument();
	});
});
