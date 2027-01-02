import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ConfirmCaregiverLinkView } from '@/features/access-links/components/confirm-caregiver-link-view';
import { ConfirmQualityLinkView } from '@/features/access-links/components/confirm-quality-link-view';
import { ConfirmWorkLinkView } from '@/features/access-links/components/confirm-work-link-view';
import { ReviewOffersLinkView } from '@/features/access-links/components/review-offers-link-view';
import { TrackRequestLinkView } from '@/features/access-links/components/track-request-link-view';
import * as serviceRequestsApi from '@/api/generated/service-requests';
import * as offersApi from '@/api/generated/offers';
import * as assignmentsApi from '@/api/generated/assignments';
import * as caregiversApi from '@/api/generated/caregivers';
import * as consentsApi from '@/api/generated/consents';
import * as dictionariesApi from '@/api/generated/dictionaries';
import { renderWithProviders } from '@/testing/test-utils';

vi.mock('@/api/generated/service-requests', () => ({
	getLinkServiceRequest: vi.fn(),
}));

vi.mock('@/api/generated/offers', () => ({
	listLinkOffers: vi.fn(),
	acceptLinkOffer: vi.fn(),
	rejectLinkOffer: vi.fn(),
}));

vi.mock('@/api/generated/assignments', () => ({
	getLinkAssignment: vi.fn(),
	confirmWorkThroughLink: vi.fn(),
	confirmQualityThroughLink: vi.fn(),
}));

vi.mock('@/api/generated/caregivers', () => ({
	getLinkCaregiverInvitation: vi.fn(),
	acceptCaregiverLinkThroughLink: vi.fn(),
	rejectCaregiverLinkThroughLink: vi.fn(),
}));

vi.mock('@/api/generated/consents', () => ({
	getConsentPolicy: vi.fn(),
}));

vi.mock('@/api/generated/dictionaries', () => ({
	listServiceCategories: vi.fn(),
}));

describe('SMS Access Link Views', () => {
	const token = 'wuW_uj5165Kd8sKJp0a7ssgrBBgUDq3NmmG_YEJqwk8';
	const mockCategories = [
		{ id: 1, name: 'Hydraulik' },
		{ id: 2, name: 'Elektryk' },
	];

	const mockAssignment = {
		id: 50,
		status: 'IN_PROGRESS' as const,
		categoryId: 1,
		contractor: { firstName: 'Czesław' },
		scheduledStart: '2026-12-03T10:00:00Z',
		priceMinor: 12000,
		finishedAt: '2026-12-03T11:30:00Z',
	};

	beforeEach(() => {
		vi.clearAllMocks();
		document.cookie = 'XSRF-TOKEN=link-xsrf-token; path=/';
		vi.mocked(dictionariesApi.listServiceCategories).mockResolvedValue({
			status: 200,
			data: { data: mockCategories },
			headers: new Headers(),
		});
		vi.mocked(consentsApi.getConsentPolicy).mockResolvedValue({
			status: 200,
			data: {
				policyVersion: '1.0',
				effectiveFrom: '2026-01-01',
				dataProcessingClause:
					'Wyrażam zgodę na przetwarzanie moich danych osobowych przez DrobnaPomoc.',
				caregiverRepresentationClause:
					'Wyrażam zgodę na reprezentowanie mnie przez wskazanego opiekuna w systemie DrobnaPomoc, w tym składanie i obsługę zleceń w moim imieniu.',
			},
			headers: new Headers(),
		});
	});

	describe('TrackRequestLinkView', () => {
		it('renders request status, stepper, and assignment details', async () => {
			vi.mocked(serviceRequestsApi.getLinkServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: {
					id: 1024,
					status: 'IN_PROGRESS',
					categoryId: 1,
					description: 'Naprawa cieknącego kranu w kuchni.',
					preferredFrom: '2026-12-03T09:00:00Z',
					preferredTo: '2026-12-03T15:00:00Z',
					createdAt: '2026-12-01T12:00:00Z',
				},
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.getLinkAssignment).mockResolvedValueOnce({
				status: 200,
				data: mockAssignment,
				headers: new Headers(),
			});

			renderWithProviders(<TrackRequestLinkView token={token} onLinkExpired={vi.fn()} />);

			await waitFor(() => {
				expect(screen.getByText('Hydraulik')).toBeInTheDocument();
			});
			expect(screen.getByText('Zlecenie #1024')).toBeInTheDocument();
			expect(screen.getByText('Naprawa cieknącego kranu w kuchni.')).toBeInTheDocument();
			expect(screen.getByText('Czesław')).toBeInTheDocument();
			expect(screen.getByText('120 zł')).toBeInTheDocument();
		});

		it('handles missing assignment (404), load error with retry, and 410 expiration', async () => {
			const user = userEvent.setup();
			const onLinkExpired = vi.fn();

			vi.mocked(serviceRequestsApi.getLinkServiceRequest)
				.mockRejectedValueOnce(new TypeError('Failed to fetch'))
				.mockResolvedValueOnce({
					status: 200,
					data: {
						id: 1024,
						status: 'NEW',
						categoryId: 99,
						description: 'Nowe zlecenie bez przypisania.',
						createdAt: '2026-12-01T12:00:00Z',
					},
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 410,
					data: { code: 'LINK_EXPIRED', message: 'Wygasł' },
					headers: new Headers(),
				});
			vi.mocked(assignmentsApi.getLinkAssignment).mockResolvedValue({
				status: 404,
				data: { code: 'NOT_FOUND', message: 'Brak' },
				headers: new Headers(),
			});

			renderWithProviders(<TrackRequestLinkView token={token} onLinkExpired={onLinkExpired} />);

			await waitFor(() => {
				expect(screen.getByText('Nie udało się wczytać zlecenia')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

			await waitFor(() => {
				expect(screen.getByText('Kategoria #99')).toBeInTheDocument();
			});
			expect(screen.queryByText('Szczegóły wizyty')).not.toBeInTheDocument();

			await user.click(screen.getByRole('button', { name: 'Odśwież status' }));
			await waitFor(() => {
				expect(onLinkExpired).toHaveBeenCalledTimes(1);
			});
		});
	});

	describe('ReviewOffersLinkView', () => {
		const offerOne = {
			id: 11,
			contractor: { firstName: 'Czesław' },
			priceMinor: 12000,
			proposedStart: '2026-12-03T10:00:00Z',
			estimatedDurationMinutes: 90,
			message: 'Mam wszystkie części.',
			status: 'SUBMITTED' as const,
			submittedAt: '2026-12-01T13:00:00Z',
		};

		const offerTwo = {
			id: 12,
			contractor: { firstName: 'Marek' },
			priceMinor: 15000,
			proposedStart: '2026-12-04T10:00:00Z',
			status: 'SUBMITTED' as const,
			submittedAt: '2026-12-01T14:00:00Z',
		};

		it('allows rejecting one offer and accepting another with CSRF headers', async () => {
			const user = userEvent.setup();
			vi.mocked(offersApi.listLinkOffers).mockResolvedValueOnce({
				status: 200,
				data: { data: [offerOne, offerTwo] },
				headers: new Headers(),
			});
			vi.mocked(offersApi.rejectLinkOffer).mockResolvedValueOnce({
				status: 200,
				data: { ...offerTwo, status: 'REJECTED' },
				headers: new Headers(),
			});
			vi.mocked(offersApi.acceptLinkOffer).mockResolvedValueOnce({
				status: 200,
				data: { ...offerOne, status: 'ACCEPTED' },
				headers: new Headers(),
			});

			renderWithProviders(<ReviewOffersLinkView token={token} onLinkExpired={vi.fn()} />);

			await waitFor(() => {
				expect(screen.getByText('Czesław')).toBeInTheDocument();
			});
			expect(screen.getByText('Mam wszystkie części.')).toBeInTheDocument();
			expect(screen.getByText('1 godz. 30 min')).toBeInTheDocument();

			const rejectButtons = screen.getAllByRole('button', { name: 'Odrzuć' });
			await user.click(rejectButtons[1]);
			await user.click(screen.getByRole('button', { name: 'Tak, odrzuć ofertę' }));

			await waitFor(() => {
				expect(
					screen.getByText('Oferta od wykonawcy Marek została odrzucona.')
				).toBeInTheDocument();
			});
			expect(offersApi.rejectLinkOffer).toHaveBeenCalledWith(token, 12, {
				headers: { 'X-XSRF-TOKEN': 'link-xsrf-token' },
			});

			await user.click(screen.getByRole('button', { name: 'Zaakceptuj ofertę' }));
			await user.click(screen.getByRole('button', { name: 'Tak, zaakceptuj ofertę' }));

			await waitFor(() => {
				expect(screen.getByText('Wybrano wykonawcę: Czesław')).toBeInTheDocument();
			});
			expect(offersApi.acceptLinkOffer).toHaveBeenCalledWith(token, 11, {
				headers: { 'X-XSRF-TOKEN': 'link-xsrf-token' },
			});
		});

		it('handles empty offers list, 409 conflict, and 410 expired on action', async () => {
			const user = userEvent.setup();
			const onLinkExpired = vi.fn();

			vi.mocked(offersApi.listLinkOffers).mockResolvedValueOnce({
				status: 200,
				data: { data: [] },
				headers: new Headers(),
			});

			const first = renderWithProviders(<ReviewOffersLinkView token={token} onLinkExpired={onLinkExpired} />);
			await waitFor(() => {
				expect(
					screen.getByText(/Obecnie nie ma żadnych oczekujących ofert/i)
				).toBeInTheDocument();
			});
			first.unmount();

			vi.mocked(offersApi.listLinkOffers).mockResolvedValueOnce({
				status: 200,
				data: { data: [offerOne] },
				headers: new Headers(),
			});
			vi.mocked(offersApi.acceptLinkOffer)
				.mockResolvedValueOnce({
					status: 409,
					data: { code: 'CONFLICT', message: 'Oferta została wycofana.' },
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 410,
					data: { code: 'LINK_EXPIRED', message: 'Link wygasł.' },
					headers: new Headers(),
				});

			renderWithProviders(<ReviewOffersLinkView token={token} onLinkExpired={onLinkExpired} />);
			await waitFor(() => {
				expect(screen.getByText('Czesław')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Zaakceptuj ofertę' }));
			await user.click(screen.getByRole('button', { name: 'Tak, zaakceptuj ofertę' }));
			await waitFor(() => {
				expect(screen.getByText('Oferta została wycofana.')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Zaakceptuj ofertę' }));
			await user.click(screen.getByRole('button', { name: 'Tak, zaakceptuj ofertę' }));
			await waitFor(() => {
				expect(onLinkExpired).toHaveBeenCalledTimes(1);
			});
		});

		it('handles load failure with retry, modal cancel, and 500/network action errors in ReviewOffersLinkView', async () => {
			const user = userEvent.setup();
			vi.mocked(offersApi.listLinkOffers)
				.mockRejectedValueOnce(new TypeError('Failed to fetch'))
				.mockResolvedValueOnce({
					status: 200,
					data: { data: [offerOne] },
					headers: new Headers(),
				});
			vi.mocked(offersApi.acceptLinkOffer)
				.mockResolvedValueOnce({
					status: 500,
					data: {},
					headers: new Headers(),
				} as unknown as Awaited<ReturnType<typeof offersApi.acceptLinkOffer>>)
				.mockRejectedValueOnce(new TypeError('Failed to fetch'));

			renderWithProviders(<ReviewOffersLinkView token={token} onLinkExpired={vi.fn()} />);

			await waitFor(() => {
				expect(screen.getByText('Nie udało się wczytać ofert')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
			await waitFor(() => {
				expect(screen.getByText('Czesław')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Zaakceptuj ofertę' }));
			await user.click(screen.getByRole('button', { name: 'Wróć' }));
			expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

			await user.click(screen.getByRole('button', { name: 'Zaakceptuj ofertę' }));
			await user.click(screen.getByRole('button', { name: 'Tak, zaakceptuj ofertę' }));
			await waitFor(() => {
				expect(
					screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
				).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Zaakceptuj ofertę' }));
			await user.click(screen.getByRole('button', { name: 'Tak, zaakceptuj ofertę' }));
			await waitFor(() => {
				expect(
					screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
				).toBeInTheDocument();
			});
		});
	});

	describe('ConfirmWorkLinkView', () => {
		it('confirms positive and negative P1 work decisions', async () => {
			const user = userEvent.setup();
			vi.mocked(assignmentsApi.getLinkAssignment).mockResolvedValueOnce({
				status: 200,
				data: mockAssignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.confirmWorkThroughLink).mockResolvedValueOnce({
				status: 200,
				data: { ...mockAssignment, status: 'WORK_CONFIRMED', workDone: true },
				headers: new Headers(),
			});

			const first = renderWithProviders(<ConfirmWorkLinkView token={token} onLinkExpired={vi.fn()} />);

			await waitFor(() => {
				expect(
					screen.getByText('Czy wykonawca wykonał umówioną pracę?')
				).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Tak, praca została wykonana' }));
			await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));

			await waitFor(() => {
				expect(
					screen.getByText('Dziękujemy za potwierdzenie wykonania pracy')
				).toBeInTheDocument();
			});
			expect(assignmentsApi.confirmWorkThroughLink).toHaveBeenCalledWith(
				token,
				{ workDone: true },
				{ headers: { 'X-XSRF-TOKEN': 'link-xsrf-token' } }
			);
			first.unmount();

			vi.mocked(assignmentsApi.getLinkAssignment).mockResolvedValueOnce({
				status: 200,
				data: mockAssignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.confirmWorkThroughLink).mockResolvedValueOnce({
				status: 200,
				data: { ...mockAssignment, status: 'UNDER_REVIEW', workDone: false },
				headers: new Headers(),
			});

			renderWithProviders(<ConfirmWorkLinkView token={token} onLinkExpired={vi.fn()} />);
			await waitFor(() => {
				expect(screen.getByText('Hydraulik')).toBeInTheDocument();
			});

			await user.click(
				screen.getByRole('button', { name: 'Nie, praca nie została wykonana' })
			);
			await user.click(screen.getByRole('button', { name: 'Tak, przekaż konsultantowi' }));

			await waitFor(() => {
				expect(
					screen.getByText('Zgłoszenie przekazano do konsultanta')
				).toBeInTheDocument();
			});
		});

		it('handles 409 error and 410 expiration in ConfirmWorkLinkView', async () => {
			const user = userEvent.setup();
			const onLinkExpired = vi.fn();

			vi.mocked(assignmentsApi.getLinkAssignment).mockResolvedValueOnce({
				status: 200,
				data: mockAssignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.confirmWorkThroughLink)
				.mockResolvedValueOnce({
					status: 409,
					data: { code: 'CONFLICT', message: 'Praca została już potwierdzona.' },
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 410,
					data: { code: 'LINK_EXPIRED', message: 'Link wygasł.' },
					headers: new Headers(),
				});

			renderWithProviders(<ConfirmWorkLinkView token={token} onLinkExpired={onLinkExpired} />);
			await waitFor(() => {
				expect(screen.getByText('Hydraulik')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Tak, praca została wykonana' }));
			await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));
			await waitFor(() => {
				expect(screen.getByText('Praca została już potwierdzona.')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Tak, praca została wykonana' }));
			await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));
			await waitFor(() => {
				expect(onLinkExpired).toHaveBeenCalledTimes(1);
			});
		});

		it('handles load failure with retry, modal cancel, and network error in ConfirmWorkLinkView', async () => {
			const user = userEvent.setup();
			vi.mocked(assignmentsApi.getLinkAssignment)
				.mockRejectedValueOnce(new TypeError('Failed to fetch'))
				.mockResolvedValueOnce({
					status: 200,
					data: mockAssignment,
					headers: new Headers(),
				});
			vi.mocked(assignmentsApi.confirmWorkThroughLink).mockRejectedValueOnce(
				new TypeError('Failed to fetch')
			);

			renderWithProviders(<ConfirmWorkLinkView token={token} onLinkExpired={vi.fn()} />);

			await waitFor(() => {
				expect(screen.getByText('Nie udało się wczytać wizyty')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
			await waitFor(() => {
				expect(screen.getByText('Hydraulik')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Tak, praca została wykonana' }));
			await user.click(screen.getByRole('button', { name: 'Wróć' }));
			expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

			await user.click(screen.getByRole('button', { name: 'Tak, praca została wykonana' }));
			await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));
			await waitFor(() => {
				expect(
					screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
				).toBeInTheDocument();
			});
		});
	});

	describe('ConfirmQualityLinkView', () => {
		it('confirms positive P2 quality and validates/submits complaint on negative P2', async () => {
			const user = userEvent.setup();

			vi.mocked(assignmentsApi.getLinkAssignment).mockResolvedValueOnce({
				status: 200,
				data: { ...mockAssignment, status: 'WORK_CONFIRMED', workDone: true },
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.confirmQualityThroughLink).mockResolvedValueOnce({
				status: 200,
				data: { ...mockAssignment, status: 'COMPLETED', workDone: true, qualityOk: true },
				headers: new Headers(),
			});

			const first = renderWithProviders(<ConfirmQualityLinkView token={token} onLinkExpired={vi.fn()} />);

			await waitFor(() => {
				expect(
					screen.getByText('Czy usługa została wykonana dobrze i bez zastrzeżeń?')
				).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Tak, wszystko w porządku' }));
			const modalConfirmButtons = screen.getAllByRole('button', {
				name: 'Tak, wszystko w porządku',
			});
			await user.click(modalConfirmButtons[modalConfirmButtons.length - 1]);

			await waitFor(() => {
				expect(
					screen.getByText('Dziękujemy! Zlecenie zostało zakończone')
				).toBeInTheDocument();
			});
			expect(assignmentsApi.confirmQualityThroughLink).toHaveBeenCalledWith(
				token,
				{ qualityOk: true },
				{ headers: { 'X-XSRF-TOKEN': 'link-xsrf-token' } }
			);
			first.unmount();

			vi.mocked(assignmentsApi.getLinkAssignment).mockResolvedValueOnce({
				status: 200,
				data: { ...mockAssignment, status: 'WORK_CONFIRMED', workDone: true },
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.confirmQualityThroughLink).mockResolvedValueOnce({
				status: 200,
				data: { ...mockAssignment, status: 'DISPUTED', workDone: true, qualityOk: false },
				headers: new Headers(),
			});

			renderWithProviders(<ConfirmQualityLinkView token={token} onLinkExpired={vi.fn()} />);
			await waitFor(() => {
				expect(screen.getByText('Hydraulik')).toBeInTheDocument();
			});

			await user.click(
				screen.getByRole('button', { name: 'Zgłoś zastrzeżenia (reklamacja)' })
			);
			await user.type(screen.getByLabelText(/opisz, co zostało wykonane/i), 'Krótki');
			await user.click(screen.getByRole('button', { name: 'Wyślij reklamację' }));
			expect(
				screen.getByText('Opisz krótko problem (przynajmniej 10 znaków).')
			).toBeInTheDocument();

			await user.clear(screen.getByLabelText(/opisz, co zostało wykonane/i));
			await user.type(
				screen.getByLabelText(/opisz, co zostało wykonane/i),
				'Kran nadal kapie po uszczelnieniu.'
			);
			await user.click(screen.getByRole('button', { name: 'Wyślij reklamację' }));

			await waitFor(() => {
				expect(screen.getByText('Reklamacja została zgłoszona')).toBeInTheDocument();
			});
			expect(assignmentsApi.confirmQualityThroughLink).toHaveBeenLastCalledWith(
				token,
				{
					qualityOk: false,
					complaintDescription: 'Kran nadal kapie po uszczelnieniu.',
				},
				{ headers: { 'X-XSRF-TOKEN': 'link-xsrf-token' } }
			);
		});

		it('handles load failure with retry, cancel, 422, 410, and network error in ConfirmQualityLinkView', async () => {
			const user = userEvent.setup();
			const onLinkExpired = vi.fn();

			vi.mocked(assignmentsApi.getLinkAssignment)
				.mockRejectedValueOnce(new TypeError('Failed to fetch'))
				.mockResolvedValueOnce({
					status: 200,
					data: { ...mockAssignment, status: 'WORK_CONFIRMED', workDone: true },
					headers: new Headers(),
				});
			vi.mocked(assignmentsApi.confirmQualityThroughLink)
				.mockResolvedValueOnce({
					status: 422,
					data: {
						code: 'VALIDATION_FAILED',
						message: 'Błąd walidacji.',
						errors: [{ field: 'complaintDescription', message: 'Opis jest za krótki.' }],
					},
					headers: new Headers(),
				})
				.mockRejectedValueOnce(new TypeError('Failed to fetch'))
				.mockResolvedValueOnce({
					status: 410,
					data: { code: 'LINK_EXPIRED', message: 'Link wygasł.' },
					headers: new Headers(),
				});

			renderWithProviders(<ConfirmQualityLinkView token={token} onLinkExpired={onLinkExpired} />);

			await waitFor(() => {
				expect(screen.getByText('Nie udało się wczytać wizyty')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
			await waitFor(() => {
				expect(screen.getByText('Hydraulik')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Tak, wszystko w porządku' }));
			await user.click(screen.getByRole('button', { name: 'Wróć' }));
			expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

			await user.click(
				screen.getByRole('button', { name: 'Zgłoś zastrzeżenia (reklamacja)' })
			);
			await user.click(screen.getByRole('button', { name: 'Anuluj' }));
			expect(screen.queryByLabelText(/opisz, co zostało wykonane/i)).not.toBeInTheDocument();

			await user.click(
				screen.getByRole('button', { name: 'Zgłoś zastrzeżenia (reklamacja)' })
			);
			await user.type(
				screen.getByLabelText(/opisz, co zostało wykonane/i),
				'Kran nadal kapie po naprawie.'
			);
			await user.click(screen.getByRole('button', { name: 'Wyślij reklamację' }));
			await waitFor(() => {
				expect(screen.getByText('Opis jest za krótki.')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Wyślij reklamację' }));
			await waitFor(() => {
				expect(
					screen.getByText('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
				).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Wyślij reklamację' }));
			await waitFor(() => {
				expect(onLinkExpired).toHaveBeenCalledTimes(1);
			});
		});
	});

	describe('ConfirmCaregiverLinkView', () => {
		const invitation = {
			id: 42,
			status: 'PENDING' as const,
			caregiverFirstName: 'Barbara',
			caregiverLastName: 'Opiekun',
			createdAt: '2026-12-01T18:00:00Z',
		};

		it('accepts and rejects caregiver invitations through SMS link', async () => {
			const user = userEvent.setup();
			vi.mocked(caregiversApi.getLinkCaregiverInvitation).mockResolvedValueOnce({
				status: 200,
				data: invitation,
				headers: new Headers(),
			});
			vi.mocked(caregiversApi.acceptCaregiverLinkThroughLink).mockResolvedValueOnce({
				status: 200,
				data: { ...invitation, status: 'ACTIVE' },
				headers: new Headers(),
			});

			const first = renderWithProviders(<ConfirmCaregiverLinkView token={token} onLinkExpired={vi.fn()} />);

			await waitFor(() => {
				expect(
					screen.getByText('Barbara Opiekun chce zostać Twoim opiekunem w Drobnej Pomocy')
				).toBeInTheDocument();
			});
			expect(
				screen.getByText(
					'Wyrażam zgodę na reprezentowanie mnie przez wskazanego opiekuna w systemie DrobnaPomoc, w tym składanie i obsługę zleceń w moim imieniu.'
				)
			).toBeInTheDocument();
			expect(screen.getByText('Polityka prywatności — wersja 1.0')).toBeInTheDocument();

			await user.click(
				screen.getByRole('button', { name: 'Potwierdzam — dodaj opiekuna' })
			);
			await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));

			await waitFor(() => {
				expect(
					screen.getByText('Barbara Opiekun jest teraz Twoim opiekunem')
				).toBeInTheDocument();
			});
			expect(caregiversApi.acceptCaregiverLinkThroughLink).toHaveBeenCalledWith(token, {
				headers: { 'X-XSRF-TOKEN': 'link-xsrf-token' },
			});
			first.unmount();

			vi.mocked(caregiversApi.getLinkCaregiverInvitation).mockResolvedValueOnce({
				status: 200,
				data: invitation,
				headers: new Headers(),
			});
			vi.mocked(caregiversApi.rejectCaregiverLinkThroughLink).mockResolvedValueOnce({
				status: 200,
				data: { ...invitation, status: 'REJECTED' },
				headers: new Headers(),
			});

			renderWithProviders(<ConfirmCaregiverLinkView token={token} onLinkExpired={vi.fn()} />);
			await waitFor(() => {
				expect(screen.getByText('Barbara Opiekun')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Odrzuć zaproszenie' }));
			await user.click(screen.getByRole('button', { name: 'Tak, odrzuć zaproszenie' }));

			await waitFor(() => {
				expect(screen.getByText('Zaproszenie zostało odrzucone')).toBeInTheDocument();
			});
			expect(caregiversApi.rejectCaregiverLinkThroughLink).toHaveBeenCalledWith(token, {
				headers: { 'X-XSRF-TOKEN': 'link-xsrf-token' },
			});
		});

		it('handles load error, 410 expiration, and action errors in ConfirmCaregiverLinkView', async () => {
			const user = userEvent.setup();
			const onLinkExpired = vi.fn();

			vi.mocked(caregiversApi.getLinkCaregiverInvitation)
				.mockRejectedValueOnce(new TypeError('Failed to fetch'))
				.mockResolvedValueOnce({
					status: 200,
					data: invitation,
					headers: new Headers(),
				});
			vi.mocked(caregiversApi.acceptCaregiverLinkThroughLink)
				.mockResolvedValueOnce({
					status: 409,
					data: { code: 'CONFLICT', message: 'Zaproszenie zostało anulowane.' },
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 410,
					data: { code: 'LINK_EXPIRED', message: 'Link wygasł.' },
					headers: new Headers(),
				});

			renderWithProviders(<ConfirmCaregiverLinkView token={token} onLinkExpired={onLinkExpired} />);

			await waitFor(() => {
				expect(screen.getByText('Nie udało się wczytać zaproszenia')).toBeInTheDocument();
			});

			await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
			await waitFor(() => {
				expect(screen.getByText('Barbara Opiekun')).toBeInTheDocument();
			});

			await user.click(
				screen.getByRole('button', { name: 'Potwierdzam — dodaj opiekuna' })
			);
			await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));
			await waitFor(() => {
				expect(screen.getByText('Zaproszenie zostało anulowane.')).toBeInTheDocument();
			});

			await user.click(
				screen.getByRole('button', { name: 'Potwierdzam — dodaj opiekuna' })
			);
			await user.click(screen.getByRole('button', { name: 'Tak, potwierdzam' }));
			await waitFor(() => {
				expect(onLinkExpired).toHaveBeenCalledTimes(1);
			});
		});
	});
});
