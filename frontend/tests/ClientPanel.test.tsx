import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ClientPanel from '../src/components/panels/ClientPanel';
import * as serviceRequestsApi from '../src/api/generated/service-requests';
import * as dictionariesApi from '../src/api/generated/dictionaries';
import * as offersApi from '../src/api/generated/offers';
import type { ServiceRequest } from '../src/api/generated/service-requests-model';

vi.mock('../src/api/generated/service-requests', () => ({
	listMyServiceRequests: vi.fn(),
	getMyServiceRequest: vi.fn(),
	cancelMyServiceRequest: vi.fn(),
}));

vi.mock('../src/api/generated/dictionaries', () => ({
	listCities: vi.fn(),
	listServiceCategories: vi.fn(),
}));

vi.mock('../src/api/generated/offers', () => ({
	listOffersForMyServiceRequest: vi.fn(),
}));

vi.mock('../src/components/panels/ServiceRequestOffers', () => ({
	default: () => <div data-testid="service-request-offers-mock" />,
}));

vi.mock('../src/components/panels/ServiceRequestAssignment', () => ({
	default: () => <div data-testid="service-request-assignment-mock" />,
}));

vi.mock('../src/components/panels/CaregiverClientsPanel', () => ({
	default: ({
		onCreateRequestForClient,
	}: {
		onCreateRequestForClient?: (clientId: number) => void;
	}) => (
		<div data-testid="caregiver-clients-panel-mock">
			<button type="button" onClick={() => onCreateRequestForClient?.(15)}>
				Złóż zlecenie dla podopiecznego
			</button>
		</div>
	),
}));

vi.mock('../src/components/panels/ClientCaregiversPanel', () => ({
	default: () => <div data-testid="client-caregivers-panel-mock" />,
}));

vi.mock('../src/components/forms/ServiceRequestForm', () => ({
	default: ({
		onCreated,
		initialSelectedClientId,
		onNavigateToClients,
	}: {
		onCreated?: (req: ServiceRequest) => void;
		initialSelectedClientId?: number;
		onNavigateToClients?: () => void;
	}) => (
		<div
			data-testid="service-request-form-mock"
			data-preselected-client-id={initialSelectedClientId ?? ''}
		>
			<button type="button" onClick={() => onNavigateToClients?.()}>
				Przejdź do podopiecznych
			</button>
			<button
				type="button"
				onClick={() =>
					onCreated?.({
						id: 99,
						clientId: 10,
						status: 'NEW',
						channel: 'WEB_FORM',
						categoryId: 1,
						description: 'Nowo dodane zlecenie z formularza.',
						notifyTarget: 'CLIENT',
						client: {
							firstName: 'Janina',
							lastName: 'Nowak',
							phone: '+48600123456',
							street: 'ul. Lipowa',
							houseNumber: '12A',
							postalCode: '20-001',
							districtId: 10,
						},
						expiresAt: '2026-12-10T10:00:00Z',
						createdAt: '2026-12-01T12:00:00Z',
						updatedAt: '2026-12-01T12:00:00Z',
					})
				}
			>
				Symuluj utworzenie
			</button>
		</div>
	),
}));

describe('ClientPanel', () => {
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

	const activeRequestPriced: ServiceRequest = {
		id: 101,
		clientId: 10,
		status: 'PRICED',
		channel: 'WEB_FORM',
		categoryId: 1,
		description: 'Cieknie kran w kuchni, trzeba wymienić uszczelkę.',
		notifyTarget: 'CLIENT',
		client: {
			firstName: 'Janina',
			lastName: 'Nowak',
			phone: '+48600123456',
			street: 'ul. Lipowa',
			houseNumber: '12A',
			postalCode: '20-001',
			districtId: 10,
		},
		estimateMinMinor: 8000,
		estimateMaxMinor: 15050,
		expiresAt: '2026-12-07T12:00:00Z',
		createdAt: '2026-12-01T10:00:00Z',
		updatedAt: '2026-12-01T10:30:00Z',
	};

	const activeRequestAccepted: ServiceRequest = {
		id: 102,
		clientId: 20,
		status: 'ACCEPTED',
		channel: 'WEB_FORM',
		categoryId: 2,
		description: 'Nie działa gniazdko w łazience.',
		notifyTarget: 'CAREGIVER',
		client: {
			firstName: 'Henryk',
			lastName: 'Zieliński',
			phone: '+48600999888',
			street: 'ul. Polna',
			houseNumber: '7',
			postalCode: '00-002',
			districtId: 11,
		},
		expiresAt: '2026-12-08T12:00:00Z',
		createdAt: '2026-12-01T09:00:00Z',
		updatedAt: '2026-12-01T09:30:00Z',
	};

	const completedRequest: ServiceRequest = {
		id: 55,
		clientId: 10,
		status: 'COMPLETED',
		channel: 'WEB_FORM',
		categoryId: 1,
		description: 'Wymiana baterii w łazience zakończona pomyślnie.',
		notifyTarget: 'CLIENT',
		client: {
			firstName: 'Janina',
			lastName: 'Nowak',
			phone: '+48600123456',
			street: 'ul. Lipowa',
			houseNumber: '12A',
			postalCode: '20-001',
			districtId: 10,
		},
		estimateMinMinor: 12000,
		estimateMaxMinor: 18000,
		expiresAt: '2026-11-25T12:00:00Z',
		createdAt: '2026-11-18T10:00:00Z',
		updatedAt: '2026-11-20T14:00:00Z',
	};

	beforeEach(() => {
		vi.clearAllMocks();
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
		vi.mocked(serviceRequestsApi.listMyServiceRequests).mockResolvedValue({
			status: 200,
			data: { data: [activeRequestPriced, activeRequestAccepted, completedRequest] },
			headers: new Headers(),
		});
		vi.mocked(offersApi.listOffersForMyServiceRequest).mockResolvedValue({
			status: 200,
			data: { data: [] },
			headers: new Headers(),
		});
	});

	it('renders active service requests with Polish statuses, action hints, estimates, and filters', async () => {
		const user = userEvent.setup();
		const onViewChange = vi.fn();
		render(
			<MemoryRouter>
				<ClientPanel activeView="active" onViewChange={onViewChange} />
			</MemoryRouter>
		);

		expect(screen.getByText('Ładowanie zleceń...')).toBeInTheDocument();

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #101')).toBeInTheDocument();
		});

		const detailsLinks = screen.getAllByRole('link', { name: /zobacz szczegóły/i });
		expect(detailsLinks[0]).toHaveAttribute('href', '/dashboard/requests/101');
		expect(detailsLinks[1]).toHaveAttribute('href', '/dashboard/requests/102');

		await user.click(screen.getByRole('button', { name: 'Dodaj zlecenie' }));
		expect(onViewChange).toHaveBeenCalledWith('new');

		expect(screen.getByText('Hydraulik')).toBeInTheDocument();
		expect(
			screen.getByText('Wycenione — czeka na oferty', { selector: 'span' })
		).toBeInTheDocument();
		expect(screen.getByText('80 zł – 150,50 zł')).toBeInTheDocument();
		expect(screen.getByText('Warszawa, Mokotów')).toBeInTheDocument();

		expect(screen.getByText('Zlecenie #102')).toBeInTheDocument();
		expect(screen.getByText('Elektryk')).toBeInTheDocument();
		expect(
			screen.getByText('Zaakceptowane — czeka na wizytę', { selector: 'span' })
		).toBeInTheDocument();
		expect(screen.getByText('Oczekuje na wycenę')).toBeInTheDocument();
		expect(screen.queryByText('Zlecenie #55')).not.toBeInTheDocument();

		await user.selectOptions(screen.getByLabelText(/status zlecenia/i), 'ACCEPTED');
		await waitFor(() => {
			expect(screen.queryByText('Zlecenie #101')).not.toBeInTheDocument();
		});
		expect(screen.getByText('Zlecenie #102')).toBeInTheDocument();
		expect(serviceRequestsApi.listMyServiceRequests).toHaveBeenLastCalledWith({
			page: 0,
			size: 10,
			status: ['ACCEPTED'],
		});

		await user.selectOptions(
			screen.getByLabelText(/dla kogo/i),
			'janina nowak|+48600123456'
		);
		expect(
			screen.getByText('Brak zleceń spełniających wybrane kryteria filtrowania.')
		).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
		await waitFor(() => {
			expect(screen.getByText('Zlecenie #101')).toBeInTheDocument();
		});
		expect(screen.getByText('Zlecenie #102')).toBeInTheDocument();

		await user.selectOptions(
			screen.getByLabelText(/dla kogo/i),
			'henryk zieliński|+48600999888'
		);
		expect(screen.queryByText('Zlecenie #101')).not.toBeInTheDocument();
		expect(screen.getByText('Zlecenie #102')).toBeInTheDocument();
	});

	it('deduplicates same person across different clientIds and disambiguates same name with different phones', async () => {
		const samePersonOtherAddress: ServiceRequest = {
			...activeRequestPriced,
			id: 103,
			clientId: 99,
			client: {
				...activeRequestPriced.client,
				street: 'ul. Inna',
				districtId: 11,
			},
		};
		vi.mocked(serviceRequestsApi.listMyServiceRequests).mockResolvedValueOnce({
			status: 200,
			data: { data: [activeRequestPriced, samePersonOtherAddress] },
			headers: new Headers(),
		});

		const { unmount } = render(
			<MemoryRouter>
				<ClientPanel activeView="active" onViewChange={vi.fn()} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #103')).toBeInTheDocument();
		});
		expect(screen.queryByLabelText(/dla kogo/i)).not.toBeInTheDocument();

		unmount();

		const sameNameOtherPhone: ServiceRequest = {
			...activeRequestPriced,
			id: 104,
			clientId: 100,
			client: {
				...activeRequestPriced.client,
				phone: '+48600777666',
			},
		};
		vi.mocked(serviceRequestsApi.listMyServiceRequests).mockResolvedValueOnce({
			status: 200,
			data: { data: [activeRequestPriced, sameNameOtherPhone] },
			headers: new Headers(),
		});

		render(
			<MemoryRouter>
				<ClientPanel activeView="active" onViewChange={vi.fn()} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByLabelText(/dla kogo/i)).toBeInTheDocument();
		});
		expect(screen.getByRole('option', { name: 'Janina Nowak (+48600123456)' })).toBeInTheDocument();
		expect(screen.getByRole('option', { name: 'Janina Nowak (+48600777666)' })).toBeInTheDocument();
	});

	it('renders historical service requests and hides person filter when only one client exists', async () => {
		render(
			<MemoryRouter>
				<ClientPanel activeView="history" onViewChange={vi.fn()} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #55')).toBeInTheDocument();
		});

		expect(screen.getByRole('heading', { name: 'Historia zleceń' })).toBeInTheDocument();
		expect(screen.getByText('Zakończone', { selector: 'span' })).toBeInTheDocument();
		expect(screen.queryByText('Zlecenie #101')).not.toBeInTheDocument();
		expect(screen.queryByLabelText(/dla kogo/i)).not.toBeInTheDocument();
	});

	it('renders empty states for active and history views and triggers new request navigation', async () => {
		const user = userEvent.setup();
		const onViewChange = vi.fn();
		vi.mocked(serviceRequestsApi.listMyServiceRequests).mockResolvedValue({
			status: 200,
			data: { data: [] },
			headers: new Headers(),
		});

		const { rerender } = render(
			<MemoryRouter>
				<ClientPanel activeView="active" onViewChange={onViewChange} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(
				screen.getByText('Nie masz obecnie żadnych aktywnych zleceń.')
			).toBeInTheDocument();
		});

		expect(screen.queryByRole('button', { name: 'Dodaj zlecenie' })).not.toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Złóż nowe zlecenie' }));
		expect(onViewChange).toHaveBeenCalledWith('new');

		rerender(
			<MemoryRouter>
				<ClientPanel activeView="history" onViewChange={onViewChange} />
			</MemoryRouter>
		);
		await waitFor(() => {
			expect(
				screen.getByText(
					'Nie masz jeszcze żadnych zakończonych, anulowanych ani wygasłych zleceń.'
				)
			).toBeInTheDocument();
		});
	});

	it('shows new request form and prepends newly created request to active list', async () => {
		const user = userEvent.setup();
		const { rerender } = render(
			<MemoryRouter>
				<ClientPanel activeView="new" onViewChange={vi.fn()} />
			</MemoryRouter>
		);

		expect(screen.getByRole('heading', { name: 'Nowe zlecenie pomocy' })).toBeInTheDocument();
		expect(screen.getByTestId('service-request-form-mock')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Symuluj utworzenie' }));

		rerender(
			<MemoryRouter>
				<ClientPanel activeView="active" onViewChange={vi.fn()} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #99')).toBeInTheDocument();
		});
		expect(screen.getByText('Nowo dodane zlecenie z formularza.')).toBeInTheDocument();
	});

	it('falls back gracefully when dictionaries fail to load', async () => {
		vi.mocked(dictionariesApi.listServiceCategories).mockResolvedValueOnce({
			status: 500,
			data: {},
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof dictionariesApi.listServiceCategories>>);
		vi.mocked(dictionariesApi.listCities).mockResolvedValueOnce({
			status: 500,
			data: {},
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof dictionariesApi.listCities>>);

		render(
			<MemoryRouter>
				<ClientPanel activeView="active" onViewChange={vi.fn()} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #101')).toBeInTheDocument();
		});

		expect(screen.getByText('Kategoria #1')).toBeInTheDocument();
		expect(screen.getByText('ul. Lipowa 12A')).toBeInTheDocument();
	});

	it('shows error state on non-200 or network error and retries on button click', async () => {
		const user = userEvent.setup();
		vi.mocked(serviceRequestsApi.listMyServiceRequests)
			.mockResolvedValueOnce({
				status: 401,
				data: { code: 'UNAUTHENTICATED', message: 'Brak sesji' },
				headers: new Headers(),
			})
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [activeRequestPriced] },
				headers: new Headers(),
			});

		render(
			<MemoryRouter>
				<ClientPanel activeView="active" onViewChange={vi.fn()} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(
				'Nie udało się pobrać listy zleceń. Spróbuj ponownie.'
			);
		});

		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
		await waitFor(() => {
			expect(screen.getByText('Zlecenie #101')).toBeInTheDocument();
		});
	});

	it('renders ServiceRequestDetails immediately from cached list and syncs updates without refetching list', async () => {
		const user = userEvent.setup();
		const onViewChange = vi.fn();
		vi.mocked(serviceRequestsApi.getMyServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: {
				...activeRequestPriced,
				status: 'CANCELLED',
				cancelReason: 'Anulowane w szczegółach',
			},
			headers: new Headers(),
		});

		const { rerender } = render(
			<MemoryRouter>
				<ClientPanel activeView="active" onViewChange={onViewChange} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #101')).toBeInTheDocument();
		});
		expect(serviceRequestsApi.listMyServiceRequests).toHaveBeenCalledTimes(1);

		rerender(
			<MemoryRouter>
				<ClientPanel
					activeView="active"
					onViewChange={onViewChange}
					requestIdParam="101"
				/>
			</MemoryRouter>
		);

		expect(screen.queryByText('Ładowanie szczegółów zlecenia...')).not.toBeInTheDocument();
		expect(screen.getByText('Zlecenie #101')).toBeInTheDocument();

		await waitFor(() => {
			expect(screen.getByText('Status: Anulowane')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: /wróć do listy zleceń/i }));
		expect(onViewChange).toHaveBeenCalledWith('history');

		vi.mocked(serviceRequestsApi.listMyServiceRequests).mockResolvedValueOnce({
			status: 200,
			data: {
				data: [
					{
						...activeRequestPriced,
						status: 'CANCELLED',
						cancelReason: 'Anulowane w szczegółach',
					},
				],
			},
			headers: new Headers(),
		});

		rerender(
			<MemoryRouter>
				<ClientPanel activeView="history" onViewChange={onViewChange} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #101')).toBeInTheDocument();
		});
		expect(serviceRequestsApi.listMyServiceRequests).toHaveBeenLastCalledWith({
			page: 0,
			size: 10,
			status: ['COMPLETED', 'RESOLVED', 'CANCELLED', 'EXPIRED'],
		});
	});

	it('highlights open requests that have pending contractor offers and tolerates offer fetch errors', async () => {
		const offerTemplate = {
			serviceRequestId: 101,
			contractor: { id: 3, firstName: 'Czesław', lastName: 'Fachowiec' },
			priceMinor: 12000,
			proposedStart: '2026-12-03T10:00:00Z',
			status: 'SUBMITTED' as const,
			submittedAt: '2026-12-01T11:00:00Z',
		};
		const secondOpenRequest: ServiceRequest = {
			...activeRequestPriced,
			id: 105,
		};
		const thirdOpenRequest: ServiceRequest = {
			...activeRequestPriced,
			id: 106,
		};

		vi.mocked(serviceRequestsApi.listMyServiceRequests).mockResolvedValueOnce({
			status: 200,
			data: {
				data: [activeRequestPriced, secondOpenRequest, thirdOpenRequest],
			},
			headers: new Headers(),
		});
		vi.mocked(offersApi.listOffersForMyServiceRequest)
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [{ ...offerTemplate, id: 1 }] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: {
					data: [
						{ ...offerTemplate, id: 2 },
						{ ...offerTemplate, id: 3 },
					],
				},
				headers: new Headers(),
			})
			.mockRejectedValueOnce(new TypeError('Failed to fetch'));

		render(
			<MemoryRouter>
				<ClientPanel activeView="active" onViewChange={vi.fn()} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(
				screen.getByRole('link', { name: /nowa oferta wykonawcy!/i })
			).toHaveAttribute('href', '/dashboard/requests/101');
		});
		expect(
			screen.getByRole('link', { name: /nowe oferty wykonawców \(2\)!/i })
		).toHaveAttribute('href', '/dashboard/requests/105');
		expect(screen.getByText('Zlecenie #106')).toBeInTheDocument();
	});

	it('renders CaregiverClientsPanel for clients view and forwards preselected clientId to ServiceRequestForm', async () => {
		const user = userEvent.setup();
		const onViewChange = vi.fn();

		const { rerender } = render(
			<MemoryRouter>
				<ClientPanel activeView="clients" onViewChange={onViewChange} />
			</MemoryRouter>
		);

		expect(screen.getByTestId('caregiver-clients-panel-mock')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Złóż zlecenie dla podopiecznego' }));
		expect(onViewChange).toHaveBeenCalledWith('new');

		rerender(
			<MemoryRouter>
				<ClientPanel activeView="new" onViewChange={onViewChange} />
			</MemoryRouter>
		);

		expect(screen.getByTestId('service-request-form-mock')).toHaveAttribute(
			'data-preselected-client-id',
			'15'
		);

		await user.click(screen.getByRole('button', { name: 'Przejdź do podopiecznych' }));
		expect(onViewChange).toHaveBeenCalledWith('clients');
	});

	it('renders ClientCaregiversPanel for caregivers view', () => {
		render(
			<MemoryRouter>
				<ClientPanel activeView="caregivers" onViewChange={vi.fn()} />
			</MemoryRouter>
		);

		expect(screen.getByTestId('client-caregivers-panel-mock')).toBeInTheDocument();
	});

	it('paginates service requests via PaginationBar and passes page/size/status params to API', async () => {
		const user = userEvent.setup();
		vi.mocked(serviceRequestsApi.listMyServiceRequests)
			.mockResolvedValueOnce({
				status: 200,
				data: {
					data: [activeRequestPriced],
					page: { number: 0, size: 10, totalElements: 12, totalPages: 2 },
				},
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: {
					data: [activeRequestAccepted],
					page: { number: 1, size: 10, totalElements: 12, totalPages: 2 },
				},
				headers: new Headers(),
			});

		render(
			<MemoryRouter>
				<ClientPanel activeView="active" onViewChange={vi.fn()} />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #101')).toBeInTheDocument();
		});

		expect(screen.getByRole('navigation', { name: /paginacja wyników/i })).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: /następna/i }));

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #102')).toBeInTheDocument();
		});
		expect(serviceRequestsApi.listMyServiceRequests).toHaveBeenLastCalledWith({
			page: 1,
			size: 10,
			status: [
				'NEW',
				'PRICED',
				'ACCEPTED',
				'IN_PROGRESS',
				'WORK_CONFIRMED',
				'UNDER_REVIEW',
				'DISPUTED',
			],
		});
	});
});
