import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HomeRoute } from '@/app/routes/home';
import { renderWithProviders } from '@/testing/test-utils';

vi.mock('@/features/service-requests', () => ({
	ServiceRequestForm: ({
		showDashboardLinkOnSuccess,
	}: {
		showDashboardLinkOnSuccess?: boolean;
	}) => (
		<div
			data-testid="service-request-form-mock"
			data-show-dashboard-link={String(Boolean(showDashboardLinkOnSuccess))}
		/>
	),
}));

describe('HomeRoute', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('renders hero titles, centered phone CTA, and public service request form for guests', async () => {
		const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
		const user = userEvent.setup();

		renderWithProviders(<HomeRoute />, { user: null });

		expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
			'Pomoc dla seniorów, która ułatwia codzienne życie'
		);
		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.queryByRole('img')).not.toBeInTheDocument();

		const callButton = screen.getByRole('button', { name: /zadzwoń teraz/i });
		expect(callButton).toBeInTheDocument();

		await user.click(callButton);
		expect(consoleSpy).toHaveBeenCalledWith('Kliknięto przycisk Zadzwoń teraz');

		expect(
			screen.getByRole('heading', { level: 2, name: /zgłoś potrzebę pomocy online/i })
		).toBeInTheDocument();
		expect(screen.getByText(/nie musisz zakładać konta/i)).toBeInTheDocument();
		expect(screen.getByTestId('service-request-form-mock')).toHaveAttribute(
			'data-show-dashboard-link',
			'true'
		);

		consoleSpy.mockRestore();
	});

	it('renders tailored lead text for authenticated users', () => {
		renderWithProviders(<HomeRoute />, {
			user: {
				id: 1,
				email: 'anna@example.com',
				firstName: 'Anna',
				lastName: 'Nowak',
				phone: '+48600123456',
				roles: ['CLIENT', 'CAREGIVER'],
			},
		});

		expect(
			screen.getByText(/wypełnij poniższy formularz, aby zgłosić potrzebną pomoc/i)
		).toBeInTheDocument();
		expect(screen.getByTestId('service-request-form-mock')).toBeInTheDocument();
	});
});
