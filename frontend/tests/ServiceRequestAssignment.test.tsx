import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as assignmentsApi from '@/api/generated/assignments';
import type { Assignment } from '@/api/generated/assignments-model';
import * as complaintsApi from '@/api/generated/complaints';
import type { Complaint } from '@/api/generated/complaints-model';
import * as offersApi from '@/api/generated/offers';
import type { Offer } from '@/api/generated/offers-model';
import { ServiceRequestAssignment } from '@/features/assignments/components/service-request-assignment';
import { renderWithProviders } from '@/testing/test-utils';

vi.mock('@/api/generated/assignments', () => ({
	getMyServiceRequestAssignment: vi.fn(),
	confirmWorkOnMyServiceRequest: vi.fn(),
	confirmQualityOnMyServiceRequest: vi.fn(),
	cancelMyServiceRequestAssignment: vi.fn(),
}));

vi.mock('@/api/generated/complaints', () => ({
	getMyServiceRequestComplaint: vi.fn(),
}));

vi.mock('@/api/generated/offers', () => ({
	getOfferForMyServiceRequest: vi.fn(),
}));

describe('ServiceRequestAssignment', () => {
	const assignedRecord: Assignment = {
		id: 7,
		status: 'ASSIGNED',
		serviceRequestId: 42,
		offerId: 11,
		categoryId: 1,
		description: 'Naprawa kranu w kuchni.',
		contractor: {
			id: 3,
			firstName: 'Czesław',
			lastName: 'Fachowiec',
			phone: '+48600000003',
		},
		scheduledStart: '2026-12-03T10:00:00Z',
		priceMinor: 12000,
		visitCode: '4821',
		createdAt: '2026-12-01T12:00:00Z',
	};

	const openComplaint: Complaint = {
		id: 19,
		assignmentId: 7,
		serviceRequestId: 42,
		contractorId: 3,
		status: 'OPEN',
		description: 'Kran nadal przecieka po wizycie.',
		openedAt: '2026-12-03T14:00:00Z',
	};

	const acceptedOffer: Offer = {
		id: 11,
		serviceRequestId: 42,
		contractor: { id: 3, firstName: 'Czesław', lastName: 'Fachowiec' },
		priceMinor: 12000,
		proposedStart: '2026-12-03T10:00:00Z',
		estimatedDurationMinutes: 60,
		message: 'Przyjadę z kompletem narzędzi.',
		status: 'ACCEPTED',
		submittedAt: '2026-12-01T11:00:00Z',
		decidedAt: '2026-12-01T12:00:00Z',
		decidedVia: 'APP',
	};

	beforeEach(() => {
		vi.clearAllMocks();
		document.cookie = 'XSRF-TOKEN=test-xsrf-token; path=/';
		vi.mocked(assignmentsApi.getMyServiceRequestAssignment).mockResolvedValue({
			status: 200,
			data: assignedRecord,
			headers: new Headers(),
		});
		vi.mocked(complaintsApi.getMyServiceRequestComplaint).mockResolvedValue({
			status: 200,
			data: openComplaint,
			headers: new Headers(),
		});
		vi.mocked(offersApi.getOfferForMyServiceRequest).mockResolvedValue({
			status: 200,
			data: acceptedOffer,
			headers: new Headers(),
		});
	});

	it('displays active assignment with contractor phone, price, and 4-digit visit code', async () => {
		renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={vi.fn()}
			/>
		);

		expect(screen.getByText('Ładowanie informacji o realizacji...')).toBeInTheDocument();

		await waitFor(() => {
			expect(screen.getByText('Czesław Fachowiec')).toBeInTheDocument();
		});

		expect(screen.getByText('Oczekuje na wizytę')).toBeInTheDocument();
		expect(screen.getByText('4 8 2 1')).toBeInTheDocument();
		expect(screen.getByRole('link', { name: '+48600000003' })).toHaveAttribute(
			'href',
			'tel:+48600000003'
		);
		expect(screen.getAllByText('120 zł').length).toBeGreaterThan(0);
		expect(screen.getByText('Zaakceptowana oferta #11')).toBeInTheDocument();
		await waitFor(() => {
			expect(screen.getByText('Przyjadę z kompletem narzędzi.')).toBeInTheDocument();
		});
		expect(offersApi.getOfferForMyServiceRequest).toHaveBeenCalledWith(42, 11);
		expect(
			screen.getByRole('button', { name: 'Tak, praca została wykonana' })
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Nie, praca nie została wykonana' })
		).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Anuluj realizację' })).toBeInTheDocument();
	});

	it('completes P1 positive -> P2 positive lifecycle via confirmation modals', async () => {
		const user = userEvent.setup();
		const onAssignmentChanged = vi.fn();

		vi.mocked(assignmentsApi.confirmWorkOnMyServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: {
				...assignedRecord,
				status: 'WORK_CONFIRMED',
				startedAt: '2026-12-03T10:05:00Z',
				finishedAt: '2026-12-03T11:15:00Z',
				workDone: true,
				workDoneAt: '2026-12-03T11:30:00Z',
			},
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.confirmQualityOnMyServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: {
				...assignedRecord,
				status: 'COMPLETED',
				workDone: true,
				workDoneAt: '2026-12-03T11:30:00Z',
				qualityOk: true,
				qualityAt: '2026-12-03T12:00:00Z',
			},
			headers: new Headers(),
		});

		renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={onAssignmentChanged}
			/>
		);

		await waitFor(() => {
			expect(
				screen.getByRole('button', { name: 'Tak, praca została wykonana' })
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Tak, praca została wykonana' }));
		expect(screen.getByText('Potwierdzić wykonanie pracy?')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));

		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(
				'Dziękujemy! Praca została potwierdzona — teraz możesz ocenić jej jakość.'
			);
		});
		expect(assignmentsApi.confirmWorkOnMyServiceRequest).toHaveBeenCalledWith(
			42,
			{ workDone: true },
			{ headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' } }
		);
		expect(screen.getByText(/Tak, praca wykonana/)).toBeInTheDocument();
		expect(screen.queryByText('4 8 2 1')).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Anuluj realizację' })).not.toBeInTheDocument();

		await user.click(
			screen.getByRole('button', { name: 'Wszystko w porządku — zakończ zlecenie' })
		);
		expect(screen.getByText('Zakończyć zlecenie bez uwag?')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Potwierdź i zakończ' }));

		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(
				'Dziękujemy za ocenę! Zlecenie zostało zakończone.'
			);
		});
		expect(assignmentsApi.confirmQualityOnMyServiceRequest).toHaveBeenCalledWith(
			42,
			{ qualityOk: true },
			{ headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' } }
		);
		expect(screen.getByText(/Bez uwag/)).toBeInTheDocument();
		expect(onAssignmentChanged).toHaveBeenCalledTimes(2);
	});

	it('handles negative P1 (workDone = false)', async () => {
		const user = userEvent.setup();
		const onAssignmentChanged = vi.fn();
		document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
		vi.mocked(assignmentsApi.confirmWorkOnMyServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: {
				...assignedRecord,
				status: 'UNDER_REVIEW',
				workDone: false,
				workDoneAt: '2026-12-03T11:30:00Z',
			},
			headers: new Headers(),
		});

		renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={onAssignmentChanged}
			/>
		);

		await waitFor(() => {
			expect(
				screen.getByRole('button', { name: 'Nie, praca nie została wykonana' })
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Nie, praca nie została wykonana' }));
		await user.click(screen.getByRole('button', { name: 'Potwierdź zgłoszenie' }));

		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(
				'Zgłoszenie zostało zapisane i przekazane do weryfikacji konsultanta.'
			);
		});
		expect(assignmentsApi.confirmWorkOnMyServiceRequest).toHaveBeenCalledWith(
			42,
			{ workDone: false },
			{ headers: {} }
		);
		expect(screen.getByText(/Nie, zgłoszono do weryfikacji/)).toBeInTheDocument();
		expect(onAssignmentChanged).toHaveBeenCalledTimes(1);
	});

	it('validates complaint description on negative P2, opens complaint, and displays closed decision', async () => {
		const user = userEvent.setup();
		vi.mocked(assignmentsApi.getMyServiceRequestAssignment).mockResolvedValueOnce({
			status: 200,
			data: { ...assignedRecord, status: 'WORK_CONFIRMED', workDone: true },
			headers: new Headers(),
		});
		vi.mocked(assignmentsApi.confirmQualityOnMyServiceRequest).mockResolvedValueOnce({
			status: 200,
			data: {
				...assignedRecord,
				status: 'DISPUTED',
				workDone: true,
				workDoneAt: '2026-12-03T11:30:00Z',
				qualityOk: false,
				qualityAt: '2026-12-03T14:00:00Z',
			},
			headers: new Headers(),
		});
		vi.mocked(complaintsApi.getMyServiceRequestComplaint).mockResolvedValueOnce({
			status: 200,
			data: {
				...openComplaint,
				status: 'CLOSED',
				decision: 'UPHELD',
				decisionNote: 'Wykonawca wróci na bezpłatną poprawkę.',
				closedAt: '2026-12-04T10:00:00Z',
			},
			headers: new Headers(),
		});

		renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Zgłoś reklamację' })).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Zgłoś reklamację' }));
		await user.click(screen.getByRole('button', { name: 'Wyślij reklamację' }));
		expect(
			screen.getByText('Opisz problem, abyśmy mogli otworzyć reklamację.')
		).toBeInTheDocument();

		const descInput = screen.getByLabelText(/opis problemu/i);
		await user.click(descInput);
		await user.paste('x'.repeat(2001));
		await user.click(screen.getByRole('button', { name: 'Wyślij reklamację' }));
		expect(
			screen.getByText('Opis reklamacji może mieć maksymalnie 2000 znaków.')
		).toBeInTheDocument();

		await user.clear(descInput);
		await user.type(descInput, 'Kran nadal przecieka po wizycie.');
		await user.click(screen.getByRole('button', { name: 'Wyślij reklamację' }));

		await waitFor(() => {
			expect(screen.getByText('Reklamacja #19')).toBeInTheDocument();
		});
		expect(assignmentsApi.confirmQualityOnMyServiceRequest).toHaveBeenCalledWith(
			42,
			{ qualityOk: false, complaintDescription: 'Kran nadal przecieka po wizycie.' },
			{ headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' } }
		);
		expect(screen.getByText('Kran nadal przecieka po wizycie.')).toBeInTheDocument();
		expect(screen.getByText('Reklamacja uznana')).toBeInTheDocument();
		expect(screen.getByText('Wykonawca wróci na bezpłatną poprawkę.')).toBeInTheDocument();
	});

	it('validates cancel reason, cancels assignment, and handles API errors', async () => {
		const user = userEvent.setup();
		const onAssignmentChanged = vi.fn();

		renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={onAssignmentChanged}
			/>
		);

		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Anuluj realizację' })).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Anuluj realizację' }));
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		expect(screen.getByText('Podaj powód anulowania realizacji.')).toBeInTheDocument();

		const reasonInput = screen.getByLabelText(/powód anulowania realizacji/i);
		await user.click(reasonInput);
		await user.paste('r'.repeat(1001));
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		expect(
			screen.getByText('Powód anulowania może mieć maksymalnie 1000 znaków.')
		).toBeInTheDocument();

		await user.clear(reasonInput);
		await user.type(reasonInput, 'Zmiana terminu');

		vi.mocked(assignmentsApi.cancelMyServiceRequestAssignment).mockResolvedValueOnce({
			status: 422,
			data: {
				code: 'VALIDATION_FAILED',
				message: 'Błąd walidacji',
				errors: [{ field: 'reason', message: 'Nieprawidłowy powód.' }],
			},
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(screen.getByText('Nieprawidłowy powód.')).toBeInTheDocument();
		});

		vi.mocked(assignmentsApi.cancelMyServiceRequestAssignment).mockResolvedValueOnce({
			status: 409,
			data: { code: 'ASSIGNMENT_STATE_CONFLICT', message: 'Nie można anulować po P1.' },
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(screen.getByText('Nie można anulować po P1.')).toBeInTheDocument();
		});

		vi.mocked(assignmentsApi.cancelMyServiceRequestAssignment).mockResolvedValueOnce({
			status: 400,
			data: {} as never,
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(screen.getByText('Nie udało się wykonać tej operacji.')).toBeInTheDocument();
		});

		vi.mocked(assignmentsApi.cancelMyServiceRequestAssignment).mockResolvedValueOnce({
			status: 500,
			data: {},
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof assignmentsApi.cancelMyServiceRequestAssignment>>);
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		vi.mocked(assignmentsApi.cancelMyServiceRequestAssignment).mockRejectedValueOnce(
			new TypeError('Failed to fetch')
		);
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		vi.mocked(assignmentsApi.cancelMyServiceRequestAssignment).mockResolvedValueOnce({
			status: 200,
			data: { ...assignedRecord, status: 'CANCELLED', cancelReason: 'Zmiana terminu' },
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Potwierdź anulowanie' }));

		await waitFor(() => {
			expect(onAssignmentChanged).toHaveBeenCalledTimes(1);
		});
		expect(assignmentsApi.cancelMyServiceRequestAssignment).toHaveBeenLastCalledWith(
			42,
			{ reason: 'Zmiana terminu' },
			{ headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' } }
		);
	});

	it('handles 404, assignment load errors with retry, and complaint load errors with retry', async () => {
		const user = userEvent.setup();
		vi.mocked(assignmentsApi.getMyServiceRequestAssignment).mockResolvedValueOnce({
			status: 404,
			data: { code: 'NOT_FOUND', message: 'Brak' },
			headers: new Headers(),
		});

		const { unmount } = renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.queryByText('Realizacja zlecenia')).not.toBeInTheDocument();
		});
		unmount();

		vi.mocked(assignmentsApi.getMyServiceRequestAssignment)
			.mockResolvedValueOnce({
				status: 401,
				data: { code: 'UNAUTHENTICATED', message: 'Brak sesji' },
				headers: new Headers(),
			})
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
			.mockResolvedValueOnce({
				status: 200,
				data: { ...assignedRecord, status: 'DISPUTED' },
				headers: new Headers(),
			});
		vi.mocked(complaintsApi.getMyServiceRequestComplaint)
			.mockResolvedValueOnce({
				status: 500,
				data: {},
				headers: new Headers(),
			} as unknown as Awaited<ReturnType<typeof complaintsApi.getMyServiceRequestComplaint>>)
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
			.mockResolvedValueOnce({
				status: 200,
				data: openComplaint,
				headers: new Headers(),
			});

		renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(
				'Nie udało się pobrać szczegółów realizacji. Spróbuj ponownie.'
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
			expect(screen.getByRole('alert')).toHaveTextContent(
				'Nie udało się pobrać szczegółów reklamacji. Spróbuj ponownie.'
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
			expect(screen.getByText('Reklamacja #19')).toBeInTheDocument();
		});
	});

	it('closes action modal when clicking Wróć', async () => {
		const user = userEvent.setup();
		renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Anuluj realizację' })).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Anuluj realizację' }));
		expect(screen.getByRole('dialog')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Wróć' }));
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('hides cancel button and shows info note once visit is IN_PROGRESS or finished', async () => {
		vi.mocked(assignmentsApi.getMyServiceRequestAssignment).mockResolvedValueOnce({
			status: 200,
			data: {
				...assignedRecord,
				status: 'IN_PROGRESS',
				startedAt: '2026-12-03T10:05:00Z',
			},
			headers: new Headers(),
		});

		const { unmount } = renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByText('W trakcie realizacji')).toBeInTheDocument();
		});
		expect(screen.queryByRole('button', { name: 'Anuluj realizację' })).not.toBeInTheDocument();
		expect(
			screen.getByText(/samodzielne anulowanie realizacji nie jest już dostępne/i)
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Tak, praca została wykonana' })
		).toBeInTheDocument();

		unmount();

		vi.mocked(assignmentsApi.getMyServiceRequestAssignment).mockResolvedValueOnce({
			status: 200,
			data: {
				...assignedRecord,
				status: 'ASSIGNED',
				finishedAt: '2026-12-03T11:15:00Z',
			},
			headers: new Headers(),
		});

		renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(
				screen.getByText(/samodzielne anulowanie realizacji nie jest już dostępne/i)
			).toBeInTheDocument();
		});
		expect(screen.queryByRole('button', { name: 'Anuluj realizację' })).not.toBeInTheDocument();
	});

	it('handles accepted offer 404 and load error with retry', async () => {
		const user = userEvent.setup();
		vi.mocked(offersApi.getOfferForMyServiceRequest)
			.mockResolvedValueOnce({
				status: 404,
				data: { code: 'NOT_FOUND', message: 'Brak oferty' },
				headers: new Headers(),
			})
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
			.mockResolvedValueOnce({
				status: 200,
				data: acceptedOffer,
				headers: new Headers(),
			});

		const { rerender } = renderWithProviders(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={0}
				onAssignmentChanged={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByText('Czesław Fachowiec')).toBeInTheDocument();
		});
		await waitFor(() => {
			expect(screen.queryByText('Zaakceptowana oferta #11')).not.toBeInTheDocument();
		});

		rerender(
			<ServiceRequestAssignment
				serviceRequestId={42}
				reloadKey={1}
				onAssignmentChanged={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(
				'Nie udało się połączyć z serwerem. Spróbuj ponownie.'
			);
		});

		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
		await waitFor(() => {
			expect(screen.getByText('Przyjadę z kompletem narzędzi.')).toBeInTheDocument();
		});
	});
});
