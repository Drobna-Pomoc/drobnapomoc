import type { City, District, ServiceCategory } from '@/api/generated/dictionaries-model';

export interface ContractorRequestFiltersProps {
	categories: readonly ServiceCategory[];
	cities: readonly City[];
	availableDistricts: readonly District[];
	categoryFilter: string;
	cityFilter: string;
	districtFilter: string;
	availableFrom: string;
	availableTo: string;
	profileOnlyFilter: boolean;
	hasProfilePreferences: boolean;
	hasActiveFilters: boolean;
	onCategoryChange: (value: string) => void;
	onCityChange: (value: string) => void;
	onDistrictChange: (value: string) => void;
	onAvailableFromChange: (value: string) => void;
	onAvailableToChange: (value: string) => void;
	onToggleProfileOnly: () => void;
	onClearFilters: () => void;
}

export function ContractorRequestFilters({
	categories,
	cities,
	availableDistricts,
	categoryFilter,
	cityFilter,
	districtFilter,
	availableFrom,
	availableTo,
	profileOnlyFilter,
	hasProfilePreferences,
	hasActiveFilters,
	onCategoryChange,
	onCityChange,
	onDistrictChange,
	onAvailableFromChange,
	onAvailableToChange,
	onToggleProfileOnly,
	onClearFilters,
}: ContractorRequestFiltersProps) {
	return (
		<div className="client-filters" role="region" aria-label="Filtry dostępnych zleceń">
			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="contractor-sr-category">
					Kategoria usługi:
				</label>
				<select
					id="contractor-sr-category"
					className="client-filter-select"
					value={categoryFilter}
					disabled={profileOnlyFilter}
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
				<label className="client-filter-label" htmlFor="contractor-sr-city">
					Miasto:
				</label>
				<select
					id="contractor-sr-city"
					className="client-filter-select"
					value={cityFilter}
					disabled={profileOnlyFilter}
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
				<label className="client-filter-label" htmlFor="contractor-sr-district">
					Dzielnica:
				</label>
				<select
					id="contractor-sr-district"
					className="client-filter-select"
					value={districtFilter}
					disabled={profileOnlyFilter}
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
				<label className="client-filter-label" htmlFor="contractor-sr-from">
					Dostępność od:
				</label>
				<input
					id="contractor-sr-from"
					type="date"
					className="role-filter-input"
					value={availableFrom}
					onChange={(e) => onAvailableFromChange(e.target.value)}
				/>
			</div>

			<div className="client-filter-field">
				<label className="client-filter-label" htmlFor="contractor-sr-to">
					Dostępność do:
				</label>
				<input
					id="contractor-sr-to"
					type="date"
					className="role-filter-input"
					value={availableTo}
					onChange={(e) => onAvailableToChange(e.target.value)}
				/>
			</div>

			<div className="role-filter-actions">
				{hasProfilePreferences && (
					<button
						type="button"
						className={`cc-btn ${profileOnlyFilter ? 'cc-btn-primary' : 'cc-btn-secondary'}`}
						onClick={onToggleProfileOnly}
					>
						{profileOnlyFilter
							? '✓ Dopasowane do profilu'
							: 'Dopasuj do mojego profilu'}
					</button>
				)}
				{hasActiveFilters && (
					<button
						type="button"
						className="cc-btn cc-btn-secondary"
						onClick={onClearFilters}
					>
						Wyczyść filtry
					</button>
				)}
			</div>
		</div>
	);
}
