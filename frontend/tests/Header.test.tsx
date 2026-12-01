import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import Header from '../src/components/layout/Header';
import * as useAuth from '../src/hooks/useAuth'

describe('Header', () => {
	it('renders header with topbar and navbar on public routes', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		render(
			<MemoryRouter initialEntries={['/']}>
				<Header />
			</MemoryRouter>
		);

		expect(screen.getByRole('banner')).toBeInTheDocument();
		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Jak to działa' })).toBeInTheDocument();
	});

	it('hides navbar on dashboard route', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		render(
			<MemoryRouter initialEntries={['/dashboard']}>
				<Header />
			</MemoryRouter>
		);

		expect(screen.getByRole('banner')).toBeInTheDocument();
		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.queryByRole('link', { name: 'Jak to działa' })).not.toBeInTheDocument();
	});

	it('hides navbar on public SMS access link route', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		render(
			<MemoryRouter initialEntries={['/l/abc123']}>
				<Header />
			</MemoryRouter>
		);

		expect(screen.getByRole('banner')).toBeInTheDocument();
		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.queryByRole('link', { name: 'Jak to działa' })).not.toBeInTheDocument();
	});
});
