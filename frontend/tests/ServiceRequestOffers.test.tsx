import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ServiceRequestOffers from '../src/components/panels/ServiceRequestOffers';
import * as offersApi from '../src/api/generated/offers';
import * as csrf from '../src/api/csrf';
import type { Offer } from '../src/api/generated/offers-model';

vi.mock('../src/api/generated/offers', () => ({
	listOffersForMyServiceRequest: vi.fn(),
	getOfferForMyServiceRequest: vi.fn(),
	acceptOffer: vi.fn(),
	rejectOffer: vi.fn(),
}));

describe('ServiceRequestOffers', () => {
	const submittedOffer1: Offer = {
		id: 11,
		serviceRequestId: 42,
		contractor: { id: 3, firstName: 'Marek', lastName: 'Majster' },
		priceMinor: 12000,
		proposedStart: '2026-12-03T10:00:00Z',
		estimatedDurationMinutes: 90,
		message: 'Mam części zamienne ze sobą.',
		status: 'SUBMITTED',
		submittedAt: '2026-12-01T11:00:00Z',
	};

	const submittedOffer2: Offer = {
		id: 12,
		serviceRequestId: 42,
		contractor: { id: 4, firstName: 'Tomasz', lastName: 'Fachowiec' },
		priceMinor: 14550,
		proposedStart: '2026-12-04T09:00:00Z',
		estimatedDurationMinutes: 45,
		status: 'SUBMITTED',
		submittedAt: '2026-12-01T11:30:00Z',
	};

	const withdrawnOffer: Offer = {
		id: 13,
		serviceRequestId: 42,
		contractor: { id: 5, firstName: 'Piotr', lastName: 'Złotarączka' },
		priceMinor: 10000,
		proposedStart: '2026-12-05T12:00:00Z',
		estimatedDurationMinutes: 120,
		status: 'WITHDRAWN',
		submittedAt: '2026-12-01T10:00:00Z',
	};

	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(csrf, 'getCsrfToken').mockReturnValue('test-xsrf-token');
		vi.mocked(offersApi.listOffersForMyServiceRequest).mockResolvedValue({
			status: 200,
			data: { data: [withdrawnOffer, submittedOffer1, submittedOffer2] },
			headers: new Headers(),
		});
	});

	it('loads and displays contractor offers sorted with pending offers on top', async () => {
		render(
			<ServiceRequestOffers
				serviceRequestId={42}
				serviceRequestStatus="PRICED"
				reloadKey={0}
				onOfferAccepted={vi.fn()}
			/>
		);

		expect(screen.getByText('Ładowanie ofert wykonawców...')).toBeInTheDocument();

		await waitFor(() => {
			expect(screen.getByText('Marek Majster')).toBeInTheDocument();
		});

		const offerItems = screen.getAllByRole('listitem');
		expect(offerItems[0]).toHaveTextContent('Marek Majster');
		expect(offerItems[1]).toHaveTextContent('Tomasz Fachowiec');
		expect(offerItems[2]).toHaveTextContent('Piotr Złotarączka');

		expect(screen.getByText('120 zł')).toBeInTheDocument();
		expect(screen.getByText('1 godz. 30 min')).toBeInTheDocument();
		expect(screen.getByText('Mam części zamienne ze sobą.')).toBeInTheDocument();

		expect(screen.getByText('Tomasz Fachowiec')).toBeInTheDocument();
		expect(screen.getByText('145,50 zł')).toBeInTheDocument();
		expect(screen.getByText('45 min')).toBeInTheDocument();

		expect(screen.getByText('Piotr Złotarączka')).toBeInTheDocument();
		expect(screen.getByText('2 godz.')).toBeInTheDocument();
		expect(screen.getByText('Wycofana przez wykonawcę')).toBeInTheDocument();

		expect(screen.getAllByRole('button', { name: 'Zaakceptuj ofertę' })).toHaveLength(2);
		expect(screen.getAllByRole('button', { name: 'Odrzuć' })).toHaveLength(2);
	});

	it('accepts an offer via confirmation modal, marks other submitted offers rejected, and calls onOfferAccepted', async () => {
		const user = userEvent.setup();
		const onOfferAccepted = vi.fn();
		vi.mocked(offersApi.acceptOffer).mockResolvedValueOnce({
			status: 200,
			data: { ...submittedOffer1, status: 'ACCEPTED', decidedVia: 'APP' },
			headers: new Headers(),
		});

		render(
			<ServiceRequestOffers
				serviceRequestId={42}
				serviceRequestStatus="PRICED"
				reloadKey={0}
				onOfferAccepted={onOfferAccepted}
			/>
		);

		await waitFor(() => {
			expect(screen.getByText('Marek Majster')).toBeInTheDocument();
		});

		await user.click(screen.getAllByRole('button', { name: 'Zaakceptuj ofertę' })[0]);
		expect(screen.getByRole('dialog')).toBeInTheDocument();
		expect(screen.getByText('Zaakceptować ofertę od Marek Majster?')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Potwierdź wybór oferty' }));

		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent(
				'Oferta została zaakceptowana! Zlecenie przeszło do etapu realizacji.'
			);
		});

		expect(offersApi.acceptOffer).toHaveBeenCalledWith(42, 11, {
			headers: { 'X-XSRF-TOKEN': 'test-xsrf-token' },
		});
		expect(onOfferAccepted).toHaveBeenCalledTimes(1);
		expect(screen.getByText('Zaakceptowana')).toBeInTheDocument();
		expect(screen.getByText('Odrzucona')).toBeInTheDocument();
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('rejects an offer via confirmation modal without calling onOfferAccepted', async () => {
		const user = userEvent.setup();
		const onOfferAccepted = vi.fn();
		vi.spyOn(csrf, 'getCsrfToken').mockReturnValue(null);
		vi.mocked(offersApi.rejectOffer).mockResolvedValueOnce({
			status: 200,
			data: { ...submittedOffer1, status: 'REJECTED', decidedVia: 'APP' },
			headers: new Headers(),
		});

		render(
			<ServiceRequestOffers
				serviceRequestId={42}
				serviceRequestStatus="PRICED"
				reloadKey={0}
				onOfferAccepted={onOfferAccepted}
			/>
		);

		await waitFor(() => {
			expect(screen.getByText('Marek Majster')).toBeInTheDocument();
		});

		await user.click(screen.getAllByRole('button', { name: 'Odrzuć' })[0]);
		expect(screen.getByText('Odrzucić ofertę od Marek Majster?')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Potwierdź odrzucenie' }));

		await waitFor(() => {
			expect(screen.getByRole('status')).toHaveTextContent('Oferta została odrzucona.');
		});
		expect(offersApi.rejectOffer).toHaveBeenCalledWith(42, 11, { headers: {} });
		expect(onOfferAccepted).not.toHaveBeenCalled();
		expect(screen.getByText('Odrzucona')).toBeInTheDocument();
		expect(screen.getAllByRole('button', { name: 'Zaakceptuj ofertę' })).toHaveLength(1);
	});

	it('hides action buttons when service request is no longer open and shows empty states', async () => {
		vi.mocked(offersApi.listOffersForMyServiceRequest)
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [{ ...submittedOffer1, status: 'ACCEPTED' }] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [] },
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [] },
				headers: new Headers(),
			});

		const { rerender } = render(
			<ServiceRequestOffers
				serviceRequestId={42}
				serviceRequestStatus="ACCEPTED"
				reloadKey={0}
				onOfferAccepted={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByText('Zaakceptowana')).toBeInTheDocument();
		});
		expect(screen.queryByRole('button', { name: 'Zaakceptuj ofertę' })).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Odrzuć' })).not.toBeInTheDocument();

		rerender(
			<ServiceRequestOffers
				serviceRequestId={42}
				serviceRequestStatus="PRICED"
				reloadKey={1}
				onOfferAccepted={vi.fn()}
			/>
		);
		await waitFor(() => {
			expect(screen.getByText(/Brak jeszcze ofert wykonawców/i)).toBeInTheDocument();
		});

		rerender(
			<ServiceRequestOffers
				serviceRequestId={42}
				serviceRequestStatus="CANCELLED"
				reloadKey={2}
				onOfferAccepted={vi.fn()}
			/>
		);
		await waitFor(() => {
			expect(screen.getByText('Brak ofert dla tego zlecenia.')).toBeInTheDocument();
		});
	});

	it('handles loading errors and retries on click', async () => {
		const user = userEvent.setup();
		vi.mocked(offersApi.listOffersForMyServiceRequest)
			.mockResolvedValueOnce({
				status: 404,
				data: { code: 'NOT_FOUND', message: 'Brak' },
				headers: new Headers(),
			})
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
			.mockResolvedValueOnce({
				status: 200,
				data: { data: [submittedOffer1] },
				headers: new Headers(),
			});

		render(
			<ServiceRequestOffers
				serviceRequestId={42}
				serviceRequestStatus="PRICED"
				reloadKey={0}
				onOfferAccepted={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent(
				'Nie udało się pobrać ofert wykonawców. Spróbuj ponownie.'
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
			expect(screen.getByText('Marek Majster')).toBeInTheDocument();
		});
	});

	it('handles accept and reject API errors (409, fallback, 500, network) and modal cancel', async () => {
		const user = userEvent.setup();
		render(
			<ServiceRequestOffers
				serviceRequestId={42}
				serviceRequestStatus="PRICED"
				reloadKey={0}
				onOfferAccepted={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByText('Marek Majster')).toBeInTheDocument();
		});

		await user.click(screen.getAllByRole('button', { name: 'Zaakceptuj ofertę' })[0]);

		vi.mocked(offersApi.acceptOffer).mockResolvedValueOnce({
			status: 409,
			data: { code: 'OFFER_NOT_SUBMITTED', message: 'Oferta nie jest już aktualna.' },
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Potwierdź wybór oferty' }));
		await waitFor(() => {
			expect(screen.getByText('Oferta nie jest już aktualna.')).toBeInTheDocument();
		});

		vi.mocked(offersApi.acceptOffer).mockResolvedValueOnce({
			status: 400,
			data: {} as never,
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Potwierdź wybór oferty' }));
		await waitFor(() => {
			expect(screen.getByText('Nie udało się zaakceptować oferty.')).toBeInTheDocument();
		});

		vi.mocked(offersApi.acceptOffer).mockResolvedValueOnce({
			status: 500,
			data: {},
			headers: new Headers(),
		} as unknown as Awaited<ReturnType<typeof offersApi.acceptOffer>>);
		await user.click(screen.getByRole('button', { name: 'Potwierdź wybór oferty' }));
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Wróć' }));
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		await user.click(screen.getAllByRole('button', { name: 'Odrzuć' })[0]);

		vi.mocked(offersApi.rejectOffer).mockResolvedValueOnce({
			status: 400,
			data: {} as never,
			headers: new Headers(),
		});
		await user.click(screen.getByRole('button', { name: 'Potwierdź odrzucenie' }));
		await waitFor(() => {
			expect(screen.getByText('Nie udało się odrzucić oferty.')).toBeInTheDocument();
		});

		vi.mocked(offersApi.rejectOffer).mockRejectedValueOnce(new TypeError('Failed to fetch'));
		await user.click(screen.getByRole('button', { name: 'Potwierdź odrzucenie' }));
		await waitFor(() => {
			expect(
				screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
			).toBeInTheDocument();
		});
	});

	it('inspects a single offer via getOfferForMyServiceRequest, refreshes, and handles errors', async () => {
		const user = userEvent.setup();
		const detailedOffer: Offer = {
			...submittedOffer1,
			decidedAt: '2026-12-01T12:00:00Z',
			decidedVia: 'APP',
		};
		vi.mocked(offersApi.getOfferForMyServiceRequest)
			.mockResolvedValueOnce({
				status: 200,
				data: detailedOffer,
				headers: new Headers(),
			})
			.mockResolvedValueOnce({
				status: 404,
				data: { code: 'NOT_FOUND', message: 'Nie znaleziono oferty.' },
				headers: new Headers(),
			});

		render(
			<ServiceRequestOffers
				serviceRequestId={42}
				serviceRequestStatus="PRICED"
				reloadKey={0}
				onOfferAccepted={vi.fn()}
			/>
		);

		await waitFor(() => {
			expect(screen.getByText('Marek Majster')).toBeInTheDocument();
		});

		await user.click(screen.getAllByRole('button', { name: 'Szczegóły oferty' })[0]);

		await waitFor(() => {
			expect(screen.getByRole('region', { name: 'Szczegóły oferty #11' })).toBeInTheDocument();
		});
		expect(offersApi.getOfferForMyServiceRequest).toHaveBeenCalledWith(42, 11);
		expect(screen.getByText('#3')).toBeInTheDocument();
		expect(screen.getAllByText(/Aplikacja/).length).toBeGreaterThan(0);

		await user.click(screen.getByRole('button', { name: 'Odśwież ofertę' }));
		await waitFor(() => {
			expect(screen.getByRole('alert')).toHaveTextContent('Nie znaleziono oferty.');
		});

		await user.click(screen.getByRole('button', { name: 'Zamknij podgląd' }));
		expect(
			screen.queryByRole('region', { name: 'Szczegóły oferty #11' })
		).not.toBeInTheDocument();
	});
});
