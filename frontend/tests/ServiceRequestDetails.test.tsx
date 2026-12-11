import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ServiceRequestDetails from '../src/components/panels/ServiceRequestDetails';
import * as serviceRequestsApi from '../src/api/generated/service-requests';
import * as dictionariesApi from '../src/api/generated/dictionaries';
import * as csrf from '../src/api/csrf';
import type { ServiceRequest } from '../src/api/generated/service-requests-model';

vi.mock('../src/api/generated/service-requests', () => ({
	getMyServiceRequest: vi.fn(),
	cancelMyServiceRequest: vi.fn(),
}));

vi.mock('../src/api/generated/dictionaries', () => ({
	listCities: vi.fn(),
	listServiceCategories: vi.fn(),
}));

vi.mock('../src/components/panels/ServiceRequestOffers', () => ({
	default: ({
		serviceRequestId,
		reloadKey,
		onOfferAccepted,
	}: {
		serviceRequestId: number;
		reloadKey: number;
		onOfferAccepted: () => void;
	}) => (
		<div
			data-testid="service-request-offers-mock"
			data-request-id={String(serviceRequestId)}
			data-reload-key={String(reloadKey)}
		>
			<button type="button" onClick={onOfferAccepted}>
				Symuluj akceptację oferty
			</button>
		</div>
	),
}));

vi.mock('../src/components/panels/ServiceRequestAssignment', () => ({
	default: ({
		serviceRequestId,
		reloadKey,
		onAssignmentChanged,
	}: {
		serviceRequestId: number;
		reloadKey: number;
		onAssignmentChanged: () => void;
	}) => (
		<div
			data-testid="service-request-assignment-mock"
			data-request-id={String(serviceRequestId)}
			data-reload-key={String(reloadKey)}
		>
			<button type="button" onClick={onAssignmentChanged}>
				Symuluj zmianę realizacji
			</button>
		</div>
	),
}));

describe('ServiceRequestDetails', () => {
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

	const pricedRequest: ServiceRequest = {
		id: 42,
		clientId: 10,
		status: 'PRICED',
		channel: 'WEB_FORM',
		categoryId: 1,
		description: 'Cieknie kran w kuchni, trzeba wymienić uszczelkę.',
		preferredFrom: '2026-12-02T09:00:00Z',
		preferredTo: '2026-12-02T15:00:00Z',
		notifyTarget: 'CLIENT',
		client: {
			firstName: 'Janina',
			lastName: 'Nowak',
			phone: '+48600123456',
			street: 'ul. Lipowa',
			houseNumber: '12A',
			apartmentNumber: '5',
			postalCode: '00-001',
			districtId: 10,
		},
		estimateMinMinor: 8000,
		estimateMaxMinor: 15050,
		expiresAt: '2026-12-07T12:00:00Z',
		createdAt: '2026-12-01T10:00:00Z',
		updatedAt: '2026-12-01T10:30:00Z',
	};

	beforeEach(() => {
		vi.clearAllMocks();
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
		vi.mocked(serviceRequestsApi.getMyServiceRequest).mockResolvedValue({
			status: 200,
			data: pricedRequest,
			headers: new Headers(),
		});
	});

	it('loads and displays full service request details, progress stepper, and navigates back', async () => {
		const user = userEvent.setup();
		const onBack = vi.fn();

		render(<ServiceRequestDetails requestIdParam="42" onBack={onBack} />);

		expect(screen.getByText('Ładowanie szczegółów zlecenia...')).toBeInTheDocument();

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #42')).toBeInTheDocument();
		});

		expect(screen.getByRole('heading', { name: 'Hydraulik' })).toBeInTheDocument();
		expect(
			screen.getByText('Wycenione — czeka na oferty', { selector: 'span.sr-details-badge' })
		).toBeInTheDocument();
		expect(screen.getByText('Sprawdź oferty wykonawców')).toBeInTheDocument();
		expect(screen.getByText(pricedRequest.description)).toBeInTheDocument();
		expect(screen.getByText('80 zł – 150,50 zł')).toBeInTheDocument();
		expect(screen.getByText('Formularz internetowy')).toBeInTheDocument();
		expect(screen.getByText('Klient (osoba z formularza)')).toBeInTheDocument();
		expect(screen.getByText('Janina Nowak')).toBeInTheDocument();
		expect(screen.getByText('+48600123456')).toBeInTheDocument();
		expect(screen.getByText('ul. Lipowa 12A/5, 00-001 Warszawa (Mokotów)')).toBeInTheDocument();
		expect(screen.getByRole('list', { name: /postęp realizacji zlecenia/i })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Anuluj zlecenie' })).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: /wróć do listy zleceń/i }));
		expect(onBack).toHaveBeenCalledWith('active');
	});

	it('handles partial preferred dates, missing estimate, and dictionary fallback', async () => {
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
		vi.mocked(serviceRequestsApi.getMyServiceRequest)
			.mockResolvedValueOnce({
				status: 200,
				data: {
					...pricedRequest,
					status: 'NEW',
					preferredFrom: '2026-12-02T09:00:00Z',
					preferredTo: undefined,
					estimateMinMinor: undefined,
					estimateMaxMinor: undefined,
					client: { ...pricedRequest.client, apartmentNumber: undefined },
				},
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: {
					...pricedRequest,
					status: 'IN_PROGRESS',
					preferredFrom: undefined,
					preferredTo: '2026-12-02T15:00:00Z',
				},
				headers: new Headers(),
			});

		const user = userEvent.setup();
		render(<ServiceRequestDetails requestIdParam="42" onBack={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByRole('heading', { name: 'Kategoria #1' })).toBeInTheDocument();
		});
		expect(screen.getByText('Oczekuje na wycenę')).toBeInTheDocument();
		expect(screen.getByText(/^Od /)).toBeInTheDocument();
		expect(screen.getByText('ul. Lipowa 12A, 00-001')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Odśwież' }));
		await waitFor(() => {
			expect(screen.getByText(/^Do /)).toBeInTheDocument();
		});
		expect(screen.queryByRole('button', { name: 'Anuluj zlecenie' })).not.toBeInTheDocument();
	});

	it('renders special status callout with cancelReason and returns to history view', async () => {
		const user = userEvent.setup();
		const onBack = vi.fn();
		vi.mocked(serviceRequestsApi.getMyServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: {
				...pricedRequest,
				status: 'CANCELLED',
				preferredFrom: undefined,
				preferredTo: undefined,
				cancelReason: 'Problem rozwiązany samodzielnie.',
			},
			headers: new Headers(),
		});

		render(<ServiceRequestDetails requestIdParam="42" onBack={onBack} />);

		await waitFor(() => {
			expect(screen.getByText('Status: Anulowane')).toBeInTheDocument();
		});
		expect(screen.getByText(/Problem rozwiązany samodzielnie\./)).toBeInTheDocument();
		expect(screen.getByText('Nie określono')).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Anuluj zlecenie' })).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: /wróć do listy zleceń/i }));
		expect(onBack).toHaveBeenCalledWith('history');
	});

	it('validates cancel reason, cancels request via modal, and updates view', async () => {
		const user = userEvent.setup();
		vi.mocked(serviceRequestsApi.cancelMyServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: {
				...pricedRequest,
				status: 'CANCELLED',
				cancelReason: 'Zmiana planów',
			},
			headers: new Headers(),
		});

		render(<ServiceRequestDetails requestIdParam="42" onBack={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Anuluj zlecenie' })).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Anuluj zlecenie' }));
		expect(screen.getByRole('dialog')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		expect(screen.getByText('Podaj powód anulowania zlecenia.')).toBeInTheDocument();
		expect(serviceRequestsApi.cancelMyServiceRequest).not.toHaveBeenCalled();

		const reasonInput = screen.getByLabelText(/powód anulowania/i);
		await user.click(reasonInput);
		await user.paste('a'.repeat(1001));
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		expect(
			screen.getByText('Powód anulowania może mieć maksymalnie 1000 znaków.')
		).toBeInTheDocument();

		await user.clear(reasonInput);
		await user.type(reasonInput, '  Zmiana planów  ');
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));

		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent('Zlecenie zostało anulowane.');
		});
		expect(serviceRequestsApi.cancelMyServiceRequest).toHaveBeenCalledWith(
			42,
			{ reason: 'Zmiana planów' },
			{ headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' } }
		);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(screen.getByText('Status: Anulowane')).toBeInTheDocument();
	});

	it('handles cancellation API errors (409, 422, 400 fallback, 500, network) and modal close', async () => {
		const user = userEvent.setup();
		vi.spyOn(csrf, 'getCsrfToken').mockReturnValue(null);

		render(<ServiceRequestDetails requestIdParam="42" onBack={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Anuluj zlecenie' })).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Anuluj zlecenie' }));
		const reasonInput = screen.getByLabelText(/powód anulowania/i);
		await user.type(reasonInput, 'Rezygnuję');

		vi.mocked(serviceRequestsApi.cancelMyServiceRequest).mockResolvedValueOnce({
			status: 422,
			data: {
				code: 'VALIDATION_FAILED',
				message: 'Błąd walidacji',
				errors: [{ field: 'reason', message: 'Powód nie może być pusty.' }],
			},
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(screen.getByText('Powód nie może być pusty.')).toBeInTheDocument();
		});
		expect(serviceRequestsApi.cancelMyServiceRequest).toHaveBeenCalledWith(
			42,
			{ reason: 'Rezygnuję' },
			{ headers: {} }
		);

		vi.mocked(serviceRequestsApi.cancelMyServiceRequest).mockResolvedValueOnce({
			status: 409,
			data: {
				code: 'SERVICE_REQUEST_NOT_CANCELLABLE',
				message: 'Zlecenie nie może zostać anulowane w obecnym statusie.',
			},
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(
				screen.getByText('Zlecenie nie może zostać anulowane w obecnym statusie.')
			).toBeInTheDocument();
		});

		vi.mocked(serviceRequestsApi.cancelMyServiceRequest).mockResolvedValueOnce({
			status: 400,
			data: {} as never,
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(screen.getByText('Nie udało się anulować zlecenia.')).toBeInTheDocument();
		});

		vi.mocked(serviceRequestsApi.cancelMyServiceRequest).mockResolvedValueOnce({
			status: 500,
			data: {},
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof serviceRequestsApi.cancelMyServiceRequest>>);
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		vi.mocked(serviceRequestsApi.cancelMyServiceRequest).mockRejectedValueOnce(
			new TypeError('Failed to fetch')
		);
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Nie, wróć' }));
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('handles invalid request id, 404, 500, and network error with retry', async () => {
		const user = userEvent.setup();
		const { unmount } = render(<ServiceRequestDetails requestIdParam="abc" onBack={vi.fn()} />);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'Nie znaleziono takiego zlecenia lub nie masz do niego dostępu.'
		);
		expect(serviceRequestsApi.getMyServiceRequest).not.toHaveBeenCalled();

		unmount();

		vi.mocked(serviceRequestsApi.getMyServiceRequest)
			.mockResolvedValueOnce({
				status: 404,
				data: { code: 'NOT_FOUND', message: 'Brak' },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 401,
				data: { code: 'UNAUTHENTICATED', message: 'Brak sesji' },
				headers: new Headers(),
			})
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
			.mockResolvedValueOnce({
				status: 200,
				data: pricedRequest,
				headers: new Headers(),
			});

		render(<ServiceRequestDetails requestIdParam="42" onBack={vi.fn()} />);
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(
				'Nie znaleziono takiego zlecenia lub nie masz do niego dostępu.'
			);
		});

		await user.click(screen.getByRole('button', { name: 'Odśwież' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(
				'Nie udało się pobrać szczegółów zlecenia. Spróbuj ponownie.'
			);
		});

		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(
				'Nie udało się połączyć z serwerem. Spróbuj ponownie.'
			);
		});

		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
		await waitFor(() => {
			expect(screen.getByText('Zlecenie #42')).toBeInTheDocument();
		});
	});

	it('renders immediately without loading state when initialRequest and dictionaries are provided', async () => {
		const onRequestUpdated = vi.fn();
		render(
			<ServiceRequestDetails
				requestIdParam="42"
				initialRequest={pricedRequest}
				initialCategories={mockCategories}
				initialCities={mockCities}
				onRequestUpdated={onRequestUpdated}
				onBack={vi.fn()}
			/>
		);

		expect(screen.queryByText('Ładowanie szczegółów zlecenia...')).not.toBeInTheDocument();
		expect(screen.getByText('Zlecenie #42')).toBeInTheDocument();
		expect(screen.getByRole('heading', { name: 'Hydraulik' })).toBeInTheDocument();
		expect(dictionariesApi.listServiceCategories).not.toHaveBeenCalled();
		expect(dictionariesApi.listCities).not.toHaveBeenCalled();

		await waitFor(() => {
			expect(onRequestUpdated).toHaveBeenCalledWith(pricedRequest);
		});
	});

	it('silently refreshes service request when an offer is accepted', async () => {
		const user = userEvent.setup();
		const onRequestUpdated = vi.fn();
		vi.mocked(serviceRequestsApi.getMyServiceRequest)
			.mockResolvedValueOnce({
				status: 200,
				data: pricedRequest,
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { ...pricedRequest, status: 'ACCEPTED' },
				headers: new Headers(),
			});

		render(
			<ServiceRequestDetails
				requestIdParam="42"
				onRequestUpdated={onRequestUpdated}
				onBack={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByTestId('service-request-offers-mock')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Symuluj akceptację oferty' }));

		await waitFor(() => {
			expect(
				screen.getByText('Zaakceptowane — czeka na wizytę', {
					selector: 'span.sr-details-badge',
				})
			).toBeInTheDocument();
		});
		expect(onRequestUpdated).toHaveBeenLastCalledWith({
			...pricedRequest,
			status: 'ACCEPTED',
		});

		const steps = screen.getAllByRole('listitem');
		expect(steps[0]).toHaveClass('sr-details-step-done');
		expect(steps[1]).toHaveClass('sr-details-step-done');
		expect(steps[2]).toHaveClass('sr-details-step-done');
		expect(steps[3]).toHaveClass('sr-details-step-current');
		expect(steps[3]).toHaveAttribute('aria-current', 'step');
		expect(screen.getByTestId('service-request-assignment-mock')).toBeInTheDocument();

		vi.mocked(serviceRequestsApi.getMyServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: { ...pricedRequest, status: 'WORK_CONFIRMED' },
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Symuluj zmianę realizacji' }));
		await waitFor(() => {
			expect(
				screen.getByText('Wykonane — czeka na ocenę', {
					selector: 'span.sr-details-badge',
				})
			).toBeInTheDocument();
		});
	});

	it('marks all 6 progress steps done for COMPLETED and 5 done for WORK_CONFIRMED', async () => {
		vi.mocked(serviceRequestsApi.getMyServiceRequest)
			.mockResolvedValueOnce({
				status: 200,
				data: { ...pricedRequest, status: 'WORK_CONFIRMED' },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { ...pricedRequest, status: 'COMPLETED' },
				headers: new Headers(),
			});

		const user = userEvent.setup();
		render(<ServiceRequestDetails requestIdParam="42" onBack={vi.fn()} />);

		await waitFor(() => {
			expect(
				screen.getByText('Wykonane — czeka na ocenę', {
					selector: 'span.sr-details-badge',
				})
			).toBeInTheDocument();
		});
		let steps = screen.getAllByRole('listitem');
		expect(steps[4]).toHaveClass('sr-details-step-done');
		expect(steps[5]).toHaveClass('sr-details-step-upcoming');

		await user.click(screen.getByRole('button', { name: 'Odśwież' }));
		await waitFor(() => {
			expect(
				screen.getByText('Zakończone', { selector: 'span.sr-details-badge' })
			).toBeInTheDocument();
		});
		steps = screen.getAllByRole('listitem');
		expect(steps.every((step) => step.classList.contains('sr-details-step-done'))).toBe(true);
	});

	it('does not duplicate open complaint notices when status is DISPUTED', async () => {
		vi.mocked(serviceRequestsApi.getMyServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: { ...pricedRequest, status: 'DISPUTED' },
			headers: new Headers(),
		});

		render(<ServiceRequestDetails requestIdParam="42" onBack={vi.fn()} />);

		await waitFor(() => {
			expect(
				screen.getByText('Reklamacja w toku', { selector: 'span.sr-details-badge' })
			).toBeInTheDocument();
		});
		expect(screen.queryByText('Status: Reklamacja w toku')).not.toBeInTheDocument();
		expect(
			screen.queryByText('Otwarta reklamacja — sprawdź status')
		).not.toBeInTheDocument();
		expect(screen.getByTestId('service-request-assignment-mock')).toBeInTheDocument();
	});
});
