import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import ConfirmModal from '../src/components/common/ConfirmModal';

describe('ConfirmModal', () => {
	it('renders nothing when closed', () => {
		render(
			<ConfirmModal
				isOpen={false}
				title="Potwierdź akcję"
				confirmLabel="Tak"
				onConfirm={vi.fn()}
				onCancel={vi.fn()}
			/>
		);

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('renders dialog content, triggers confirm/cancel, and closes on Escape', async () => {
		const user = userEvent.setup();
		const onConfirm = vi.fn();
		const onCancel = vi.fn();

		render(
			<ConfirmModal
				isOpen={true}
				title="Anulować zlecenie?"
				description="Ta operacja jest nieodwracalna."
				confirmLabel="Potwierdź"
				cancelLabel="Anuluj"
				tone="danger"
				onConfirm={onConfirm}
				onCancel={onCancel}
			>
				<p>Dodatkowa treść</p>
			</ConfirmModal>
		);

		expect(screen.getByRole('dialog')).toBeInTheDocument();
		expect(screen.getByText('Anulować zlecenie?')).toBeInTheDocument();
		expect(screen.getByText('Ta operacja jest nieodwracalna.')).toBeInTheDocument();
		expect(screen.getByText('Dodatkowa treść')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Potwierdź' }));
		expect(onConfirm).toHaveBeenCalledTimes(1);

		await user.click(screen.getByRole('button', { name: 'Anuluj' }));
		expect(onCancel).toHaveBeenCalledTimes(1);

		await user.keyboard('{Escape}');
		expect(onCancel).toHaveBeenCalledTimes(2);
	});

	it('disables buttons and ignores Escape while submitting', async () => {
		const user = userEvent.setup();
		const onCancel = vi.fn();

		render(
			<ConfirmModal
				isOpen={true}
				title="Zapisywanie"
				confirmLabel="Wysyłanie..."
				isSubmitting={true}
				onConfirm={vi.fn()}
				onCancel={onCancel}
			/>
		);

		expect(screen.getByRole('button', { name: 'Wysyłanie...' })).toBeDisabled();
		expect(screen.getByRole('button', { name: 'Wróć' })).toBeDisabled();

		await user.keyboard('{Escape}');
		expect(onCancel).not.toHaveBeenCalled();
	});
});
