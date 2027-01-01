import type { City, District, ServiceCategory } from '@/api/generated/dictionaries-model';
import type { ServiceRequestStatus } from '@/api/generated/service-requests-model';
import { ALL_SERVICE_REQUEST_STATUSES, SERVICE_REQUEST_STATUS_LABELS } from '../utils/constants';

export interface AdminRequestFiltersProps {
	categories: readonly ServiceCategory[];
	cities: readonly City[];
	availableDistricts: readonly District[];
	statusFilter: 'ALL' | ServiceRequestStatus;
	categoryFilter: string;
	cityFilter: string;
	districtFilter: string;
	clientSearch: string;
	clientIdFilter: string;
	availableFrom: string;
	availableTo: string;
	hasActiveFilters: boolean;
	onStatusChange: (value: 'ALL' | ServiceRequestStatus) => void;
	onCategoryChange: (value: string) => void;
	onCityChange: (value: string) => void;
	onDistrictChange: (value: string) => void;
	onClientSearchChange: (value: string) => void;
	onClientIdChange: (value: string) => void;
	onAvailableFromChange: (value: string) => void;
	onAvailableToChange: (value: string) => void;
	onClearFilters: () => void;
}

export function AdminRequestFilters({
	categories,
	cities,
	availableDistricts,
	statusFilter,
	categoryFilter,
	cityFilter,
	districtFilter,
	clientSearch,
	clientIdFilter,
	availableFrom,
	availableTo,
	hasActiveFilters,
	onStatusChange,
	onCategoryChange,
	onCityChange,
	onDistrictChange,
	onClientSearchChange,
	onClientIdChange,
	onAvailableFromChange,
	onAvailableToChange,
	onClearFilters,
}: AdminRequestFiltersProps) {
	return (
		<div className="client-filters" role="region" aria-label="Filtry zgłoszeń">
			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="admin-sr-status">
					Status:
				</label>
				<select
					id="admin-sr-status"
					className="client-filter-select"
					value={statusFilter}
					onChange={(e) => onStatusChange(e.target.value as 'ALL' | ServiceRequestStatus)}
				>
					<option value="ALL">Wszystkie statusy</option>
					{ALL_SERVICE_REQUEST_STATUSES.map((status) => (
						<option key={status} value={status}>
							{SERVICE_REQUEST_STATUS_LABELS[status]}
						</option>
					))}
				</select>
			</div>

			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="admin-sr-category">
					Kategoria:
				</label>
				<select
					id="admin-sr-category"
					className="client-filter-select"
					value={categoryFilter}
					onChange={(e) => onCategoryChange(e.target.value)}
				>
					<option value="">Wszystkie kategorie</option>
					{categories.map((cat) => (
						<option key={cat.id} value={String(cat.id)}>
							{cat.name}
						</option>
					))}
				</select>
			</div>

			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="admin-sr-city">
					Miasto:
				</label>
				<select
					id="admin-sr-city"
					className="client-filter-select"
					value={cityFilter}
					onChange={(e) => onCityChange(e.target.value)}
				>
					<option value="">Wszystkie miasta</option>
					{cities.map((city) => (
						<option key={city.id} value={String(city.id)}>
							{city.name}
						</option>
					))}
				</select>
			</div>

			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="admin-sr-district">
					Dzielnica:
				</label>
				<select
					id="admin-sr-district"
					className="client-filter-select"
					value={districtFilter}
					onChange={(e) => onDistrictChange(e.target.value)}
				>
					<option value="">Wszystkie dzielnice</option>
					{availableDistricts.map((district) => (
						<option key={district.id} value={String(district.id)}>
							{district.name}
						</option>
					))}
				</select>
			</div>

			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="admin-sr-client">
					Klient (imię, nazwisko lub telefon):
				</label>
				<input
					id="admin-sr-client"
					type="search"
					className="role-filter-input"
					placeholder="min. 2 znaki..."
					value={clientSearch}
					onChange={(e) => onClientSearchChange(e.target.value)}
				/>
			</div>

			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="admin-sr-client-id">
					ID profilu odbiorcy:
				</label>
				<input
					id="admin-sr-client-id"
					type="number"
					min={1}
					className="role-filter-input"
					placeholder="np. 15"
					value={clientIdFilter}
					onChange={(e) => onClientIdChange(e.target.value)}
				/>
			</div>

			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="admin-sr-from">
					Termin od:
				</label>
				<input
					id="admin-sr-from"
					type="date"
					className="role-filter-input"
					value={availableFrom}
					onChange={(e) => onAvailableFromChange(e.target.value)}
				/>
			</div>

			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="admin-sr-to">
					Termin do:
				</label>
				<input
					id="admin-sr-to"
					type="date"
					className="role-filter-input"
					value={availableTo}
					onChange={(e) => onAvailableToChange(e.target.value)}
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
