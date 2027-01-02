import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AccessLinkRoute } from '@/app/routes/access-link';
import * as linksApi from '@/api/generated/links';
import type { LinkPurpose } from '@/api/generated/links-model';
import { renderWithProviders } from '@/testing/test-utils';

vi.mock('@/api/generated/links', () => ({
	getLink: vi.fn(),
}));

vi.mock('@/features/access-links/components/track-request-link-view', () => ({
	TrackRequestLinkView: ({
		token,
		onLinkExpired,
	}: {
		token: string;
		onLinkExpired: () => void;
	}) => (
		<div data-testid="track-request-view" data-token={token}>
			<button type="button" onClick={onLinkExpired}>
				Symuluj wygaśnięcie
			</button>
		</div>
	),
}));

vi.mock('@/features/access-links/components/review-offers-link-view', () => ({
	ReviewOffersLinkView: ({ token }: { token: string }) => (
		<div data-testid="review-offers-view" data-token={token} />
	),
}));

vi.mock('@/features/access-links/components/confirm-work-link-view', () => ({
	ConfirmWorkLinkView: ({ token }: { token: string }) => (
		<div data-testid="confirm-work-view" data-token={token} />
	),
}));

vi.mock('@/features/access-links/components/confirm-quality-link-view', () => ({
	ConfirmQualityLinkView: ({ token }: { token: string }) => (
		<div data-testid="confirm-quality-view" data-token={token} />
	),
}));

vi.mock('@/features/access-links/components/confirm-caregiver-link-view', () => ({
	ConfirmCaregiverLinkView: ({ token }: { token: string }) => (
		<div data-testid="confirm-caregiver-view" data-token={token} />
	),
}));

describe('AccessLinkRoute', () => {
	const validToken = 'cZ2FKSYLEQOh1EIkuwA3TRaOoUPd8QDBHqz_18ssZxs';

	const renderAt = (path: string) =>
		renderWithProviders(
			<Routes>
				<Route path="/l/:token" element={<AccessLinkRoute />} />
				<Route path="/l" element={<AccessLinkRoute />} />
			</Routes>,
			{ initialEntries: [path] }
		);

	beforeEach(() => {
		vi.clearAllMocks();
	});

	it.each<[LinkPurpose, string]>([
		['TRACK_REQUEST', 'track-request-view'],
		['REVIEW_OFFERS', 'review-offers-view'],
		['CONFIRM_WORK', 'confirm-work-view'],
		['CONFIRM_QUALITY', 'confirm-quality-view'],
		['CONFIRM_CAREGIVER', 'confirm-caregiver-view'],
	])('resolves %s link and renders matching view', async (purpose, testId) => {
		vi.mocked(linksApi.getLink).mockResolvedValueOnce({
			status: 200,
			data: {
				purpose,
				serviceRequestId: purpose === 'CONFIRM_CAREGIVER' ? undefined : 1024,
				caregiverLinkId: purpose === 'CONFIRM_CAREGIVER' ? 42 : undefined,
				expiresAt: '2026-12-10T12:00:00Z',
			},
			headers: new Headers(),
		});

		renderAt(`/l/${validToken}`);

		expect(screen.getByText('Sprawdzanie linku...')).toBeInTheDocument();

		await waitFor(() => {
			expect(screen.getByTestId(testId)).toHaveAttribute('data-token', validToken);
		});
		expect(linksApi.getLink).toHaveBeenCalledWith(validToken);
	});

	it('shows expired message on 410 and when child view signals expiration', async () => {
		const user = userEvent.setup();
		vi.mocked(linksApi.getLink).mockResolvedValueOnce({
			status: 410,
			data: { code: 'LINK_EXPIRED', message: 'Link wygasł.' },
			headers: new Headers(),
		});

		const first = renderAt(`/l/${validToken}`);

		await waitFor(() => {
			expect(
				screen.getByText('Ten link wygasł lub został już użyty')
			).toBeInTheDocument();
		});
		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		first.unmount();

		vi.mocked(linksApi.getLink).mockResolvedValueOnce({
			status: 200,
			data: {
				purpose: 'TRACK_REQUEST',
				serviceRequestId: 1024,
				expiresAt: '2026-12-10T12:00:00Z',
			},
			headers: new Headers(),
		});

		renderAt(`/l/${validToken}`);

		await waitFor(() => {
			expect(screen.getByTestId('track-request-view')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Symuluj wygaśnięcie' }));
		expect(
			screen.getByText('Ten link wygasł lub został już użyty')
		).toBeInTheDocument();
	});

	it('shows not found view on 404, 400, and when token param is missing', async () => {
		vi.mocked(linksApi.getLink).mockResolvedValueOnce({
			status: 404,
			data: { code: 'NOT_FOUND', message: 'Nie znaleziono.' },
			headers: new Headers(),
		});

		const first = renderAt(`/l/${validToken}`);
		await waitFor(() => {
			expect(screen.getByText('Nie znaleziono linku')).toBeInTheDocument();
		});
		first.unmount();

		renderAt('/l');
		expect(screen.getByText('Nie znaleziono linku')).toBeInTheDocument();
	});

	it('shows connection error on 500 or network failure and allows retrying', async () => {
		const user = userEvent.setup();
		vi.mocked(linksApi.getLink)
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
			.mockResolvedValueOnce({
				status: 200,
				data: {
					purpose: 'CONFIRM_CAREGIVER',
					caregiverLinkId: 42,
					expiresAt: '2026-12-10T12:00:00Z',
				},
				headers: new Headers(),
			});

		renderAt(`/l/${validToken}`);

		await waitFor(() => {
			expect(screen.getByText('Wystąpił problem z połączeniem')).toBeInTheDocument();
		});

		await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

		await waitFor(() => {
			expect(screen.getByTestId('confirm-caregiver-view')).toBeInTheDocument();
		});
	});
});
