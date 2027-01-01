import type { AssignmentStatus } from '@/api/generated/assignments-model';
import type { ServiceCategory } from '@/api/generated/dictionaries-model';
import { ASSIGNMENT_STATUS_LABELS } from '../utils/constants';

export interface ContractorAssignmentFiltersProps {
	isHistory: boolean;
	allowedStatuses: readonly AssignmentStatus[];
	statusFilter: 'ALL' | AssignmentStatus;
	onStatusFilterChange: (value: 'ALL' | AssignmentStatus) => void;
	categories: readonly ServiceCategory[];
	categoryFilter: string;
	onCategoryFilterChange: (value: string) => void;
	dateFrom: string;
	onDateFromChange: (value: string) => void;
	dateTo: string;
	onDateToChange: (value: string) => void;
	hasActiveFilters: boolean;
	onClearFilters: () => void;
}

export function ContractorAssignmentFilters({
	isHistory,
	allowedStatuses,
	statusFilter,
	onStatusFilterChange,
	categories,
	categoryFilter,
	onCategoryFilterChange,
	dateFrom,
	onDateFromChange,
	dateTo,
	onDateToChange,
	hasActiveFilters,
	onClearFilters,
}: ContractorAssignmentFiltersProps) {
	const prefix = isHistory ? 'contractor-history' : 'contractor-assign';

	return (
		<div
			className="client-filters"
			role="region"
			aria-label={isHistory ? 'Filtry historii realizacji' : 'Filtry realizacji'}
		>
			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor={`${prefix}-status`}>
					Status realizacji:
				</label>
				<select
					id={`${prefix}-status`}
					className="client-filter-select"
					value={statusFilter}
					onChange={(e) =>
						onStatusFilterChange(e.target.value as 'ALL' | AssignmentStatus)
					}
				>
					<option value="ALL">Wszystkie statusy</option>
					{allowedStatuses.map((status) => (
						<option key={status} value={status}>
							{ASSIGNMENT_STATUS_LABELS[status]}
						</option>
					))}
				</select>
			</div>

			{categories.length > 0 && (
				<div className="client-filter-field">
					<label className="client-filter-label" htmlFor={`${prefix}-category`}>
						Kategoria usługi:
					</label>
					<select
						id={`${prefix}-category`}
						className="client-filter-select"
						value={categoryFilter}
						onChange={(e) => onCategoryFilterChange(e.target.value)}
					>
						<option value="">Wszystkie kategorie</option>
						{categories.map((cat) => (
							<option key={cat.id} value={String(cat.id)}>
								{cat.name}
							</option>
						))}
					</select>
				</div>
			)}

			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor={`${prefix}-from`}>
					Termin od:
				</label>
				<input
					id={`${prefix}-from`}
					type="date"
					className="role-filter-input"
					value={dateFrom}
					onChange={(e) => onDateFromChange(e.target.value)}
				/>
			</div>

			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor={`${prefix}-to`}>
					Termin do:
				</label>
				<input
					id={`${prefix}-to`}
					type="date"
					className="role-filter-input"
					value={dateTo}
					onChange={(e) => onDateToChange(e.target.value)}
				/>
			</div>

			{hasActiveFilters && (
				<div className="role-filter-actions">
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={onClearFilters}
					>
						Wyczyść filtry
					</button>
				</div>
			)}
		</div>
	);
}
