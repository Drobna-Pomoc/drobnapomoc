import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import App from '../src/App';

vi.mock('../src/api/generated/auth', () => ({
	login: vi.fn(),
	logout: vi.fn(),
	register: vi.fn(),
	getCurrentUser: vi.fn().mockResolvedValue({
		status: 401,
		data: { code: 'UNAUTHENTICATED', message: 'Brak sesji' },
		headers: new Headers(),
	}),
}));

vi.mock('../src/components/forms/ServiceRequestForm', () => ({
	default: () => <div data-testid="service-request-form-mock" />,
}));

describe('App', () => {
  it('renders header, main content, and footer', async () => {
    await act(async () => {
      render(<App />);
    });

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });
});