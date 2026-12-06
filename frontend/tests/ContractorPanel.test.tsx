import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ContractorPanel from '../src/components/panels/ContractorPanel';
import * as useAuth from '../src/hooks/useAuth';
import * as csrf from '../src/api/csrf';
import * as dictionariesApi from '../src/api/generated/dictionaries';
import * as contractorsApi from '../src/api/generated/contractors';
import * as serviceRequestsApi from '../src/api/generated/service-requests';
import * as offersApi from '../src/api/generated/offers';
import * as assignmentsApi from '../src/api/generated/assignments';
import * as complaintsApi from '../src/api/generated/complaints';
import type { ContractorProfile } from '../src/api/generated/contractors-model';
import type { ServiceRequestListing } from '../src/api/generated/service-requests-model';
import type { Offer } from '../src/api/generated/offers-model';
import type { Assignment } from '../src/api/generated/assignments-model';
import type { Complaint } from '../src/api/generated/complaints-model';

vi.mock('../src/api/generated/dictionaries', () => ({
	listCities: vi.fn(),
	listServiceCategories: vi.fn(),
}));

vi.mock('../src/api/generated/contractors', () => ({
	getMyContractorProfile: vi.fn(),
	submitContractorApplication: vi.fn(),
	updateMyContractorProfile: vi.fn(),
}));

vi.mock('../src/api/generated/service-requests', () => ({
	listOpenServiceRequests: vi.fn(),
	getOpenServiceRequest: vi.fn(),
}));

vi.mock('../src/api/generated/offers', () => ({
	listMyOffers: vi.fn(),
	getMyOffer: vi.fn(),
	submitOffer: vi.fn(),
	withdrawOffer: vi.fn(),
}));

vi.mock('../src/api/generated/assignments', () => ({
	listMyAssignments: vi.fn(),
	getMyAssignment: vi.fn(),
	startMyAssignment: vi.fn(),
	finishMyAssignment: vi.fn(),
	cancelMyAssignment: vi.fn(),
}));

vi.mock('../src/api/generated/complaints', () => ({
	getMyAssignmentComplaint: vi.fn(),
}));

describe('ContractorPanel', () => {
	const mockCategories = [
		{ id: 1, name: 'Hydraulika' },
		{ id: 2, name: 'Elektryka' },
	];

	const mockCities = [
		{
			id: 1,
			name: 'Lublin',
			districts: [
				{ id: 7, name: 'Czechów Południowy' },
				{ id: 8, name: 'Śródmieście' },
			],
		},
	];

	const approvedProfile: ContractorProfile = {
		accountId: 42,
		verificationStatus: 'APPROVED',
		bio: 'Doświadczony hydraulik.',
		categoryIds: [1],
		districtIds: [7],
		submittedAt: '2026-11-28T16:30:00Z',
		verifiedAt: '2026-11-28T17:45:00Z',
	};

	const openListing: ServiceRequestListing = {
		id: 1024,
		status: 'PRICED',
		categoryId: 1,
		description: 'Cieknie kran w kuchni, trzeba wymienić uszczelkę.',
		districtId: 7,
		estimateMinMinor: 8000,
		estimateMaxMinor: 16000,
		preferredFrom: '2030-12-01T09:00:00Z',
		preferredTo: '2030-12-01T15:00:00Z',
		expiresAt: '2030-12-10T12:00:00Z',
		createdAt: '2026-11-23T12:00:00Z',
	};

	const submittedOffer: Offer = {
		id: 512,
		serviceRequestId: 1024,
		contractor: { id: 42, firstName: 'Czesław', lastName: 'Fachowiec' },
		priceMinor: 12000,
		proposedStart: '2030-12-01T10:00:00Z',
		estimatedDurationMinutes: 60,
		message: 'Mam zapasowe uszczelki.',
		status: 'SUBMITTED',
		submittedAt: '2026-11-28T16:30:00Z',
	};

	const activeAssignment: Assignment = {
		id: 900,
		status: 'ASSIGNED',
		serviceRequestId: 1024,
		offerId: 512,
		categoryId: 1,
		description: 'Cieknie kran w kuchni.',
		client: {
			firstName: 'Janina',
			lastName: 'Nowak',
			phone: '+48600123456',
			street: 'ul. Lipowa',
			houseNumber: '12A',
			postalCode: '20-001',
			districtId: 7,
		},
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

	const disputedComplaint: Complaint = {
		id: 77,
		assignmentId: 900,
		serviceRequestId: 1024,
		contractorId: 42,
		status: 'OPEN',
		description: 'Nadal kapie pod zlewem.',
		openedAt: '2030-12-02T10:00:00Z',
	};

	beforeEach(() => {
		vi.resetAllMocks();
		vi.spyOn(csrf, 'getCsrfToken').mockReturnValue('xsrf-test');
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: {
				id: 42,
				email: 'czeslaw@example.com',
				firstName: 'Czesław',
				lastName: 'Fachowiec',
				phone: '+48600000003',
				roles: ['CLIENT', 'CONTRACTOR'],
			},
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
			refreshUser: vi.fn(),
		});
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
		vi.mocked(contractorsApi.getMyContractorProfile).mockResolvedValue({
			status: 200,
			data: approvedProfile,
			headers: new Headers(),
		});
		vi.mocked(serviceRequestsApi.listOpenServiceRequests).mockResolvedValue({
			status: 200,
			data: { data: [openListing] },
			headers: new Headers(),
		});
		vi.mocked(serviceRequestsApi.getOpenServiceRequest).mockResolvedValue({
			status: 200,
			data: openListing,
			headers: new Headers(),
		});
		vi.mocked(offersApi.listMyOffers).mockResolvedValue({
			status: 200,
			data: { data: [] },
			headers: new Headers(),
		});
		vi.mocked(offersApi.getMyOffer).mockResolvedValue({
			status: 200,
			data: {
				...submittedOffer,
				status: 'ACCEPTED',
				decidedAt: '2026-11-28T11:50:00Z',
				decidedVia: 'APP',
			},
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.listMyAssignments).mockResolvedValue({
			status: 200,
			data: { data: [activeAssignment] },
			headers: new Headers(),
		});
	});

	it('renders without duplicate panel subnav and navigates via sidebar-driven views and contextual buttons', async () => {
		const user = userEvent.setup();
		const { rerender } = render(<ContractorPanel hasContractorRole />);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #1024')).toBeInTheDocument();
		});
		expect(screen.queryByRole('navigation', { name: 'Sekcje wykonawcy' })).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Moje oferty' }));
		await waitFor(() => {
			expect(screen.getByText('Nie złożyłeś jeszcze żadnej oferty.')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Przejdź do dostępnych zleceń' }));
		await waitFor(() => {
			expect(screen.getByText('Zlecenie #1024')).toBeInTheDocument();
		});

		rerender(<ContractorPanel hasContractorRole activeView="assignments" onViewChange={vi.fn()} />);
		await waitFor(() => {
			expect(screen.getByText('0427')).toBeInTheDocument();
		});

		rerender(<ContractorPanel hasContractorRole activeView="history" onViewChange={vi.fn()} />);
		await waitFor(() => {
			expect(
				screen.getByText('Nie masz jeszcze żadnych zakończonych ani anulowanych realizacji.')
			).toBeInTheDocument();
		});

		rerender(<ContractorPanel hasContractorRole activeView="profile" onViewChange={vi.fn()} />);
		await waitFor(() => {
			expect(screen.getByLabelText(/twój opis widoczny/i)).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Odśwież' }));
		expect(contractorsApi.getMyContractorProfile).toHaveBeenCalledTimes(2);
	});

	it('handles non-contractor onboarding states: 404 apply, REJECTED resubmit, SUSPENDED, and APPROVED role activation', async () => {
		const user = userEvent.setup();
		const mockRefreshUser = vi.fn().mockResolvedValue(undefined);
		const mockAdminNav = vi.fn();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: {
				id: 42,
				email: 'czeslaw@example.com',
				firstName: 'Czesław',
				lastName: 'Fachowiec',
				phone: '+48600000003',
				roles: ['CLIENT', 'ADMIN'],
			},
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
			refreshUser: mockRefreshUser,
		});

		vi.mocked(contractorsApi.getMyContractorProfile).mockResolvedValueOnce({
			status: 404,
			data: { code: 'NOT_FOUND', message: 'Brak profilu' },
			headers: new Headers(),
		});
		vi.mocked(contractorsApi.submitContractorApplication).mockResolvedValueOnce({
			status: 201,
			data: {
				accountId: 42,
				verificationStatus: 'PENDING',
				bio: 'Hydraulik 10 lat',
				applicationNote: 'Uprawnienia SEP',
				categoryIds: [],
				districtIds: [],
				submittedAt: '2026-12-01T10:00:00Z',
			},
			headers: new Headers(),
		});

		const { unmount } = render(
			<ContractorPanel
				hasContractorRole={false}
				onNavigateToAdminContractors={mockAdminNav}
			/>
		);

		await waitFor(() => {
			expect(
				screen.getByRole('button', { name: 'Złóż wniosek o status wykonawcy' })
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Weryfikuj wnioski (Admin)' }));
		expect(mockAdminNav).toHaveBeenCalledTimes(1);

		await user.type(
			screen.getByLabelText(/opis doświadczenia i usług/i),
			'Hydraulik 10 lat'
		);
		await user.type(screen.getByLabelText(/notatka dla konsultanta/i), 'Uprawnienia SEP');
		await user.click(screen.getByRole('button', { name: 'Złóż wniosek o status wykonawcy' }));

		await waitFor(() => {
			expect(
				screen.getByText(/Twój wniosek oczekuje na weryfikację/i)
			).toBeInTheDocument();
		});

		unmount();

		// REJECTED state + resubmission
		vi.mocked(contractorsApi.getMyContractorProfile).mockResolvedValueOnce({
			status: 200,
			data: {
				accountId: 42,
				verificationStatus: 'REJECTED',
				bio: 'Stary opis',
				rejectionReason: 'Uzupełnij uprawnienia',
				categoryIds: [],
				districtIds: [],
				submittedAt: '2026-11-28T10:00:00Z',
				verifiedAt: '2026-11-29T10:00:00Z',
			},
			headers: new Headers(),
		});
		vi.mocked(contractorsApi.submitContractorApplication).mockResolvedValueOnce({
			status: 201,
			data: {
				accountId: 42,
				verificationStatus: 'PENDING',
				categoryIds: [],
				districtIds: [],
				submittedAt: '2026-12-01T10:00:00Z',
			},
			headers: new Headers(),
		});

		const rejectedRender = render(<ContractorPanel hasContractorRole={false} />);
		await waitFor(() => {
			expect(screen.getByText(/Uzupełnij uprawnienia/)).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Wyślij wniosek ponownie' }));
		await waitFor(() => {
			expect(
				screen.getByText(/Twój wniosek oczekuje na weryfikację/i)
			).toBeInTheDocument();
		});
		rejectedRender.unmount();

		// SUSPENDED state
		vi.mocked(contractorsApi.getMyContractorProfile).mockResolvedValueOnce({
			status: 200,
			data: {
				...approvedProfile,
				verificationStatus: 'SUSPENDED',
			},
			headers: new Headers(),
		});
		const suspendedRender = render(<ContractorPanel hasContractorRole={false} />);
		await waitFor(() => {
			expect(
				screen.getByText(/Profil wykonawcy jest zawieszony/i)
			).toBeInTheDocument();
		});
		suspendedRender.unmount();

		// APPROVED without role in session yet -> refreshUser
		vi.mocked(contractorsApi.getMyContractorProfile).mockResolvedValueOnce({
			status: 200,
			data: approvedProfile,
			headers: new Headers(),
		});
		render(<ContractorPanel hasContractorRole={false} />);
		await waitFor(() => {
			expect(
				screen.getByRole('button', { name: 'Aktywuj widok wykonawcy' })
			).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Aktywuj widok wykonawcy' }));
		expect(mockRefreshUser).toHaveBeenCalledTimes(1);
	});

	it('filters open requests, inspects details, takes a request, negotiates, and withdraws offers', async () => {
		const user = userEvent.setup();
		const createdOffer: Offer = { ...submittedOffer, id: 601, priceMinor: 11000 };
		const counterOffer: Offer = { ...submittedOffer, id: 602, priceMinor: 13500 };

		vi.mocked(offersApi.submitOffer)
			.mockResolvedValueOnce({
				status: 201,
				data: createdOffer,
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 201,
				data: counterOffer,
				headers: new Headers(),
			});
		vi.mocked(offersApi.withdrawOffer)
			.mockResolvedValueOnce({
				status: 200,
				data: { ...createdOffer, status: 'WITHDRAWN' },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { ...counterOffer, status: 'WITHDRAWN' },
				headers: new Headers(),
			});

		render(<ContractorPanel hasContractorRole />);

		await waitFor(() => {
			expect(screen.getByText('Zlecenie #1024')).toBeInTheDocument();
		});

		// Dostępne zlecenia cards show short summary + action buttons without a redundant Szczegóły button
		expect(screen.queryByRole('button', { name: 'Szczegóły' })).not.toBeInTheDocument();
		expect(
			screen.getByText('Cieknie kran w kuchni, trzeba wymienić uszczelkę.')
		).toBeInTheDocument();

		// Filter by category, city, district, dates, profile toggle, clear filters
		await user.selectOptions(screen.getByLabelText(/kategoria usługi/i), '1');
		await user.selectOptions(screen.getByLabelText(/miasto/i), '1');
		await user.selectOptions(screen.getByLabelText(/dzielnica/i), '7');
		await user.type(screen.getByLabelText(/dostępność od/i), '2030-12-01');
		await user.type(screen.getByLabelText(/dostępność do/i), '2030-12-05');
		await user.click(screen.getByRole('button', { name: 'Dopasuj do mojego profilu' }));
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));

		// Take service request using quick pills and validation
		await user.click(screen.getByRole('button', { name: 'Weź zlecenie / Złóż ofertę' }));
		await user.click(screen.getByRole('button', { name: /Min:/ }));
		await user.click(screen.getByRole('button', { name: 'Środek wyceny' }));
		await user.click(screen.getByRole('button', { name: /Maks:/ }));
		await user.click(
			screen.getByRole('button', { name: 'Użyj preferowanego terminu klienta' })
		);

		const priceInput = screen.getByLabelText(/proponowana cena/i);
		await user.clear(priceInput);
		await user.type(priceInput, '0');
		await user.click(screen.getByRole('button', { name: 'Wyślij ofertę' }));
		expect(screen.getByText(/podaj poprawną cenę/i)).toBeInTheDocument();

		await user.clear(priceInput);
		await user.type(priceInput, '110');
		const durationInput = screen.getByLabelText(/przewidywany czas pracy/i);
		await user.clear(durationInput);
		await user.type(durationInput, '90');
		const msgInput = screen.getByLabelText(/wiadomość/i);
		await user.clear(msgInput);
		await user.type(msgInput, 'Przyjadę punktualnie');
		await user.click(screen.getByRole('button', { name: 'Wyślij ofertę' }));

		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/110 zł/);
		});

		// Negotiate active offer
		await user.click(screen.getByRole('button', { name: 'Negocjuj ofertę' }));
		const counterPriceInput = screen.getByLabelText(/proponowana cena/i);
		await user.clear(counterPriceInput);
		await user.type(counterPriceInput, '135');
		await user.click(
			screen.getByRole('button', { name: 'Wycofaj obecną i wyślij nową ofertę' })
		);

		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/135 zł/);
		});

		// Withdraw active offer directly from card
		await user.click(screen.getByRole('button', { name: 'Wycofaj ofertę' }));
		await user.click(screen.getByRole('button', { name: 'Tak, wycofaj ofertę' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/została wycofana/i);
		});
	});

	it('handles open service request errors (date validation, 403 CONTRACTOR_NOT_APPROVED, empty state)', async () => {
		const user = userEvent.setup();
		const onViewChange = vi.fn();

		vi.mocked(serviceRequestsApi.listOpenServiceRequests)
			.mockResolvedValueOnce({
				status: 403,
				data: {
					code: 'CONTRACTOR_NOT_APPROVED',
					message: 'Profil wykonawcy nie jest zatwierdzony.',
				},
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [] },
				headers: new Headers(),
			});

		render(
			<ContractorPanel
				hasContractorRole
				activeView="servicerequests"
				onViewChange={onViewChange}
			/>
		);

		await waitFor(() => {
			expect(
				screen.getByText('Profil wykonawcy nie jest zatwierdzony.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Przejdź do profilu wykonawcy' }));
		expect(onViewChange).toHaveBeenCalledWith('profile');

		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
		await waitFor(() => {
			expect(
				screen.getByText('Brak otwartych zleceń spełniających wybrane kryteria.')
			).toBeInTheDocument();
		});
	});

	it('manages contractor offers subdashboard (filter, inspect closed 404, withdraw, counter-offer, accepted link)', async () => {
		const user = userEvent.setup();
		const onViewChange = vi.fn();
		const acceptedOffer: Offer = {
			...submittedOffer,
			id: 513,
			status: 'ACCEPTED',
			decidedAt: '2026-11-29T10:00:00Z',
			decidedVia: 'APP',
		};
		const rejectedOffer: Offer = {
			...submittedOffer,
			id: 514,
			status: 'REJECTED',
		};

		vi.mocked(offersApi.listMyOffers)
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [submittedOffer, acceptedOffer, rejectedOffer] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [submittedOffer] },
				headers: new Headers(),
			});
		vi.mocked(offersApi.getMyOffer).mockResolvedValueOnce({
			status: 200,
			data: submittedOffer,
			headers: new Headers(),
		});
		vi.mocked(serviceRequestsApi.getOpenServiceRequest)
			.mockResolvedValueOnce({
				status: 404,
				data: { code: 'NOT_FOUND', message: 'Zamknięte' },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: openListing,
				headers: new Headers(),
			});
		vi.mocked(offersApi.submitOffer).mockResolvedValueOnce({
			status: 201,
			data: { ...submittedOffer, id: 515, priceMinor: 9500 },
			headers: new Headers(),
		});
		vi.mocked(offersApi.withdrawOffer).mockResolvedValueOnce({
			status: 200,
			data: { ...submittedOffer, status: 'WITHDRAWN' },
			headers: new Headers(),
		});

		render(
			<ContractorPanel
				hasContractorRole
				activeView="offers"
				onViewChange={onViewChange}
			/>
		);

		await waitFor(() => {
			expect(screen.getByText('Oferta #512 • Zlecenie #1024')).toBeInTheDocument();
		});

		// All offers including ACCEPTED (with Zaakceptowana status option) are visible
		expect(screen.getByText('Oferta #513 • Zlecenie #1024')).toBeInTheDocument();
		expect(
			within(screen.getByLabelText(/status oferty/i)).getByRole('option', {
				name: 'Zaakceptowana',
			})
		).toBeInTheDocument();

		// Inspect when listing is 404 (closed)
		await user.click(screen.getAllByRole('button', { name: 'Szczegóły zlecenia' })[0]);
		await waitFor(() => {
			expect(
				screen.getByText(/To zgłoszenie nie jest już otwarte na giełdzie/i)
			).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Zamknij podgląd' }));

		// Counter-offer on rejected offer
		await user.click(screen.getByRole('button', { name: 'Złóż kontrofertę' }));
		const priceInput = screen.getByLabelText(/proponowana cena/i);
		await user.clear(priceInput);
		await user.type(priceInput, '95');
		await user.click(screen.getByRole('button', { name: 'Wyślij ofertę' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/Nowa oferta #515/);
		});

		// Navigate to assignments from accepted offer
		await user.click(screen.getByRole('button', { name: /Przejdź do realizacji/i }));
		expect(onViewChange).toHaveBeenCalledWith('assignments');

		// Filter to empty & reset
		await user.selectOptions(screen.getByLabelText(/status oferty/i), 'CANCELLED');
		await waitFor(() => {
			expect(screen.getByText('Brak ofert o wybranym statusie.')).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: 'Pokaż wszystkie oferty' }));
		await waitFor(() => {
			expect(screen.getByText('Oferta #512 • Zlecenie #1024')).toBeInTheDocument();
		});
	});

	it('handles contractor offers negotiation, withdraw modal, and API errors', async () => {
		const user = userEvent.setup();
		const otherOffer: Offer = { ...submittedOffer, id: 520, priceMinor: 14000 };
		vi.mocked(offersApi.listMyOffers).mockResolvedValue({
			status: 200,
			data: { data: [submittedOffer, otherOffer] },
			headers: new Headers(),
		});
		vi.mocked(offersApi.getMyOffer)
			.mockRejectedValueOnce(new Error('Błąd sieci oferty'))
			.mockResolvedValueOnce({
				status: 200,
				data: submittedOffer,
				headers: new Headers(),
			});
		vi.mocked(serviceRequestsApi.getOpenServiceRequest)
			.mockResolvedValueOnce({
				status: 200,
				data: openListing,
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 404,
				data: { code: 'NOT_FOUND', message: 'Not found' },
				headers: new Headers(),
			})
			.mockRejectedValueOnce(new Error('Serwer niedostępny'))
			.mockResolvedValueOnce({
				status: 200,
				data: openListing,
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: openListing,
				headers: new Headers(),
			});
		vi.mocked(offersApi.withdrawOffer)
			.mockRejectedValueOnce(new Error('Nie udało się wycofać'))
			.mockResolvedValueOnce({
				status: 200,
				data: { ...submittedOffer, status: 'WITHDRAWN' },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { ...otherOffer, status: 'WITHDRAWN' },
				headers: new Headers(),
			});
		vi.mocked(offersApi.submitOffer).mockResolvedValueOnce({
			status: 201,
			data: { ...otherOffer, id: 525, priceMinor: 11000 },
			headers: new Headers(),
		});

		render(<ContractorPanel hasContractorRole activeView="offers" onViewChange={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByText('Oferta #512 • Zlecenie #1024')).toBeInTheDocument();
		});

		// Inspect error then success
		await user.click(screen.getAllByRole('button', { name: 'Szczegóły zlecenia' })[0]);
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});
		await user.click(screen.getAllByRole('button', { name: 'Szczegóły zlecenia' })[0]);
		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Zamknij podgląd' })).toBeInTheDocument();
		});

		// Withdraw modal cancel -> error -> confirm while selectedOfferDetail is open
		await user.click(screen.getAllByRole('button', { name: 'Wycofaj ofertę' })[0]);
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Wróć' })
		);
		await user.click(screen.getAllByRole('button', { name: 'Wycofaj ofertę' })[0]);
		await user.click(screen.getByRole('button', { name: 'Tak, wycofaj ofertę' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		await user.click(screen.getAllByRole('button', { name: 'Wycofaj ofertę' })[0]);
		await user.click(screen.getByRole('button', { name: 'Tak, wycofaj ofertę' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/Oferta #512 została wycofana/);
		});

		// Negotiate on active offer #520: 404, 500, then open modal & cancel, then submit counter-offer
		await user.click(screen.getByRole('button', { name: 'Negocjuj ofertę' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Zgłoszenie nie jest już otwarte/);
		});
		await user.click(screen.getByRole('button', { name: 'Negocjuj ofertę' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		await user.click(screen.getByRole('button', { name: 'Negocjuj ofertę' }));
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toBeInTheDocument();
		});
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Anuluj' })
		);

		await user.click(screen.getByRole('button', { name: 'Negocjuj ofertę' }));
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toBeInTheDocument();
		});
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', {
				name: 'Wycofaj obecną i wyślij nową ofertę',
			})
		);
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/Nowa oferta #525/);
		});
	});

	it('manages contractor assignments lifecycle (start, finish, cancel with validation, filter, and view complaint)', async () => {
		const user = userEvent.setup();
		vi.mocked(assignmentsApi.startMyAssignment).mockResolvedValueOnce({
			status: 200,
			data: {
				...activeAssignment,
				status: 'IN_PROGRESS',
				startedAt: '2030-12-01T10:05:00Z',
			},
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.finishMyAssignment).mockResolvedValueOnce({
			status: 200,
			data: {
				...activeAssignment,
				status: 'IN_PROGRESS',
				startedAt: '2030-12-01T10:05:00Z',
				finishedAt: '2030-12-01T11:30:00Z',
			},
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.cancelMyAssignment).mockResolvedValueOnce({
			status: 200,
			data: {
				...activeAssignment,
				status: 'CANCELLED',
				cancelReason: 'Nagła choroba',
			},
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.getMyAssignment).mockResolvedValueOnce({
			status: 200,
			data: {
				...activeAssignment,
				status: 'DISPUTED',
				startedAt: '2030-12-01T10:05:00Z',
				finishedAt: '2030-12-01T11:30:00Z',
				workDone: true,
				workDoneAt: '2030-12-01T12:00:00Z',
				qualityOk: false,
				qualityAt: '2030-12-02T09:00:00Z',
			},
			headers: new Headers(),
		});
		vi.mocked(complaintsApi.getMyAssignmentComplaint).mockResolvedValueOnce({
			status: 200,
			data: disputedComplaint,
			headers: new Headers(),
		});

		render(
			<ContractorPanel hasContractorRole activeView="assignments" onViewChange={vi.fn()} />
		);

		await waitFor(() => {
			expect(screen.getByText('0427')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Rozpocznij wizytę' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/została rozpoczęta/i);
		});

		await user.click(screen.getByRole('button', { name: 'Zakończ wizytę' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/linkiem do potwierdzenia/i);
		});

		// Inspect disputed details + complaint + linked accepted offer (with retry on initial offer error)
		vi.mocked(offersApi.getMyOffer)
			.mockRejectedValueOnce(new Error('Błąd oferty'))
			.mockResolvedValueOnce({
				status: 200,
				data: {
					...submittedOffer,
					status: 'ACCEPTED',
					decidedAt: '2026-11-28T11:50:00Z',
					decidedVia: 'APP',
				},
				headers: new Headers(),
			});
		await user.click(screen.getByRole('button', { name: 'Szczegóły' }));
		await waitFor(() => {
			expect(screen.getByText('Reklamacja #77')).toBeInTheDocument();
		});
		// Expanded inline in place — still only one card for Realizacja #900
		expect(screen.getAllByText('Realizacja #900 • Zlecenie #1024')).toHaveLength(1);
		const offerBox = screen.getByLabelText('Powiązana oferta');
		await waitFor(() => {
			expect(
				within(offerBox).getByRole('button', { name: 'Spróbuj ponownie' })
			).toBeInTheDocument();
		});
		await user.click(within(offerBox).getByRole('button', { name: 'Spróbuj ponownie' }));
		await waitFor(() => {
			expect(within(offerBox).getByText('Mam zapasowe uszczelki.')).toBeInTheDocument();
		});
		expect(within(offerBox).getByText('Zaakceptowana')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Zamknij szczegóły' }));
		expect(screen.getAllByText('Realizacja #900 • Zlecenie #1024')).toHaveLength(1);

		// Filter active assignments to WORK_CONFIRMED (empty), then reset
		await user.selectOptions(screen.getByLabelText(/status realizacji/i), 'WORK_CONFIRMED');
		expect(
			screen.getByText('Brak realizacji spełniających wybrane kryteria.')
		).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Pokaż wszystkie' }));

		// Cancel assignment with validation then valid reason
		await user.click(screen.getByRole('button', { name: 'Anuluj realizację' }));
		await user.click(screen.getByRole('button', { name: 'Potwierdź rezygnację' }));
		expect(screen.getByText('Podaj powód rezygnacji z realizacji.')).toBeInTheDocument();

		await user.type(screen.getByLabelText(/powód rezygnacji/i), 'Nagła choroba');
		await user.click(screen.getByRole('button', { name: 'Potwierdź rezygnację' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(/została anulowana/i);
		});
		expect(screen.getByText('Nie masz obecnie żadnych aktywnych realizacji.')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Przejdź do historii realizacji' })).toBeInTheDocument();
	});

	it('displays Historia realizacji with done statuses and filters by status, category, and date', async () => {
		const user = userEvent.setup();
		const completedAssignment: Assignment = {
			...activeAssignment,
			id: 950,
			status: 'COMPLETED',
			categoryId: 1,
			description: 'Naprawa spłuczki zakończona.',
			scheduledStart: '2030-11-10T10:00:00Z',
			workDone: true,
			workDoneAt: '2030-11-10T12:00:00Z',
			qualityOk: true,
			qualityAt: '2030-11-11T09:00:00Z',
			visitCode: undefined,
		};
		const cancelledAssignment: Assignment = {
			...activeAssignment,
			id: 951,
			status: 'CANCELLED',
			categoryId: 2,
			description: 'Montaż gniazdka odwołany.',
			scheduledStart: '2030-12-15T14:00:00Z',
			cancelledAt: '2030-12-14T10:00:00Z',
			cancelReason: 'Klient przełożył remont',
			client: undefined,
			visitCode: undefined,
		};

		vi.mocked(assignmentsApi.listMyAssignments).mockResolvedValue({
			status: 200,
			data: { data: [activeAssignment, completedAssignment, cancelledAssignment] },
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.getMyAssignment).mockResolvedValueOnce({
			status: 200,
			data: completedAssignment,
			headers: new Headers(),
		});

		const onViewChange = vi.fn();
		render(
			<ContractorPanel
				hasContractorRole
				activeView="history"
				onViewChange={onViewChange}
			/>
		);

		await waitFor(() => {
			expect(screen.getByText('Realizacja #950 • Zlecenie #1024')).toBeInTheDocument();
		});

		// Active assignment is hidden from Historia realizacji; both done statuses appear
		expect(screen.queryByText('Realizacja #900 • Zlecenie #1024')).not.toBeInTheDocument();
		expect(screen.getByText('Realizacja #951 • Zlecenie #1024')).toBeInTheDocument();
		expect(screen.getByText('Klient przełożył remont')).toBeInTheDocument();
		expect(screen.getByText('Bez uwag')).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Rozpocznij wizytę' })).not.toBeInTheDocument();

		// Status dropdown has Wszystkie statusy, Zakończona, Rozstrzygnięta po reklamacji, Anulowana only
		const statusSelect = screen.getByLabelText(/status realizacji/i);
		const optionLabels = within(statusSelect)
			.getAllByRole('option')
			.map((opt) => opt.textContent);
		expect(optionLabels).toEqual([
			'Wszystkie statusy',
			'Zakończona',
			'Rozstrzygnięta po reklamacji',
			'Anulowana',
		]);

		// Filter by Zakończona
		await user.selectOptions(statusSelect, 'COMPLETED');
		expect(screen.getByText('Realizacja #950 • Zlecenie #1024')).toBeInTheDocument();
		expect(screen.queryByText('Realizacja #951 • Zlecenie #1024')).not.toBeInTheDocument();

		// Filter by Anulowana
		await user.selectOptions(statusSelect, 'CANCELLED');
		expect(screen.queryByText('Realizacja #950 • Zlecenie #1024')).not.toBeInTheDocument();
		expect(screen.getByText('Realizacja #951 • Zlecenie #1024')).toBeInTheDocument();

		// Back to Wszystkie statusy + category filter + date range filter + clear filters
		await user.selectOptions(statusSelect, 'ALL');
		await user.selectOptions(screen.getByLabelText(/kategoria usługi/i), '1');
		expect(screen.getByText('Realizacja #950 • Zlecenie #1024')).toBeInTheDocument();
		expect(screen.queryByText('Realizacja #951 • Zlecenie #1024')).not.toBeInTheDocument();

		await user.type(screen.getByLabelText(/termin od/i), '2030-12-01');
		expect(
			screen.getByText('Brak realizacji spełniających wybrane kryteria.')
		).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));

		await user.type(screen.getByLabelText(/termin do/i), '2030-11-30');
		expect(screen.getByText('Realizacja #950 • Zlecenie #1024')).toBeInTheDocument();
		expect(screen.queryByText('Realizacja #951 • Zlecenie #1024')).not.toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));

		// Inspect completed assignment details — single card expands inline & linked offer stays reachable
		await user.click(screen.getAllByRole('button', { name: 'Szczegóły' })[0]);
		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Zamknij szczegóły' })).toBeInTheDocument();
		});
		expect(screen.getAllByText('Realizacja #950 • Zlecenie #1024')).toHaveLength(1);
		const historyOfferBox = screen.getByLabelText('Powiązana oferta');
		await waitFor(() => {
			expect(within(historyOfferBox).getByText('Mam zapasowe uszczelki.')).toBeInTheDocument();
		});
		expect(within(historyOfferBox).getByText('Zaakceptowana')).toBeInTheDocument();
		expect(within(historyOfferBox).getByText('Realizacja zakończona')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Zamknij szczegóły' }));
		expect(screen.getAllByText('Realizacja #950 • Zlecenie #1024')).toHaveLength(1);

		// Navigate back to Moje realizacje via header quick button
		await user.click(
			within(screen.getByRole('heading', { name: 'Historia realizacji' }).closest('.client-panel-header') as HTMLElement).getByRole('button', { name: 'Moje realizacje' })
		);
		expect(onViewChange).toHaveBeenCalledWith('assignments');
	});

	it('handles contractor assignments API errors and modal cancellation', async () => {
		const user = userEvent.setup();
		vi.mocked(assignmentsApi.listMyAssignments).mockResolvedValueOnce({
			status: 200,
			data: {
				data: [
					activeAssignment,
					{ ...activeAssignment, id: 901, status: 'IN_PROGRESS' },
				],
			},
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.getMyAssignment).mockRejectedValueOnce(
			new Error('Nie udało się pobrać realizacji')
		);
		vi.mocked(assignmentsApi.startMyAssignment).mockRejectedValueOnce(
			new Error('Błąd rozpoczęcia')
		);
		vi.mocked(assignmentsApi.finishMyAssignment).mockRejectedValueOnce(
			new Error('Błąd zakończenia')
		);
		vi.mocked(assignmentsApi.cancelMyAssignment).mockRejectedValueOnce(
			new Error('Błąd anulowania')
		);

		render(
			<ContractorPanel hasContractorRole activeView="assignments" onViewChange={vi.fn()} />
		);

		await waitFor(() => {
			expect(screen.getByText('Realizacja #900 • Zlecenie #1024')).toBeInTheDocument();
		});

		await user.click(screen.getAllByRole('button', { name: 'Szczegóły' })[0]);
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		await user.click(screen.getByRole('button', { name: 'Rozpocznij wizytę' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		await user.click(screen.getAllByRole('button', { name: 'Zakończ wizytę' })[0]);
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});

		await user.click(screen.getAllByRole('button', { name: 'Anuluj realizację' })[0]);
		await user.click(
			within(screen.getByRole('dialog')).getByRole('button', { name: 'Wróć' })
		);
		await user.click(screen.getAllByRole('button', { name: 'Anuluj realizację' })[0]);
		await user.type(screen.getByLabelText(/powód rezygnacji/i), 'Brak narzędzi');
		await user.click(screen.getByRole('button', { name: 'Potwierdź rezygnację' }));
		await waitFor(() => {
			expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
				/Nie udało się połączyć z serwerem/
			);
		});
	});

	it('updates contractor profile bio, categories, and districts, and handles errors', async () => {
		const user = userEvent.setup();
		vi.mocked(contractorsApi.updateMyContractorProfile)
			.mockResolvedValueOnce({
				status: 403,
				data: { code: 'CONTRACTOR_NOT_APPROVED', message: 'Brak uprawnień' },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: {
					...approvedProfile,
					bio: 'Hydraulik i elektryk',
					categoryIds: [1, 2],
					districtIds: [7, 8],
				},
				headers: new Headers(),
			});

		render(<ContractorPanel hasContractorRole activeView="profile" onViewChange={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByLabelText(/twój opis widoczny/i)).toBeInTheDocument();
		});

		const bioInput = screen.getByLabelText(/twój opis widoczny/i);
		// Toggle existing checked category & district off then back on, and validate > 2000 chars
		await user.click(screen.getByLabelText('Hydraulika'));
		await user.click(screen.getByLabelText('Hydraulika'));
		await user.click(screen.getByLabelText('Czechów Południowy'));
		await user.click(screen.getByLabelText('Czechów Południowy'));

		fireEvent.change(bioInput, { target: { value: 'a'.repeat(2001) } });
		await user.click(screen.getByRole('button', { name: 'Zapisz ustawienia profilu' }));
		expect(screen.getByRole('alert')).toHaveTextContent(
			'Opis usług może mieć maksymalnie 2000 znaków.'
		);

		await user.clear(bioInput);
		await user.type(bioInput, 'Hydraulik i elektryk');
		await user.click(screen.getByLabelText('Elektryka'));
		await user.click(screen.getByLabelText('Śródmieście'));

		// First submit triggers 403 error
		await user.click(screen.getByRole('button', { name: 'Zapisz ustawienia profilu' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent('Brak uprawnień');
		});

		// Second submit succeeds
		await user.click(screen.getByRole('button', { name: 'Zapisz ustawienia profilu' }));
		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(
				'Ustawienia profilu wykonawcy zostały zapisane.'
			);
		});
	});

	it('handles contractor application validation and submission error', async () => {
		const user = userEvent.setup();
		vi.mocked(contractorsApi.getMyContractorProfile).mockResolvedValue({
			status: 404,
			data: { code: 'NOT_FOUND', message: 'Not found' },
			headers: new Headers(),
		});
		vi.mocked(contractorsApi.submitContractorApplication).mockRejectedValueOnce(
			new Error('Nie udało się wysłać wniosku')
		);

		render(<ContractorPanel hasContractorRole={false} activeView="profile" onViewChange={vi.fn()} />);

		await waitFor(() => {
			expect(screen.getByLabelText(/opis doświadczenia/i)).toBeInTheDocument();
		});

		fireEvent.change(screen.getByLabelText(/opis doświadczenia/i), {
			target: { value: 'x'.repeat(2001) },
		});
		await user.click(screen.getByRole('button', { name: 'Złóż wniosek o status wykonawcy' }));
		expect(screen.getByRole('alert')).toHaveTextContent(/2000/);

		fireEvent.change(screen.getByLabelText(/opis doświadczenia/i), {
			target: { value: 'Solidny wykonawca' },
		});
		await user.click(screen.getByRole('button', { name: 'Złóż wniosek o status wykonawcy' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(/Nie udało się połączyć z serwerem/);
		});
	});
});
