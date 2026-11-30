import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import DashboardPlaceholder from '../src/components/panels/DashboardPlaceholder';

describe('DashboardPlaceholder', () => {
	it('renders provided message', () => {
		render(<DashboardPlaceholder message="Przykładowa treść" />);
		expect(screen.getByText('Przykładowa treść')).toBeInTheDocument();
	});

	it('renders fallback text when message is empty', () => {
		render(<DashboardPlaceholder message="" />);
		expect(screen.getByText('Błąd generowania tekstu.')).toBeInTheDocument();
	});
});
