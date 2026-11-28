import { useState, useEffect, useRef } from 'react';
import './DateTimePicker.css';

interface DateTimePickerProps {
	id: string;
	label: string;
	value: string;
	onChange: (value: string) => void;
}

const MONTH_NAMES = [
	'Styczeń',
	'Luty',
	'Marzec',
	'Kwiecień',
	'Maj',
	'Czerwiec',
	'Lipiec',
	'Sierpień',
	'Wrzesień',
	'Październik',
	'Listopad',
	'Grudzień',
];

const WEEKDAY_NAMES = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];

const TIME_OPTIONS: string[] = [];
for (let hour = 7; hour <= 21; hour += 1) {
	const hh = String(hour).padStart(2, '0');
	TIME_OPTIONS.push(`${hh}:00`);
	if (hour < 21) {
		TIME_OPTIONS.push(`${hh}:30`);
	}
}

const ESTIMATED_POPOVER_HEIGHT = 420;

function pad2(n: number): string {
	return String(n).padStart(2, '0');
}

function parseDateTime(value: string): { datePart: string; timePart: string } {
	if (!value || !value.includes('T')) {
		return { datePart: '', timePart: '09:00' };
	}
	const [datePart, timePart] = value.split('T');
	return { datePart, timePart: timePart.slice(0, 5) };
}

function formatDisplayValue(value: string): string {
	const { datePart, timePart } = parseDateTime(value);
	if (!datePart) {
		return '';
	}
	const [year, month, day] = datePart.split('-');
	return `${day}.${month}.${year}, ${timePart}`;
}

function buildCalendarDays(year: number, month: number): (number | null)[] {
	const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7;
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const cells: (number | null)[] = [];

	for (let i = 0; i < firstDayOfWeek; i += 1) {
		cells.push(null);
	}
	for (let day = 1; day <= daysInMonth; day += 1) {
		cells.push(day);
	}
	return cells;
}

function DateTimePicker({ id, label, value, onChange }: DateTimePickerProps) {
	const today = new Date();
	const { datePart, timePart } = parseDateTime(value);

	const initialYear = datePart ? Number(datePart.split('-')[0]) : today.getFullYear();
	const initialMonth = datePart ? Number(datePart.split('-')[1]) - 1 : today.getMonth();

	const [isOpen, setIsOpen] = useState(false);
	const [openAbove, setOpenAbove] = useState(false);
	const [viewYear, setViewYear] = useState(initialYear);
	const [viewMonth, setViewMonth] = useState(initialMonth);
	const containerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!isOpen) {
			return;
		}
		const handleOutsideClick = (event: MouseEvent) => {
			if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
				setIsOpen(false);
			}
		};
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				setIsOpen(false);
			}
		};
		document.addEventListener('mousedown', handleOutsideClick);
		document.addEventListener('keydown', handleKeyDown);
		return () => {
			document.removeEventListener('mousedown', handleOutsideClick);
			document.removeEventListener('keydown', handleKeyDown);
		};
	}, [isOpen]);

	const handleToggle = () => {
		if (!isOpen) {
			if (datePart) {
				const [y, m] = datePart.split('-');
				setViewYear(Number(y));
				setViewMonth(Number(m) - 1);
			}
			if (containerRef.current) {
				const rect = containerRef.current.getBoundingClientRect();
				const spaceBelow = window.innerHeight - rect.bottom;
				setOpenAbove(spaceBelow < ESTIMATED_POPOVER_HEIGHT && rect.top > spaceBelow);
			}
		}
		setIsOpen((prev) => !prev);
	};

	const handlePrevMonth = () => {
		if (viewMonth === 0) {
			setViewMonth(11);
			setViewYear((y) => y - 1);
		} else {
			setViewMonth((m) => m - 1);
		}
	};

	const handleNextMonth = () => {
		if (viewMonth === 11) {
			setViewMonth(0);
			setViewYear((y) => y + 1);
		} else {
			setViewMonth((m) => m + 1);
		}
	};

	const handleSelectDay = (day: number) => {
		const nextDate = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
		onChange(`${nextDate}T${timePart}`);
	};

	const handleTimeChange = (nextTime: string) => {
		const baseDate =
			datePart ||
			`${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
		onChange(`${baseDate}T${nextTime}`);
	};

	const handleClear = () => {
		onChange('');
		setIsOpen(false);
	};

	const cells = buildCalendarDays(viewYear, viewMonth);
	const todayStr = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
	const displayText = formatDisplayValue(value);

	return (
		<div className="sr-field dtp-container" ref={containerRef}>
			<label className="sr-label" htmlFor={id}>
				{label}
			</label>
			<div className="dtp-input-row">
				<button
					type="button"
					id={id}
					className={`sr-input dtp-trigger${displayText ? '' : ' dtp-placeholder'}`}
					onClick={handleToggle}
					aria-expanded={isOpen}
					aria-haspopup="dialog"
				>
					<span>{displayText || 'Wybierz datę i godzinę...'}</span>
				</button>
			</div>

			{isOpen && (
				<div
					className={`dtp-popover${openAbove ? ' dtp-popover-above' : ''}`}
					role="dialog"
					aria-label={`Wybór: ${label}`}
				>
					<div className="dtp-header">
						<button
							type="button"
							className="dtp-nav-btn"
							onClick={handlePrevMonth}
							aria-label="Poprzedni miesiąc"
						>
							‹
						</button>
						<span className="dtp-month-label">
							{MONTH_NAMES[viewMonth]} {viewYear}
						</span>
						<button
							type="button"
							className="dtp-nav-btn"
							onClick={handleNextMonth}
							aria-label="Następny miesiąc"
						>
							›
						</button>
					</div>

					<div className="dtp-weekdays">
						{WEEKDAY_NAMES.map((dayName) => (
							<span key={dayName} className="dtp-weekday">
								{dayName}
							</span>
						))}
					</div>

					<div className="dtp-days-grid">
						{cells.map((day, index) => {
							if (day === null) {
								return <span key={`empty-${viewYear}-${viewMonth}-${index}`} />;
							}
							const cellDate = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
							const isSelected = cellDate === datePart;
							const isToday = cellDate === todayStr;

							let dayClass = 'dtp-day-btn';
							if (isSelected) {
								dayClass += ' dtp-day-selected';
							} else if (isToday) {
								dayClass += ' dtp-day-today';
							}

							return (
								<button
									key={cellDate}
									type="button"
									className={dayClass}
									onClick={() => handleSelectDay(day)}
									aria-pressed={isSelected}
								>
									{day}
								</button>
							);
						})}
					</div>

					<div className="dtp-time-row">
						<label className="dtp-time-label" htmlFor={`${id}-time`}>
							Godzina:
						</label>
						<select
							id={`${id}-time`}
							className="dtp-time-select"
							value={timePart}
							onChange={(e) => handleTimeChange(e.target.value)}
						>
							{TIME_OPTIONS.map((option) => (
								<option key={option} value={option}>
									{option}
								</option>
							))}
						</select>
					</div>

					<div className="dtp-footer">
						<button type="button" className="dtp-clear-btn" onClick={handleClear}>
							Wyczyść
						</button>
						<button
							type="button"
							className="dtp-done-btn"
							onClick={() => setIsOpen(false)}
						>
							Gotowe
						</button>
					</div>
				</div>
			)}
		</div>
	);
}

export default DateTimePicker;
