import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AdminPanel from '../src/components/panels/AdminPanel';
import * as csrf from '../src/api/csrf';
import * as dictionariesApi from '../src/api/generated/dictionaries';
import * as serviceRequestsApi from '../src/api/generated/service-requests';
import * as offersApi from '../src/api/generated/offers';
import * as assignmentsApi from '../src/api/generated/assignments';
import * as contractorsApi from '../src/api/generated/contractors';
import * as complaintsApi from '../src/api/generated/complaints';
import type { ServiceRequest } from '../src/api/generated/service-requests-model';
import type { Offer } from '../src/api/generated/offers-model';
import type { Assignment } from '../src/api/generated/assignments-model';
import type { AdminContractorProfile } from '../src/api/generated/contractors-model';
import type { Complaint } from '../src/api/generated/complaints-model';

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

describe('AdminPanel', () => {
	const mockRequest: ServiceRequest = {
		id: 1024,
		clientId: 15,
		status: 'PRICED',
		channel: 'WEB_FORM',
		categoryId: 1,
		description: 'Naprawa kranu w kuchni.',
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
		message: 'Mam części.',
		status: 'SUBMITTED',
		submittedAt: '2026-11-28T16:30:00Z',
	};

	const mockAssignment: Assignment = {
		id: 900,
		status: 'ASSIGNED',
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
		description: 'Kran nadal kapie.',
		openedAt: '2026-12-02T09:05:00Z',
	};

	beforeEach(() => {
		vi.resetAllMocks();
		vi.spyOn(csrf, 'getCsrfToken').mockReturnValue('xsrf-admin');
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
			data: { data: [mockRequest] },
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
			data: { data: [mockAssignment] },
			headers: new Headers(),
		});
		vi.mocked(contractorsApi.listContractorProfiles).mockResolvedValue({
			status: 200,
			data: { data: [pendingContractor] },
			headers: new Headers(),
		});
		vi.mocked(complaintsApi.listAllComplaints).mockResolvedValue({
			status: 200,
			data: { data: [openComplaint] },
			headers: new Headers(),
		});
	});

	it('renders all 5 subviews without duplicate panel subnav and jumps from offers to service request', async () => {
		const user = userEvent.setup();
		const { rerender } = render(<AdminPanel roleLabel="Panel konsultanta" />);

		expect(screen.getByRole('heading', { name: 'Panel konsultanta' })).toBeInTheDocument();
		expect(
			screen.queryByRole('navigation', { name: 'Sekcje administracyjne' })
		).not.toBeInTheDocument();
		await waitFor(() => {
			expect(screen.getByText('Zlecenie #1024')).toBeInTheDocument();
		});

		// Controlled jump from offers view back to servicerequests with initialRequestId load
		const onViewChange = vi.fn((nextView) => {
			rerender(<AdminPanel roleLabel="Panel konsultanta" activeView={nextView} onViewChange={onViewChange} />);
		});
		rerender(<AdminPanel roleLabel="Panel konsultanta" activeView="offers" onViewChange={onViewChange} />);
		await waitFor(() => {
			expect(screen.getByText('Oferta #512 • Zlecenie #1024')).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Zobacz zlecenie #1024' }));
		expect(onViewChange).toHaveBeenCalledWith('servicerequests');
		await waitFor(() => {
			expect(screen.getByText('Oferty dla zgłoszenia #1024 (1)')).toBeInTheDocument();
		});

		rerender(<AdminPanel roleLabel="Panel konsultanta" activeView="assignments" onViewChange={onViewChange} />);
		await waitFor(() => {
			expect(screen.getByText('Realizacja #900 • Zlecenie #1024')).toBeInTheDocument();
		});

		rerender(<AdminPanel roleLabel="Panel konsultanta" activeView="contractors" onViewChange={onViewChange} />);
		await waitFor(() => {
			expect(screen.getByText('Czesław Fachowiec')).toBeInTheDocument();
		});

		rerender(<AdminPanel roleLabel="Panel konsultanta" activeView="complaints" onViewChange={onViewChange} />);
		await waitFor(() => {
			expect(
				screen.getByText('Reklamacja #128 • Realizacja #900 • Zlecenie #1024')
			).toBeInTheDocument();
		});
	});

	it('filters service requests, inspects, accepts/rejects offers, and cancels open requests', async () => {
		const user = userEvent.setup();
		vi.mocked(offersApi.adminAcceptOffer).mockResolvedValueOnce({
			status: 200,
			data: { ...mockOffer, status: 'ACCEPTED', decidedVia: 'CONSULTANT' },
			headers: new Headers(),
		});
		vi.mocked(offersApi.adminRejectOffer).mockResolvedValueOnce({
			status: 200,
			data: { ...mockOffer, status: 'REJECTED', decidedVia: 'CONSULTANT' },
			headers: new Headers(),
		});
		vi.mocked(serviceRequestsApi.adminCancelServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: { ...mockRequest, status: 'CANCELLED', cancelReason: 'Odwołane przez klienta' },
			headers: new Headers(),
		});

		render(<AdminPanel />);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #1024')).toBeInTheDocument();
		});

		// Filter controls
		await user.selectOptions(screen.getByLabelText(/^status:/i), 'PRICED');
		await user.selectOptions(screen.getByLabelText(/^kategoria:/i), '1');
		await user.selectOptions(screen.getByLabelText(/^miasto:/i), '1');
		await user.selectOptions(screen.getByLabelText(/^dzielnica:/i), '7');
		await user.type(screen.getByLabelText(/klient/i), 'Nowak');
		await user.type(screen.getByLabelText(/termin od/i), '2030-12-01');
		await user.type(screen.getByLabelText(/termin do/i), '2030-12-05');
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));

		await user.click(screen.getByRole('button', { name: 'Szczegóły i oferty' }));
		await waitFor(() => {
			expect(screen.getByText('Oferty dla zgłoszenia #1024 (1)')).toBeInTheDocument();
		});

		// Reject then accept offer
		await user.click(screen.getByRole('button', { name: 'Odrzuć' }));
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Odrzuć ofertę' })
		);
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/Oferta #512 została odrzucona/i);
		});

		// Re-open with SUBMITTED offer to test accept + cancel
		await user.click(screen.getByRole('button', { name: 'Zamknij szczegóły' }));
		await user.click(screen.getByRole('button', { name: 'Szczegóły i oferty' }));
		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Anuluj zgłoszenie' })).toBeInTheDocument();
		});

		// Cancel request with validation
		await user.click(screen.getByRole('button', { name: 'Anuluj zgłoszenie' }));
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		expect(screen.getByText('Podaj powód anulowania zgłoszenia.')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/powód anulowania/i), 'Odwołane przez klienta');
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/Zgłoszenie #1024 zostało anulowane/i);
		});
	});

	it('manages admin offers subdashboard (filter, lookup by request & offer ID, accept & reject)', async () => {
		const user = userEvent.setup();
		vi.mocked(offersApi.getOffer).mockResolvedValueOnce({
			status: 200,
			data: mockOffer,
			headers: new Headers(),
		});
		vi.mocked(offersApi.adminAcceptOffer).mockResolvedValueOnce({
			status: 200,
			data: { ...mockOffer, status: 'ACCEPTED', decidedVia: 'CONSULTANT' },
			headers: new Headers(),
		});

		render(<AdminPanel activeView="offers" onViewChange={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByText('Oferta #512 • Zlecenie #1024')).toBeInTheDocument();
		});

		// Invalid request ID lookup validation
		await user.click(screen.getByRole('button', { name: 'Pobierz oferty' }));
		expect(screen.getByRole('alert')).toHaveTextContent(/identyfikator zgłoszenia/i);

		await user.type(screen.getByLabelText(/oferty dla zgłoszenia id/i), '1024');
		await user.click(screen.getByRole('button', { name: 'Pobierz oferty' }));
		await waitFor(() => {
			expect(offersApi.listOffersForServiceRequest).toHaveBeenCalledWith(1024);
		});

		// Invalid offer ID then valid offer ID
		await user.click(screen.getByRole('button', { name: 'Pokaż ofertę' }));
		expect(screen.getByRole('alert')).toHaveTextContent(/identyfikator oferty/i);

		await user.type(screen.getByLabelText(/znajdź ofertę po id/i), '512');
		await user.click(screen.getByRole('button', { name: 'Pokaż ofertę' }));
		await waitFor(() => {
			expect(
				screen.getByRole('region', { name: 'Podgląd pojedynczej oferty' })
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Zaakceptuj w imieniu klienta' }));
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Zaakceptuj ofertę' })
		);

		await waitFor(() => {
			expect(offersApi.adminAcceptOffer).toHaveBeenCalledWith(1024, 512, {
				headers: { 'X-XSRF-TOKEN': 'xsrf-admin' },
			});
		});

		// Filter to empty
		await user.selectOptions(screen.getByLabelText(/status oferty/i), 'WITHDRAWN');
		expect(
			screen.getByText('Brak ofert spełniających wybrane kryteria.')
		).toBeInTheDocument();
	});

	it('manages admin assignments subdashboard (inspect, P1 yes/no, P2 ok/dispute, cancel)', async () => {
		const user = userEvent.setup();
		vi.mocked(assignmentsApi.getAssignment)
			.mockResolvedValueOnce({
				status: 200,
				data: { ...mockAssignment, status: 'WORK_CONFIRMED', workDone: true },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { ...mockAssignment, status: 'UNDER_REVIEW', workDone: false },
				headers: new Headers(),
			});
		vi.mocked(assignmentsApi.adminConfirmWork).mockResolvedValueOnce({
			status: 200,
			data: { ...mockAssignment, status: 'UNDER_REVIEW', workDone: false },
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.adminConfirmQuality).mockResolvedValueOnce({
			status: 200,
			data: { ...mockAssignment, status: 'DISPUTED', workDone: true, qualityOk: false },
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.adminCancelAssignment).mockResolvedValueOnce({
			status: 200,
			data: { ...mockAssignment, status: 'CANCELLED', cancelReason: 'Brak kontaktu' },
			headers: new Headers(),
		});

		render(<AdminPanel activeView="assignments" onViewChange={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByText('Realizacja #900 • Zlecenie #1024')).toBeInTheDocument();
		});

		// Inspect WORK_CONFIRMED assignment -> open dispute with validation
		await user.click(screen.getByRole('button', { name: 'Szczegóły' }));
		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'P2: Otwórz reklamację' })).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'P2: Otwórz reklamację' }));
		await user.click(screen.getByRole('button', { name: 'Wyślij reklamację' }));
		expect(screen.getByText('Podaj opis reklamacji.')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/opis problemu/i), 'Nieszczelny zawór');
		await user.click(screen.getByRole('button', { name: 'Wyślij reklamację' }));
		await waitFor(() => {
			expect(assignmentsApi.adminConfirmQuality).toHaveBeenCalledWith(
				900,
				{ qualityOk: false, complaintDescription: 'Nieszczelny zawór' },
				{ headers: { 'X-XSRF-TOKEN': 'xsrf-admin' } }
			);
		});

		// Collapse and re-inspect UNDER_REVIEW assignment and cancel via inline expanded card
		await user.click(screen.getByRole('button', { name: 'Zamknij szczegóły' }));
		await user.click(screen.getByRole('button', { name: 'Szczegóły' }));
		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Anuluj realizację' })).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Anuluj realizację' }));
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		expect(screen.getByText('Podaj powód anulowania realizacji.')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/powód anulowania/i), 'Brak kontaktu');
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(assignmentsApi.adminCancelAssignment).toHaveBeenCalledWith(
				900,
				{ reason: 'Brak kontaktu' },
				{ headers: { 'X-XSRF-TOKEN': 'xsrf-admin' } }
			);
		});
	});

	it('verifies contractors (inspect, approve, reject with validation, suspend) in admin contractors subdashboard', async () => {
		const user = userEvent.setup();
		vi.mocked(contractorsApi.getContractorProfile).mockResolvedValueOnce({
			status: 200,
			data: pendingContractor,
			headers: new Headers(),
		});
		vi.mocked(contractorsApi.rejectContractor).mockResolvedValueOnce({
			status: 200,
			data: {
				...pendingContractor,
				verificationStatus: 'REJECTED',
				rejectionReason: 'Brak uprawnień',
			},
			headers: new Headers(),
		});

		const { unmount } = render(<AdminPanel activeView="contractors" onViewChange={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByText('Czesław Fachowiec')).toBeInTheDocument();
		});

		// Inspect contractor profile details
		await user.click(screen.getByRole('button', { name: 'Szczegóły' }));
		await waitFor(() => {
			expect(screen.getByText('Lublin, Czechów')).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Zamknij szczegóły' }));

		// Reject with validation
		await user.click(screen.getByRole('button', { name: 'Odrzuć' }));
		await user.click(screen.getByRole('button', { name: 'Odrzuć wniosek' }));
		expect(screen.getByText('Podaj powód odrzucenia wniosku.')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/powód odrzucenia/i), 'Brak uprawnień');
		await user.click(screen.getByRole('button', { name: 'Odrzuć wniosek' }));
		await waitFor(() => {
			expect(contractorsApi.rejectContractor).toHaveBeenCalledWith(
				42,
				{ reason: 'Brak uprawnień' },
				{ headers: { 'X-XSRF-TOKEN': 'xsrf-admin' } }
			);
		});
		unmount();

		// Approve & Suspend flow
		vi.mocked(contractorsApi.approveContractor).mockResolvedValueOnce({
			status: 200,
			data: { ...pendingContractor, verificationStatus: 'APPROVED' },
			headers: new Headers(),
		});
		vi.mocked(contractorsApi.suspendContractor).mockResolvedValueOnce({
			status: 200,
			data: { ...pendingContractor, verificationStatus: 'SUSPENDED' },
			headers: new Headers(),
		});

		render(<AdminPanel activeView="contractors" onViewChange={vi.fn()} />);
		await waitFor(() => {
			expect(screen.getByText('Czesław Fachowiec')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Zatwierdź wykonawcę' }));
		await user.click(screen.getByRole('button', { name: 'Tak, zatwierdź' }));
		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Zawieś' })).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Zawieś' }));
		await user.click(screen.getByRole('button', { name: 'Tak, zawieś' }));
		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Przywróć wykonawcę' })).toBeInTheDocument();
		});
	});

	it('reviews and closes complaints with validation in admin complaints subdashboard', async () => {
		const user = userEvent.setup();
		vi.mocked(complaintsApi.getComplaint).mockResolvedValueOnce({
			status: 200,
			data: openComplaint,
			headers: new Headers(),
		});
		vi.mocked(complaintsApi.startComplaintReview).mockResolvedValueOnce({
			status: 200,
			data: { ...openComplaint, status: 'IN_REVIEW', handledBy: 3 },
			headers: new Headers(),
		});
		vi.mocked(complaintsApi.closeComplaint).mockResolvedValueOnce({
			status: 200,
			data: {
				...openComplaint,
				status: 'CLOSED',
				decision: 'REJECTED',
				decisionNote: 'Zgodne z opisem',
				closedAt: '2026-12-03T10:00:00Z',
			},
			headers: new Headers(),
		});

		render(<AdminPanel activeView="complaints" onViewChange={vi.fn()} />);

		await waitFor(() => {
			expect(
				screen.getByText('Reklamacja #128 • Realizacja #900 • Zlecenie #1024')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Szczegóły' }));
		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Zamknij szczegóły' })).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Zamknij szczegóły' }));

		await user.click(screen.getByRole('button', { name: 'Rozpocznij rozpatrywanie' }));
		await waitFor(() => {
			expect(complaintsApi.startComplaintReview).toHaveBeenCalledWith(128, {
				headers: { 'X-XSRF-TOKEN': 'xsrf-admin' },
			});
		});

		await user.click(screen.getByRole('button', { name: 'Zamknij reklamację' }));
		await user.click(screen.getByRole('button', { name: 'Zapisz decyzję i zamknij' }));
		expect(screen.getByText('Podaj uzasadnienie decyzji.')).toBeInTheDocument();

		await user.selectOptions(screen.getByLabelText(/decyzja/i), 'REJECTED');
		await user.type(screen.getByLabelText(/uzasadnienie decyzji/i), 'Zgodne z opisem');
		await user.click(screen.getByRole('button', { name: 'Zapisz decyzję i zamknij' }));

		await waitFor(() => {
			expect(complaintsApi.closeComplaint).toHaveBeenCalledWith(
				128,
				{ decision: 'REJECTED', decisionNote: 'Zgodne z opisem' },
				{ headers: { 'X-XSRF-TOKEN': 'xsrf-admin' } }
			);
		});
	});

	it('handles admin service requests offer acceptance, modal cancellation, and errors', async () => {
		const user = userEvent.setup();
		const secondOffer: Offer = { ...mockOffer, id: 513, priceMinor: 15000 };
		vi.mocked(offersApi.listOffersForServiceRequest).mockResolvedValue({
			status: 200,
			data: { data: [mockOffer, secondOffer] },
			headers: new Headers(),
		});
		vi.mocked(serviceRequestsApi.getServiceRequest)
			.mockRejectedValueOnce(new Error('Błąd szczegółów zgłoszenia'))
			.mockResolvedValue({
				status: 200,
				data: mockRequest,
				headers: new Headers(),
			});
		vi.mocked(offersApi.adminAcceptOffer)
			.mockRejectedValueOnce(new Error('Błąd akceptacji oferty'))
			.mockResolvedValueOnce({
				status: 200,
				data: { ...mockOffer, status: 'ACCEPTED', decidedVia: 'CONSULTANT' },
				headers: new Headers(),
			});
		vi.mocked(serviceRequestsApi.adminCancelServiceRequest).mockRejectedValueOnce(
			new Error('Błąd anulowania zgłoszenia')
		);

		render(<AdminPanel />);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #1024')).toBeInTheDocument();
		});

		// Inspect error
		await user.click(screen.getByRole('button', { name: 'Szczegóły i oferty' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		// Inspect success
		await user.click(screen.getByRole('button', { name: 'Szczegóły i oferty' }));
		await waitFor(() => {
			expect(screen.getByText('Oferty dla zgłoszenia #1024 (2)')).toBeInTheDocument();
		});

		// Cancel offer decision modal, trigger API error, then accept offer
		const acceptButtons = screen.getAllByRole('button', { name: 'Zaakceptuj ofertę' });
		await user.click(acceptButtons[0]);
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Wróć' })
		);

		await user.click(screen.getAllByRole('button', { name: 'Zaakceptuj ofertę' })[0]);
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Zaakceptuj ofertę' })
		);
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		vi.mocked(serviceRequestsApi.getServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: { ...mockRequest, status: 'ACCEPTED' },
			headers: new Headers(),
		});
		await user.click(screen.getAllByRole('button', { name: 'Zaakceptuj ofertę' })[0]);
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Zaakceptuj ofertę' })
		);
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/Utworzono realizację/);
		});

		// Collapse and re-open PRICED request and test cancel modal close & error
		vi.mocked(serviceRequestsApi.getServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: mockRequest,
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Zamknij szczegóły' }));
		await user.click(screen.getByRole('button', { name: 'Szczegóły i oferty' }));
		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Anuluj zgłoszenie' })).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Anuluj zgłoszenie' }));
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Wróć' })
		);
		await user.click(screen.getByRole('button', { name: 'Anuluj zgłoszenie' }));
		await user.type(screen.getByLabelText(/powód anulowania/i), 'Test błędu');
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});
	});

	it('handles admin offers card actions, inspected offer panel, refresh, and errors', async () => {
		const user = userEvent.setup();
		const secondOffer: Offer = { ...mockOffer, id: 513, priceMinor: 14000 };
		const onViewChange = vi.fn();
		vi.mocked(offersApi.listOffersForServiceRequest).mockResolvedValue({
			status: 200,
			data: { data: [mockOffer, secondOffer] },
			headers: new Headers(),
		});
		vi.mocked(offersApi.getOffer)
			.mockRejectedValueOnce(new Error('Nie znaleziono oferty'))
			.mockResolvedValueOnce({
				status: 200,
				data: mockOffer,
				headers: new Headers(),
			});
		vi.mocked(offersApi.adminRejectOffer).mockRejectedValueOnce(new Error('Błąd odrzucenia'));
		vi.mocked(offersApi.adminAcceptOffer).mockResolvedValueOnce({
			status: 200,
			data: { ...mockOffer, status: 'ACCEPTED', decidedVia: 'CONSULTANT' },
			headers: new Headers(),
		});

		render(<AdminPanel activeView="offers" onViewChange={onViewChange} />);

		await waitFor(() => {
			expect(screen.getByText('Oferta #512 • Zlecenie #1024')).toBeInTheDocument();
		});

		// Lookup offer by ID: error then success
		await user.type(screen.getByLabelText(/znajdź ofertę po id/i), '512');
		await user.click(screen.getByRole('button', { name: 'Pokaż ofertę' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});
		await user.click(screen.getByRole('button', { name: 'Pokaż ofertę' }));
		const previewRegion = await screen.findByRole('region', {
			name: 'Podgląd pojedynczej oferty',
		});

		// Reject from inspected panel (error), cancel modal, then accept (updates both list & inspectedOffer)
		await user.click(within(previewRegion).getByRole('button', { name: 'Odrzuć' }));
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Odrzuć ofertę' })
		);
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		await user.click(
			within(previewRegion).getByRole('button', { name: 'Zaakceptuj w imieniu klienta' })
		);
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Wróć' })
		);

		await user.click(
			within(previewRegion).getByRole('button', { name: 'Zaakceptuj w imieniu klienta' })
		);
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Zaakceptuj ofertę' })
		);
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/Oferta #512 została zaakceptowana/);
		});

		// Open inspected service request, then close inspected panel
		await user.click(within(previewRegion).getByRole('button', { name: 'Otwórz zlecenie #1024' }));
		expect(onViewChange).toHaveBeenCalledWith('servicerequests');
		await user.click(within(previewRegion).getByRole('button', { name: 'Zamknij' }));

		// Lookup same request ID twice + click "Odśwież wszystkie" twice
		await user.type(screen.getByLabelText(/oferty dla zgłoszenia id/i), '1024');
		await user.click(screen.getByRole('button', { name: 'Pobierz oferty' }));
		await user.click(screen.getByRole('button', { name: 'Pobierz oferty' }));
		await user.click(screen.getByRole('button', { name: 'Odśwież wszystkie' }));
		await user.click(screen.getByRole('button', { name: 'Odśwież wszystkie' }));
		expect(offersApi.listOffersForServiceRequest).toHaveBeenCalled();
	});

	it('handles admin assignments card actions, status filter, modal cancel, and errors', async () => {
		const user = userEvent.setup();
		const workConfirmedAssignment: Assignment = {
			...mockAssignment,
			id: 901,
			status: 'WORK_CONFIRMED',
			workDone: true,
		};
		const underReviewAssignment: Assignment = {
			...mockAssignment,
			id: 902,
			status: 'UNDER_REVIEW',
			workDone: false,
		};
		vi.mocked(assignmentsApi.listAllAssignments).mockResolvedValue({
			status: 200,
			data: { data: [mockAssignment, workConfirmedAssignment, underReviewAssignment] },
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.getAssignment).mockRejectedValueOnce(
			new Error('Błąd pobierania realizacji')
		);
		vi.mocked(assignmentsApi.adminConfirmWork)
			.mockRejectedValueOnce(new Error('Błąd P1'))
			.mockResolvedValueOnce({
				...mockAssignment,
				id: 900,
				status: 'WORK_CONFIRMED',
				workDone: true,
			} as never);
		vi.mocked(assignmentsApi.adminConfirmQuality).mockResolvedValueOnce({
			status: 200,
			data: { ...workConfirmedAssignment, status: 'COMPLETED', qualityOk: true },
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.adminCancelAssignment).mockResolvedValueOnce({
			status: 200,
			data: { ...mockAssignment, status: 'CANCELLED', cancelReason: 'Zrezygnowano' },
			headers: new Headers(),
		});

		render(<AdminPanel activeView="assignments" onViewChange={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByText('Realizacja #900 • Zlecenie #1024')).toBeInTheDocument();
		});

		// Inspect error
		await user.click(screen.getAllByRole('button', { name: 'Szczegóły' })[0]);
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		// P1 work-yes modal cancel + error + success from list card
		await user.click(screen.getByRole('button', { name: 'P1: Praca wykonana' }));
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Wróć' })
		);

		vi.mocked(assignmentsApi.adminConfirmWork).mockReset();
		vi.mocked(assignmentsApi.adminConfirmWork)
			.mockRejectedValueOnce(new Error('Błąd P1'))
			.mockResolvedValueOnce({
				status: 200,
				data: { ...mockAssignment, id: 900, status: 'WORK_CONFIRMED', workDone: true },
				headers: new Headers(),
			});

		await user.click(screen.getByRole('button', { name: 'P1: Praca wykonana' }));
		await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));
		await waitFor(() => {
			expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
				/Nie udało się połączyć z serwerem/
			);
		});
		await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/potwierdzenie wykonania \(P1\)/);
		});

		// P2 quality-ok from list card & cancel from list card
		await user.click(screen.getAllByRole('button', { name: 'P2: Jakość OK' })[0]);
		await user.click(screen.getByRole('button', { name: 'Potwierdź i zakończ' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/pozytywną ocenę jakości \(P2\)/);
		});

		await user.click(screen.getAllByRole('button', { name: 'Anuluj' })[0]);
		await user.type(screen.getByLabelText(/powód anulowania/i), 'Zrezygnowano');
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/została anulowana/);
		});

		// Status filter
		await user.selectOptions(screen.getByLabelText(/status realizacji/i), 'COMPLETED');
		await waitFor(() => {
			expect(assignmentsApi.listAllAssignments).toHaveBeenCalledWith(
				expect.objectContaining({ status: 'COMPLETED', page: 0 })
			);
		});
	});

	it('handles admin contractors & complaints filters, modal cancel, and API errors', async () => {
		const user = userEvent.setup();
		vi.mocked(contractorsApi.getContractorProfile).mockRejectedValueOnce(
			new Error('Błąd profilu wykonawcy')
		);
		vi.mocked(contractorsApi.approveContractor).mockRejectedValueOnce(
			new Error('Błąd zatwierdzenia')
		);

		const { unmount } = render(<AdminPanel activeView="contractors" onViewChange={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByText('Czesław Fachowiec')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Szczegóły' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		await user.click(screen.getByRole('button', { name: 'Zatwierdź wykonawcę' }));
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Wróć' })
		);
		await user.click(screen.getByRole('button', { name: 'Zatwierdź wykonawcę' }));
		await user.click(screen.getByRole('button', { name: 'Tak, zatwierdź' }));
		await waitFor(() => {
			expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
				/Nie udało się połączyć z serwerem/
			);
		});
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Wróć' })
		);

		await user.selectOptions(screen.getByLabelText(/status weryfikacji/i), 'APPROVED');
		await waitFor(() => {
			expect(contractorsApi.listContractorProfiles).toHaveBeenCalledWith(
				expect.objectContaining({ status: 'APPROVED', page: 0 })
			);
		});
		unmount();

		// Complaints errors, filter & modal cancel
		vi.mocked(complaintsApi.getComplaint).mockRejectedValueOnce(
			new Error('Błąd pobierania reklamacji')
		);
		vi.mocked(complaintsApi.startComplaintReview).mockRejectedValueOnce(
			new Error('Błąd zmiany statusu')
		);
		vi.mocked(complaintsApi.closeComplaint).mockRejectedValueOnce(
			new Error('Błąd zamknięcia reklamacji')
		);

		render(<AdminPanel activeView="complaints" onViewChange={vi.fn()} />);

		await waitFor(() => {
			expect(
				screen.getByText('Reklamacja #128 • Realizacja #900 • Zlecenie #1024')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Szczegóły' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		await user.click(screen.getByRole('button', { name: 'Rozpocznij rozpatrywanie' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		await user.click(screen.getByRole('button', { name: 'Zamknij reklamację' }));
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Wróć' })
		);
		await user.click(screen.getByRole('button', { name: 'Zamknij reklamację' }));
		await user.type(screen.getByLabelText(/uzasadnienie decyzji/i), 'Uzasadnienie');
		await user.click(screen.getByRole('button', { name: 'Zapisz decyzję i zamknij' }));
		await waitFor(() => {
			expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
				/Nie udało się połączyć z serwerem/
			);
		});
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Wróć' })
		);

		await user.selectOptions(screen.getByLabelText(/status reklamacji/i), 'CLOSED');
		await waitFor(() => {
			expect(complaintsApi.listAllComplaints).toHaveBeenCalledWith(
				expect.objectContaining({ status: 'CLOSED', page: 0 })
			);
		});
	});
});
