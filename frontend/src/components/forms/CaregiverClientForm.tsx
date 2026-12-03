import { useState } from 'react';
import type { FormEvent } from 'react';
import type {
	CaregiverClientInput,
	UpdateCaregiverClientInput,
} from '../../api/generated/caregivers-model';
import type { City } from '../../api/generated/dictionaries-model';
import { getErrorMessage } from '../../services/apiHelpers';
import { validateCaregiverClientInput } from '../../utils/validators';
import AddressFields from './AddressFields';
import type { AddressFieldValues } from './AddressFields';

export interface CaregiverClientFormValues extends AddressFieldValues {
	firstName: string;
	lastName: string;
	phone: string;
}

const EMPTY_CLIENT_FORM_VALUES: CaregiverClientFormValues = {
	firstName: '',
	lastName: '',
	phone: '',
	cityId: '',
	districtId: '',
	street: '',
	houseNumber: '',
	apartmentNumber: '',
	postalCode: '',
};

interface CaregiverClientFormCreateProps {
	mode: 'create';
	idPrefix: string;
	cities: readonly City[];
	initialValues?: CaregiverClientFormValues;
	onSubmit: (payload: CaregiverClientInput) => Promise<void>;
	onCancel: () => void;
}

interface CaregiverClientFormEditProps {
	mode: 'edit';
	idPrefix: string;
	cities: readonly City[];
	initialValues: CaregiverClientFormValues;
	readonlyPhone: string;
	ariaLabel: string;
	onSubmit: (payload: UpdateCaregiverClientInput) => Promise<void>;
	onCancel: () => void;
}

type CaregiverClientFormProps = CaregiverClientFormCreateProps | CaregiverClientFormEditProps;

function CaregiverClientForm(props: CaregiverClientFormProps) {
	const { mode, idPrefix, cities, onCancel } = props;
	const initialValues = props.initialValues ?? EMPTY_CLIENT_FORM_VALUES;
	const defaultCityId = cities.length === 1 ? String(cities[0].id) : '';

	const [values, setValues] = useState<CaregiverClientFormValues>(() => ({
		...initialValues,
		cityId: initialValues.cityId || defaultCityId,
	}));
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const effectiveCityId = values.cityId || defaultCityId;

	const handleAddressChange = (patch: Partial<AddressFieldValues>) => {
		setValues((prev) => ({ ...prev, ...patch }));
	};

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();
		setError(null);

		const validationError = validateCaregiverClientInput(values, {
			requirePhone: mode === 'create',
		});
		if (validationError) {
			setError(validationError);
			return;
		}

		const trimmedApartment = values.apartmentNumber.trim();
		const basePayload: UpdateCaregiverClientInput = {
			firstName: values.firstName.trim(),
			lastName: values.lastName.trim(),
			street: values.street.trim(),
			houseNumber: values.houseNumber.trim(),
			postalCode: values.postalCode.trim(),
			districtId: Number(values.districtId),
			...(trimmedApartment ? { apartmentNumber: trimmedApartment } : {}),
		};

		setIsSubmitting(true);
		try {
			if (props.mode === 'create') {
				await props.onSubmit({
					...basePayload,
					phone: values.phone.replace(/\s+/g, ''),
				});
			} else {
				await props.onSubmit(basePayload);
			}
		} catch (err) {
			setError(getErrorMessage(err));
		} finally {
			setIsSubmitting(false);
		}
	};

	const isCreate = mode === 'create';

	return (
		<form
			className={isCreate ? 'cc-form-card' : 'cc-edit-form'}
			onSubmit={handleSubmit}
			aria-label={isCreate ? 'Formularz dodawania podopiecznego' : props.ariaLabel}
		>
			{isCreate && (
				<>
					<h3 className="cc-form-title">Nowy podopieczny</h3>
					<p className="cc-form-hint">
						Wpisz dane seniora. Na podany numer telefonu wyślemy jednorazowy link SMS do
						potwierdzenia zgody na reprezentację.
					</p>
				</>
			)}

			{error && (
				<p className="cc-form-error" role="alert">
					{error}
				</p>
			)}

			{props.mode === 'edit' && (
				<p className="cc-phone-readonly-note">
					Numer telefonu (<strong>{props.readonlyPhone}</strong>) nie może zostać zmieniony
					w istniejącym powiązaniu.
				</p>
			)}

			<div className="sr-grid-2">
				<div className="sr-field">
					<label className="sr-label" htmlFor={`${idPrefix}-firstName`}>
						Imię:
					</label>
					<input
						className="sr-input"
						id={`${idPrefix}-firstName`}
						type="text"
						value={values.firstName}
						onChange={(e) =>
							setValues((prev) => ({ ...prev, firstName: e.target.value }))
						}
					/>
				</div>

				<div className="sr-field">
					<label className="sr-label" htmlFor={`${idPrefix}-lastName`}>
						Nazwisko:
					</label>
					<input
						className="sr-input"
						id={`${idPrefix}-lastName`}
						type="text"
						value={values.lastName}
						onChange={(e) =>
							setValues((prev) => ({ ...prev, lastName: e.target.value }))
						}
					/>
				</div>
			</div>

			{isCreate && (
				<div className="sr-field">
					<label className="sr-label" htmlFor={`${idPrefix}-phone`}>
						Nr telefonu podopiecznego:
					</label>
					<input
						className="sr-input"
						id={`${idPrefix}-phone`}
						type="tel"
						value={values.phone}
						onChange={(e) => setValues((prev) => ({ ...prev, phone: e.target.value }))}
						placeholder="+48600123456"
					/>
				</div>
			)}

			<AddressFields
				idPrefix={idPrefix}
				cities={cities}
				values={{ ...values, cityId: effectiveCityId }}
				onChange={handleAddressChange}
			/>

			<div className="cc-form-actions">
				<button
					type="button"
					className="cc-btn cc-btn-secondary"
					onClick={onCancel}
					disabled={isSubmitting}
				>
					Anuluj
				</button>
				<button type="submit" className="cc-btn cc-btn-primary" disabled={isSubmitting}>
					{isCreate
						? isSubmitting
							? 'Wysyłanie zaproszenia...'
							: 'Wyślij zaproszenie'
						: isSubmitting
							? 'Zapisywanie...'
							: 'Zapisz zmiany'}
				</button>
			</div>
		</form>
	);
}

export default CaregiverClientForm;
