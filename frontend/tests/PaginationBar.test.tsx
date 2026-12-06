import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import PaginationBar from '../src/components/common/PaginationBar';

describe('PaginationBar', () => {
	it('renders nothing when page is missing or has at most 1 page', () => {
		const { container, rerender } = render(
			<PaginationBar page={null} onPageChange={vi.fn()} />
		);
		expect(container).toBeEmptyDOMElement();

		rerender(
			<PaginationBar
				page={{ number: 0, size: 10, totalElements: 5, totalPages: 1 }}
				onPageChange={vi.fn()}
			/>
		);
		expect(container).toBeEmptyDOMElement();
	});

	it('navigates across pages and respects boundary and disabled states', async () => {
		const user = userEvent.setup();
		const onPageChange = vi.fn();

		const { rerender } = render(
			<PaginationBar
				page={{ number: 0, size: 10, totalElements: 25, totalPages: 3 }}
				onPageChange={onPageChange}
				itemLabel="ofert"
			/>
		);

		expect(screen.getByText(/Strona/i)).toHaveTextContent('Strona 1 z 3 (łącznie 25 ofert)');
		expect(screen.getByRole('button', { name: /Poprzednia/i })).toBeDisabled();
		expect(screen.getByRole('button', { name: /Następna/i })).toBeEnabled();

		await user.click(screen.getByRole('button', { name: /Następna/i }));
		expect(onPageChange).toHaveBeenCalledWith(1);

		rerender(
			<PaginationBar
				page={{ number: 2, size: 10, totalElements: 25, totalPages: 3 }}
				onPageChange={onPageChange}
			/>
		);
		expect(screen.getByRole('button', { name: /Poprzednia/i })).toBeEnabled();
		expect(screen.getByRole('button', { name: /Następna/i })).toBeDisabled();

		await user.click(screen.getByRole('button', { name: /Poprzednia/i }));
		expect(onPageChange).toHaveBeenCalledWith(1);

		rerender(
			<PaginationBar
				page={{ number: 1, size: 10, totalElements: 25, totalPages: 3 }}
				onPageChange={onPageChange}
				isDisabled
			/>
		);
		expect(screen.getByRole('button', { name: /Poprzednia/i })).toBeDisabled();
		expect(screen.getByRole('button', { name: /Następna/i })).toBeDisabled();
	});
});
