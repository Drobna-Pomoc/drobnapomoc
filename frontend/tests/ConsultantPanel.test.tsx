import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as csrf from '../src/api/csrf';
import * as assignmentsApi from '../src/api/generated/assignments';
import type { Assignment } from '../src/api/generated/assignments-model';
import * as complaintsApi from '../src/api/generated/complaints';
import type { Complaint } from '../src/api/generated/complaints-model';
import * as consentsApi from '../src/api/generated/consents';
import type { Consent } from '../src/api/generated/consents-model';
import * as contractorsApi from '../src/api/generated/contractors';
import type { AdminContractorProfile } from '../src/api/generated/contractors-model';
import * as dictionariesApi from '../src/api/generated/dictionaries';
import * as offersApi from '../src/api/generated/offers';
import type { Offer } from '../src/api/generated/offers-model';
import * as serviceRequestsApi from '../src/api/generated/service-requests';
import type { ServiceRequest } from '../src/api/generated/service-requests-model';
import ConsultantPanel from '../src/components/panels/ConsultantPanel';

vi.mock('../src/api/generated/dictionaries', () => ({
	listCities: vi.fn(),
	listServiceCategories: vi.fn(),
}));

vi.mock('../src/api/generated/service-requests', () => ({
	listAllServiceRequests: vi.fn(),
	getServiceRequest: vi.fn(),
	adminCancelServiceRequest: vi.fn(),
}));

vi.mock('../src/api/generated/offers', () => ({
	listOffersForServiceRequest: vi.fn(),
	getOffer: vi.fn(),
	adminAcceptOffer: vi.fn(),
	adminRejectOffer: vi.fn(),
}));

vi.mock('../src/api/generated/assignments', () => ({
	listAllAssignments: vi.fn(),
	getAssignment: vi.fn(),
	adminConfirmWork: vi.fn(),
	adminConfirmQuality: vi.fn(),
	adminCancelAssignment: vi.fn(),
}));

vi.mock('../src/api/generated/contractors', () => ({
	listContractorProfiles: vi.fn(),
	getContractorProfile: vi.fn(),
	approveContractor: vi.fn(),
	rejectContractor: vi.fn(),
	suspendContractor: vi.fn(),
}));

vi.mock('../src/api/generated/complaints', () => ({
	listAllComplaints: vi.fn(),
	getComplaint: vi.fn(),
	startComplaintReview: vi.fn(),
	closeComplaint: vi.fn(),
}));

vi.mock('../src/api/generated/consents', () => ({
	listAllConsents: vi.fn(),
	getConsentPolicy: vi.fn(),
	listMyConsents: vi.fn(),
}));

vi.mock('../src/components/forms/ServiceRequestForm', () => ({
	default: ({ onCreated }: { onCreated?: (req: ServiceRequest) => void }) => (
		<div data-testid="service-request-form-mock">
			<button
				type="button"
				onClick={() =>
					onCreated?.({
						id: 2048,
						clientId: 15,
						status: 'PRICED',
						channel: 'PHONE',
						categoryId: 1,
						description: 'Zgłoszenie telefoniczne z panelu konsultanta.',
						notifyTarget: 'CLIENT',
						client: {
							firstName: 'Janina',
							lastName: 'Nowak',
							phone: '+48600123456',
							street: 'ul. Lipowa',
							houseNumber: '12A',
							postalCode: '20-001',
							districtId: 7,
						},
						expiresAt: '2030-12-07T12:00:00Z',
						createdAt: '2026-11-23T12:00:00Z',
						updatedAt: '2026-11-23T12:05:00Z',
					})
				}
			>
				Symuluj utworzenie zgłoszenia
			</button>
		</div>
	),
}));

describe('ConsultantPanel', () => {
	const mockRequest: ServiceRequest = {
		id: 1024,
		clientId: 15,
		status: 'PRICED',
		channel: 'PHONE',
		categoryId: 1,
		description: 'Naprawa kranu w kuchni.',
		notifyTarget: 'CLIENT',
		preferredFrom: '2030-12-01T09:00:00Z',
		preferredTo: '2030-12-01T15:00:00Z',
		client: {
			firstName: 'Janina',
			lastName: 'Nowak',
			phone: '+48600123456',
			street: 'ul. Lipowa',
			houseNumber: '12A',
			postalCode: '20-001',
			districtId: 7,
		},
		estimateMinMinor: 8000,
		estimateMaxMinor: 15000,
		expiresAt: '2030-12-07T12:00:00Z',
		createdAt: '2026-11-23T12:00:00Z',
		updatedAt: '2026-11-23T12:05:00Z',
	};

	const mockOffer: Offer = {
		id: 512,
		serviceRequestId: 1024,
		contractor: { id: 42, firstName: 'Czesław', lastName: 'Fachowiec' },
		priceMinor: 12000,
		proposedStart: '2030-12-01T10:00:00Z',
		estimatedDurationMinutes: 60,
		message: 'Mogę przyjechać jutro rano.',
		status: 'SUBMITTED',
		submittedAt: '2026-11-28T16:30:00Z',
	};

	const mockAssignment: Assignment = {
		id: 900,
		status: 'UNDER_REVIEW',
		serviceRequestId: 1024,
		offerId: 512,
		categoryId: 1,
		description: 'Naprawa kranu w kuchni.',
		client: mockRequest.client,
		contractor: {
			id: 42,
			firstName: 'Czesław',
			lastName: 'Fachowiec',
			phone: '+48600000003',
		},
		scheduledStart: '2030-12-01T10:00:00Z',
		priceMinor: 12000,
		visitCode: '0427',
		workDone: false,
		createdAt: '2026-11-28T12:00:00Z',
	};

	const pendingContractor: AdminContractorProfile = {
		account: {
			id: 42,
			email: 'czeslaw@example.com',
			firstName: 'Czesław',
			lastName: 'Fachowiec',
			phone: '+48600000003',
		},
		verificationStatus: 'PENDING',
		bio: 'Doświadczony hydraulik.',
		applicationNote: 'Uprawnienia SEP',
		categoryIds: [1],
		districtIds: [7],
		submittedAt: '2026-11-28T16:30:00Z',
	};

	const openComplaint: Complaint = {
		id: 128,
		assignmentId: 900,
		serviceRequestId: 1024,
		contractorId: 42,
		status: 'OPEN',
		description: 'Kran nadal kapie po wizycie.',
		openedAt: '2026-12-02T09:05:00Z',
	};

	const activeConsent: Consent = {
		id: 101,
		type: 'DATA_PROCESSING',
		source: 'PHONE',
		accountId: 12,
		clientId: 15,
		recordedBy: 6,
		policyVersion: '1.0',
		givenAt: '2026-11-30T18:00:00Z',
	};

	const withdrawnConsent: Consent = {
		id: 102,
		type: 'CAREGIVER_REPRESENTATION',
		source: 'WEB_FORM',
		clientId: 15,
		policyVersion: '1.0',
		givenAt: '2026-11-20T10:00:00Z',
		withdrawnAt: '2026-12-01T12:00:00Z',
	};

	beforeEach(() => {
		vi.resetAllMocks();
		vi.spyOn(csrf, 'getCsrfToken').mockReturnValue('xsrf-consultant');

		vi.mocked(dictionariesApi.listServiceCategories).mockResolvedValue({
			status: 200,
			data: { data: [{ id: 1, name: 'Hydraulika' }] },
			headers: new Headers(),
		});
		vi.mocked(dictionariesApi.listCities).mockResolvedValue({
			status: 200,
			data: { data: [{ id: 1, name: 'Lublin', districts: [{ id: 7, name: 'Czechów' }] }] },
			headers: new Headers(),
		});
		vi.mocked(serviceRequestsApi.listAllServiceRequests).mockResolvedValue({
			status: 200,
			data: {
				data: [mockRequest],
				page: { number: 0, size: 10, totalElements: 3, totalPages: 1 },
			},
			headers: new Headers(),
		});
		vi.mocked(serviceRequestsApi.getServiceRequest).mockResolvedValue({
			status: 200,
			data: mockRequest,
			headers: new Headers(),
		});
		vi.mocked(offersApi.listOffersForServiceRequest).mockResolvedValue({
			status: 200,
			data: { data: [mockOffer] },
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.listAllAssignments).mockResolvedValue({
			status: 200,
			data: {
				data: [mockAssignment],
				page: { number: 0, size: 10, totalElements: 2, totalPages: 1 },
			},
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.getAssignment).mockResolvedValue({
			status: 200,
			data: mockAssignment,
			headers: new Headers(),
		});
		vi.mocked(contractorsApi.listContractorProfiles).mockResolvedValue({
			status: 200,
			data: {
				data: [pendingContractor],
				page: { number: 0, size: 10, totalElements: 1, totalPages: 1 },
			},
			headers: new Headers(),
		});
		vi.mocked(contractorsApi.getContractorProfile).mockResolvedValue({
			status: 200,
			data: pendingContractor,
			headers: new Headers(),
		});
		vi.mocked(complaintsApi.listAllComplaints).mockResolvedValue({
			status: 200,
			data: {
				data: [openComplaint],
				page: { number: 0, size: 10, totalElements: 4, totalPages: 1 },
			},
			headers: new Headers(),
		});
		vi.mocked(complaintsApi.getComplaint).mockResolvedValue({
			status: 200,
			data: openComplaint,
			headers: new Headers(),
		});
		vi.mocked(consentsApi.listAllConsents).mockResolvedValue({
			status: 200,
			data: {
				data: [activeConsent, withdrawnConsent],
				page: { number: 0, size: 10, totalElements: 2, totalPages: 1 },
			},
			headers: new Headers(),
		});
	});

	it('renders overview queue counts, urgent items, and navigates to filtered subviews and item details', async () => {
		const user = userEvent.setup();
		render(<ConsultantPanel />);

		expect(screen.getByRole('heading', { name: 'Panel konsultanta' })).toBeInTheDocument();
		expect(
			screen.getByRole('heading', { name: 'Przegląd kolejki konsultanta' })
		).toBeInTheDocument();

		await waitFor(() => {
			expect(
				screen.getByRole('button', { name: /Otwórz realizację #900/i })
			).toBeInTheDocument();
		});
		expect(screen.getByRole('button', { name: /Rozpatrz reklamację #128/i })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /Zweryfikuj profil/i })).toBeInTheDocument();

		// Drill down into assignment #900 detail, then jump to linked service request #1024
		await user.click(screen.getByRole('button', { name: /Otwórz realizację #900/i }));
		await waitFor(() => {
			expect(assignmentsApi.getAssignment).toHaveBeenCalledWith(900);
			expect(
				screen.getByRole('heading', { name: 'Realizacje i potwierdzenia P1/P2' })
			).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Zobacz zlecenie #1024' }));
		await waitFor(() => {
			expect(
				screen.getByRole('heading', { name: 'Zgłoszenia klientów' })
			).toBeInTheDocument();
			expect(screen.getByText('Zgody RODO klienta #15')).toBeInTheDocument();
		});

		// Jump from service request detail to client consents pre-filtered by clientId=15
		await user.click(screen.getByRole('button', { name: 'Zgody RODO klienta #15' }));
		await waitFor(() => {
			expect(screen.getByRole('heading', { name: 'Rejestr zgód RODO' })).toBeInTheDocument();
			expect(consentsApi.listAllConsents).toHaveBeenCalledWith({
				page: 0,
				size: 10,
				clientId: 15,
			});
		});
	});

	it('navigates from overview KPI cards, quick actions, and urgent sections to all consultant subviews', async () => {
		const user = userEvent.setup();
		const onViewChange = vi.fn();
		const { rerender } = render(
			<ConsultantPanel activeView="overview" onViewChange={onViewChange} />
		);

		await waitFor(() => {
			expect(screen.getByRole('region', { name: 'Podsumowanie kolejki' })).toBeInTheDocument();
		});

		// KPI buttons
		await user.click(screen.getByRole('button', { name: /Do weryfikacji \(P1\)/i }));
		expect(onViewChange).toHaveBeenLastCalledWith('assignments');

		await user.click(screen.getByRole('button', { name: /Otwarte reklamacje/i }));
		expect(onViewChange).toHaveBeenLastCalledWith('complaints');

		await user.click(screen.getByRole('button', { name: /Wnioski wykonawców/i }));
		expect(onViewChange).toHaveBeenLastCalledWith('contractors');

		await user.click(screen.getByRole('button', { name: /Czeka na ocenę \(P2\)/i }));
		expect(onViewChange).toHaveBeenLastCalledWith('assignments');

		await user.click(screen.getByRole('button', { name: /Otwarte zgłoszenia/i }));
		expect(onViewChange).toHaveBeenLastCalledWith('servicerequests');

		// Quick action buttons
		await user.click(screen.getByRole('button', { name: 'Nowe zgłoszenie dla klienta' }));
		expect(onViewChange).toHaveBeenLastCalledWith('new-request');

		await user.click(screen.getByRole('button', { name: 'Przegląd ofert' }));
		expect(onViewChange).toHaveBeenLastCalledWith('offers');

		await user.click(screen.getByRole('button', { name: 'Rejestr zgód RODO' }));
		expect(onViewChange).toHaveBeenLastCalledWith('consents');

		// Urgent item detail jump for complaint & contractor + "Zobacz wszystkie" buttons
		const allButtons = screen.getAllByRole('button', { name: 'Zobacz wszystkie' });
		await user.click(allButtons[0]);
		expect(onViewChange).toHaveBeenLastCalledWith('assignments');
		await user.click(allButtons[1]);
		expect(onViewChange).toHaveBeenLastCalledWith('complaints');
		await user.click(allButtons[2]);
		expect(onViewChange).toHaveBeenLastCalledWith('contractors');

		await user.click(screen.getByRole('button', { name: /Rozpatrz reklamację #128/i }));
		rerender(<ConsultantPanel activeView="complaints" onViewChange={onViewChange} />);
		await waitFor(() => {
			expect(complaintsApi.getComplaint).toHaveBeenCalledWith(128);
			expect(screen.getByRole('heading', { name: 'Reklamacje klientów' })).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Zobacz zlecenie #1024' }));
		expect(onViewChange).toHaveBeenLastCalledWith('servicerequests');

		rerender(<ConsultantPanel activeView="overview" onViewChange={onViewChange} />);
		await waitFor(() => {
			expect(screen.getByRole('button', { name: /Zweryfikuj profil/i })).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: /Zweryfikuj profil/i }));
		rerender(<ConsultantPanel activeView="contractors" onViewChange={onViewChange} />);
		await waitFor(() => {
			expect(contractorsApi.getContractorProfile).toHaveBeenCalledWith(42);
			expect(
				screen.getByRole('heading', { name: 'Weryfikacja wykonawców' })
			).toBeInTheDocument();
		});
	});

	it('handles empty urgent queues and overview errors with retry', async () => {
		const user = userEvent.setup();
		vi.mocked(serviceRequestsApi.listAllServiceRequests).mockRejectedValueOnce(
			new Error('Awaria serwera')
		);

		render(<ConsultantPanel activeView="overview" />);

		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/i);
		});

		vi.mocked(serviceRequestsApi.listAllServiceRequests).mockResolvedValue({
			status: 200,
			data: { data: [], page: { number: 0, size: 5, totalElements: 0, totalPages: 0 } },
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.listAllAssignments).mockResolvedValue({
			status: 200,
			data: { data: [], page: { number: 0, size: 5, totalElements: 0, totalPages: 0 } },
			headers: new Headers(),
		});
		vi.mocked(complaintsApi.listAllComplaints).mockResolvedValue({
			status: 200,
			data: { data: [], page: { number: 0, size: 5, totalElements: 0, totalPages: 0 } },
			headers: new Headers(),
		});
		vi.mocked(contractorsApi.listContractorProfiles).mockResolvedValue({
			status: 200,
			data: { data: [], page: { number: 0, size: 5, totalElements: 0, totalPages: 0 } },
			headers: new Headers(),
		});

		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

		await waitFor(() => {
			expect(
				screen.getByText('Wszystkie pilne kolejki są puste.')
			).toBeInTheDocument();
		});
	});

	it('supports creating a new service request and opening it directly in the consultant panel', async () => {
		const user = userEvent.setup();
		vi.mocked(serviceRequestsApi.getServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: { ...mockRequest, id: 2048 },
			headers: new Headers(),
		});

		render(<ConsultantPanel />);

		await waitFor(() => {
			expect(
				screen.getByRole('button', { name: 'Nowe zgłoszenie dla klienta' })
			).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Nowe zgłoszenie dla klienta' }));

		expect(
			screen.getByRole('heading', { name: 'Nowe zgłoszenie dla klienta' })
		).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Symuluj utworzenie zgłoszenia' }));

		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent('Utworzono zgłoszenie #2048.');
		});

		await user.click(
			screen.getByRole('button', { name: 'Otwórz zgłoszenie #2048 w panelu' })
		);

		await waitFor(() => {
			expect(serviceRequestsApi.getServiceRequest).toHaveBeenCalledWith(2048);
			expect(screen.getByRole('heading', { name: 'Zgłoszenia klientów' })).toBeInTheDocument();
		});
	});

	it('renders consents audit view with filters, validation, pagination, empty state, and 404/error handling', async () => {
		const user = userEvent.setup();
		render(<ConsultantPanel activeView="consents" />);

		await waitFor(() => {
			expect(screen.getByText('Zgoda #101')).toBeInTheDocument();
		});
		expect(screen.getByText('Zgoda #102')).toBeInTheDocument();
		expect(screen.getByText('Aktywna')).toBeInTheDocument();
		expect(screen.getByText('Wycofana')).toBeInTheDocument();
		expect(screen.getByText('#6')).toBeInTheDocument();
		expect(screen.getByText('#12')).toBeInTheDocument();
		expect(screen.getAllByText('#15').length).toBeGreaterThan(0);

		// Filter by type, source, accountId, clientId
		await user.selectOptions(screen.getByLabelText(/typ zgody/i), 'DATA_PROCESSING');
		await user.selectOptions(screen.getByLabelText(/kanał udzielenia/i), 'PHONE');
		await user.type(screen.getByLabelText(/id konta/i), '12');
		await user.type(screen.getByLabelText(/id klienta/i), '15');

		await waitFor(() => {
			expect(consentsApi.listAllConsents).toHaveBeenLastCalledWith({
				page: 0,
				size: 10,
				type: 'DATA_PROCESSING',
				source: 'PHONE',
				accountId: 12,
				clientId: 15,
			});
		});

		// Clear filters
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
		await waitFor(() => {
			expect(consentsApi.listAllConsents).toHaveBeenLastCalledWith({
				page: 0,
				size: 10,
			});
		});

		// Validation error on invalid accountId (0)
		await user.type(screen.getByLabelText(/id konta/i), '0');
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/identyfikator konta/i);
		});
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));

		// Empty state with filter active
		vi.mocked(consentsApi.listAllConsents).mockResolvedValueOnce({
			status: 200,
			data: { data: [], page: { number: 0, size: 10, totalElements: 0, totalPages: 0 } },
			headers: new Headers(),
		});
		await user.selectOptions(screen.getByLabelText(/typ zgody/i), 'CAREGIVER_REPRESENTATION');
		await waitFor(() => {
			expect(
				screen.getByText('Brak zgód RODO spełniających wybrane kryteria.')
			).toBeInTheDocument();
		});
		const clearButtons = screen.getAllByRole('button', { name: 'Wyczyść filtry' });
		await user.click(clearButtons[clearButtons.length - 1]);

		// 404 endpoint unavailable state
		vi.mocked(consentsApi.listAllConsents).mockResolvedValueOnce({
			status: 404,
			data: { code: 'NOT_FOUND', message: 'Not found' },
			headers: new Headers(),
		} as never);
		await user.click(screen.getByRole('button', { name: 'Odśwież' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(
				/Rejestr zgód RODO nie jest jeszcze dostępny/i
			);
		});

		// 500 server error with retry button
		vi.mocked(consentsApi.listAllConsents).mockResolvedValueOnce({
			status: 500,
			data: { code: 'INTERNAL_ERROR', message: 'Błąd' },
			headers: new Headers(),
		} as never);
		await user.selectOptions(screen.getByLabelText(/typ zgody/i), 'DATA_PROCESSING');
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/i);
		});
		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
		await waitFor(() => {
			expect(screen.getByText('Zgoda #101')).toBeInTheDocument();
		});
	});

	it('supports direct ID lookups and clientId filtering across consultant operational subviews', async () => {
		const user = userEvent.setup();
		const { rerender } = render(<ConsultantPanel activeView="servicerequests" />);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #1024')).toBeInTheDocument();
		});

		// Invalid clientId validation, then valid clientId filter
		const clientIdInput = screen.getByLabelText(/id profilu odbiorcy/i);
		await user.type(clientIdInput, '0');
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/poprawny numer profilu/i);
		});
		await user.clear(clientIdInput);
		await user.type(clientIdInput, '15');
		await waitFor(() => {
			expect(serviceRequestsApi.listAllServiceRequests).toHaveBeenLastCalledWith({
				page: 0,
				size: 10,
				clientId: 15,
			});
		});

		// Inspect request to verify preferred time window & client ID rendering
		await user.click(screen.getByRole('button', { name: 'Szczegóły i oferty' }));
		await waitFor(() => {
			expect(screen.getByText('Preferowany termin')).toBeInTheDocument();
			expect(screen.getByText('#15')).toBeInTheDocument();
		});

		// Offers subview with consultant heading
		rerender(<ConsultantPanel activeView="offers" />);
		await waitFor(() => {
			expect(screen.getByRole('heading', { name: 'Oferty wykonawców' })).toBeInTheDocument();
		});

		// Assignments direct ID lookup (invalid & valid)
		rerender(<ConsultantPanel activeView="assignments" />);
		await waitFor(() => {
			expect(screen.getByText('Realizacja #900 • Zlecenie #1024')).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Pokaż realizację' }));
		expect(screen.getByRole('alert')).toHaveTextContent(/identyfikator realizacji/i);
		await user.type(screen.getByLabelText(/znajdź realizację po id/i), '900');
		await user.click(screen.getByRole('button', { name: 'Pokaż realizację' }));
		await waitFor(() => {
			expect(assignmentsApi.getAssignment).toHaveBeenCalledWith(900);
			expect(
				screen.getByRole('region', { name: 'Szczegóły realizacji #900' })
			).toBeInTheDocument();
			expect(screen.getByRole('button', { name: 'Zobacz zlecenie #1024' })).toBeInTheDocument();
		});

		// Complaints direct ID lookup (invalid & valid)
		rerender(<ConsultantPanel activeView="complaints" />);
		await waitFor(() => {
			expect(
				screen.getByText('Reklamacja #128 • Realizacja #900 • Zlecenie #1024')
			).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Pokaż reklamację' }));
		expect(screen.getByRole('alert')).toHaveTextContent(/identyfikator reklamacji/i);
		await user.type(screen.getByLabelText(/znajdź reklamację po id/i), '128');
		await user.click(screen.getByRole('button', { name: 'Pokaż reklamację' }));
		await waitFor(() => {
			expect(complaintsApi.getComplaint).toHaveBeenCalledWith(128);
			expect(
				screen.getByRole('region', { name: 'Szczegóły reklamacji #128' })
			).toBeInTheDocument();
		});

		// Contractors direct ID lookup (invalid & valid)
		rerender(<ConsultantPanel activeView="contractors" />);
		await waitFor(() => {
			expect(screen.getByText('Czesław Fachowiec')).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Pokaż profil' }));
		expect(screen.getByRole('alert')).toHaveTextContent(/identyfikator konta wykonawcy/i);
		await user.type(screen.getByLabelText(/znajdź wykonawcę po id konta/i), '42');
		await user.click(screen.getByRole('button', { name: 'Pokaż profil' }));
		await waitFor(() => {
			expect(contractorsApi.getContractorProfile).toHaveBeenCalledWith(42);
			expect(
				screen.getByRole('region', { name: 'Szczegóły wykonawcy Czesław Fachowiec' })
			).toBeInTheDocument();
		});
	});
});
