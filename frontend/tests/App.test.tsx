import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { App } from '@/app';

vi.mock('@/api/generated/auth', () => ({
	login: vi.fn(),
	logout: vi.fn(),
	register: vi.fn(),
	getCurrentUser: vi.fn().mockResolvedValue({
		status: 401,
		data: { code: 'UNAUTHENTICATED', message: 'Brak sesji' },
		headers: new Headers(),
	}),
}));

vi.mock('@/features/service-requests', () => ({
	ServiceRequestForm: () => <div data-testid="service-request-form-mock" />,
}));

describe('App', () => {
	it('renders header, main content, and footer', async () => {
		render(<App />);

		await waitFor(() => {
			expect(screen.getByRole('banner')).toBeInTheDocument();
			expect(screen.getByRole('main')).toBeInTheDocument();
			expect(screen.getByRole('contentinfo')).toBeInTheDocument();
		});
	});
});
