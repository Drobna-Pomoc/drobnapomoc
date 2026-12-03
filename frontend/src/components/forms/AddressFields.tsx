import type { City } from '../../api/generated/dictionaries-model';

export interface AddressFieldValues {
	cityId: string;
	districtId: string;
	street: string;
	houseNumber: string;
	apartmentNumber: string;
	postalCode: string;
}

interface AddressFieldsProps {
	idPrefix: string;
	cities: readonly City[];
	values: AddressFieldValues;
	onChange: (patch: Partial<AddressFieldValues>) => void;
}

function AddressFields({ idPrefix, cities, values, onChange }: AddressFieldsProps) {
	const selectedCity = cities.find((city) => String(city.id) === values.cityId);
	const districts = selectedCity?.districts ?? [];

	const handleCityChange = (nextCityId: string) => {
		onChange({ cityId: nextCityId, districtId: '' });
	};

	return (
		<>
			<div className="sr-grid-2">
				<div className="sr-field">
					<label className="sr-label" htmlFor={`${idPrefix}-city`}>
						Miasto:
					</label>
					<select
						className="sr-input"
						id={`${idPrefix}-city`}
						name="cityId"
						value={values.cityId}
						onChange={(e) => handleCityChange(e.target.value)}
					>
						<option value="">-- Wybierz miasto --</option>
						{cities.map((city) => (
							<option key={city.id} value={String(city.id)}>
								{city.name}
							</option>
						))}
					</select>
				</div>

				<div className="sr-field">
					<label className="sr-label" htmlFor={`${idPrefix}-district`}>
						Dzielnica:
					</label>
					<select
						className="sr-input"
						id={`${idPrefix}-district`}
						name="districtId"
						value={values.districtId}
						onChange={(e) => onChange({ districtId: e.target.value })}
						disabled={districts.length === 0}
					>
						<option value="">-- Wybierz dzielnicę --</option>
						{districts.map((district) => (
							<option key={district.id} value={String(district.id)}>
								{district.name}
							</option>
						))}
					</select>
				</div>
			</div>

			<div className="sr-field">
				<label className="sr-label" htmlFor={`${idPrefix}-street`}>
					Ulica:
				</label>
				<input
					className="sr-input"
					type="text"
					id={`${idPrefix}-street`}
					name="street"
					value={values.street}
					onChange={(e) => onChange({ street: e.target.value })}
					placeholder="ul. Lipowa"
				/>
			</div>

			<div className="sr-grid-3">
				<div className="sr-field">
					<label className="sr-label" htmlFor={`${idPrefix}-houseNumber`}>
						Nr domu:
					</label>
					<input
						className="sr-input"
						type="text"
						id={`${idPrefix}-houseNumber`}
						name="houseNumber"
						value={values.houseNumber}
						onChange={(e) => onChange({ houseNumber: e.target.value })}
					/>
				</div>

				<div className="sr-field">
					<label className="sr-label" htmlFor={`${idPrefix}-apartmentNumber`}>
						Nr mieszkania:
					</label>
					<input
						className="sr-input"
						type="text"
						id={`${idPrefix}-apartmentNumber`}
						name="apartmentNumber"
						value={values.apartmentNumber}
						onChange={(e) => onChange({ apartmentNumber: e.target.value })}
						placeholder="opcjonalnie"
					/>
				</div>

				<div className="sr-field">
					<label className="sr-label" htmlFor={`${idPrefix}-postalCode`}>
						Kod pocztowy:
					</label>
					<input
						className="sr-input"
						type="text"
						id={`${idPrefix}-postalCode`}
						name="postalCode"
						value={values.postalCode}
						onChange={(e) => onChange({ postalCode: e.target.value })}
						placeholder="00-001"
					/>
				</div>
			</div>
		</>
	);
}

export default AddressFields;
