import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import DateTimePicker from '../src/components/forms/DateTimePicker';

function ControlledPicker({ initialValue = '' }: { initialValue?: string }) {
	const [value, setValue] = useState(initialValue);
	return (
		<div>
			<DateTimePicker id="test-dtp" label="Termin od:" value={value} onChange={setValue} />
			<button type="button">Outside</button>
			<output data-testid="current-value">{value}</output>
		</div>
	);
}

describe('DateTimePicker', () => {
	it('shows placeholder initially and formats selected date and time', async () => {
		const user = userEvent.setup();
		render(<ControlledPicker initialValue="2026-12-01T09:00" />);

		const trigger = screen.getByLabelText(/termin od/i);
		expect(trigger).toHaveTextContent('01.12.2026, 09:00');

		await user.click(trigger);
		expect(screen.getByRole('dialog')).toBeInTheDocument();
		expect(screen.getByText('Grudzień 2026')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: '15' }));
		await user.selectOptions(screen.getByLabelText(/godzina/i), '14:30');
		await user.click(screen.getByRole('button', { name: 'Gotowe' }));

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(trigger).toHaveTextContent('15.12.2026, 14:30');
		expect(screen.getByTestId('current-value')).toHaveTextContent('2026-12-15T14:30');
	});

	it('navigates across months including year boundaries', async () => {
		const user = userEvent.setup();
		render(<ControlledPicker initialValue="2026-12-10T09:00" />);

		await user.click(screen.getByLabelText(/termin od/i));
		expect(screen.getByText('Grudzień 2026')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Następny miesiąc' }));
		expect(screen.getByText('Styczeń 2027')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Poprzedni miesiąc' }));
		expect(screen.getByText('Grudzień 2026')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Poprzedni miesiąc' }));
		expect(screen.getByText('Listopad 2026')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Następny miesiąc' }));
		expect(screen.getByText('Grudzień 2026')).toBeInTheDocument();
	});

	it('clears value, supports changing time before picking a day, and closes on Escape or outside click', async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		render(
			<div>
				<DateTimePicker id="empty-dtp" label="Termin:" value="" onChange={onChange} />
				<button type="button">Outside</button>
			</div>
		);

		const trigger = screen.getByLabelText(/termin:/i);
		expect(trigger).toHaveTextContent('Wybierz datę i godzinę...');

		await user.click(trigger);
		await user.selectOptions(screen.getByLabelText(/godzina/i), '11:00');
		expect(onChange).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}T11:00$/));

		await user.keyboard('{Escape}');
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		await user.click(trigger);
		expect(screen.getByRole('dialog')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Outside' }));
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		await user.click(trigger);
		await user.click(screen.getByRole('button', { name: 'Wyczyść' }));
		expect(onChange).toHaveBeenLastCalledWith('');
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('opens popover above the input when there is not enough space below', async () => {
		const user = userEvent.setup();
		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
			top: 600,
			bottom: 650,
			left: 0,
			right: 300,
			width: 300,
			height: 50,
			x: 0,
			y: 600,
			toJSON: () => ({}),
		});
		Object.defineProperty(window, 'innerHeight', { value: 750, configurable: true });

		render(<ControlledPicker />);

		await user.click(screen.getByLabelText(/termin od/i));
		expect(screen.getByRole('dialog')).toHaveClass('dtp-popover-above');

		vi.restoreAllMocks();
	});
});
