import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import Header from '../components/layout/Header';
import * as AuthContext from '../context/AuthContext';

describe('Header', () => {
	it('renders header with topbar and navbar on public routes', () => {
		vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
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
		vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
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
});
