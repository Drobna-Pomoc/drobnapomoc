import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import type {
	CaregiverClientInput,
	UpdateCaregiverClientInput,
} from '@/api/generated/caregivers-model';
import type { City } from '@/api/generated/dictionaries-model';
import {
	AddressFields,
	getFirstFormError,
	type AddressFieldValues,
} from '@/components/ui/form';
import { getErrorMessage } from '@/lib/api-client';
import { CLIENT_PHONE_PATTERN, POSTAL_CODE_PATTERN } from '@/utils/format';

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

const FIELD_ORDER = [
	'firstName',
	'lastName',
	'phone',
	'districtId',
	'street',
	'houseNumber',
	'postalCode',
] as const;

function buildCaregiverClientSchema(requirePhone: boolean) {
	return z.object({
		firstName: z.string().refine((v) => v.trim().length > 0, 'Podaj imię podopiecznego'),
		lastName: z.string().refine((v) => v.trim().length > 0, 'Podaj nazwisko podopiecznego'),
		phone: requirePhone
			? z
					.string()
					.refine(
						(v) => CLIENT_PHONE_PATTERN.test(v.replace(/\s+/g, '')),
						'Podaj poprawny numer telefonu (9 cyfr, opcjonalnie z +48)'
					)
			: z.string(),
		cityId: z.string(),
		districtId: z.string().min(1, 'Wybierz dzielnicę'),
		street: z.string().refine((v) => v.trim().length > 0, 'Podaj ulicę'),
		houseNumber: z.string().refine((v) => v.trim().length > 0, 'Podaj numer domu'),
		apartmentNumber: z.string(),
		postalCode: z
			.string()
			.refine(
				(v) => POSTAL_CODE_PATTERN.test(v.trim()),
				'Podaj kod pocztowy w formacie XX-XXX'
			),
	});
}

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

export type CaregiverClientFormProps =
	| CaregiverClientFormCreateProps
	| CaregiverClientFormEditProps;

export function CaregiverClientForm(props: CaregiverClientFormProps) {
	const { mode, idPrefix, cities, onCancel } = props;
	const initialValues = props.initialValues ?? EMPTY_CLIENT_FORM_VALUES;
	const defaultCityId = cities.length === 1 ? String(cities[0].id) : '';
	const isCreate = mode === 'create';

	const [serverError, setServerError] = useState<string | null>(null);

	const {
		register,
		control,
		setValue,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<CaregiverClientFormValues>({
		resolver: zodResolver(buildCaregiverClientSchema(isCreate)),
		defaultValues: {
			...initialValues,
			cityId: initialValues.cityId || defaultCityId,
		},
	});

	const watchedValues = useWatch({ control });
	const effectiveCityId = (watchedValues.cityId ?? '') || defaultCityId;

	const handleAddressChange = (patch: Partial<AddressFieldValues>) => {
		for (const [key, value] of Object.entries(patch) as [
			keyof AddressFieldValues,
			string | undefined,
		][]) {
			if (value !== undefined) {
				setValue(key, value);
			}
		}
	};

	const onValidSubmit = async (values: CaregiverClientFormValues) => {
		setServerError(null);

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
			setServerError(getErrorMessage(err));
		}
	};

	const validationError = getFirstFormError(errors, FIELD_ORDER);
	const displayError = serverError ?? validationError;

	return (
		<form
			className={isCreate ? 'cc-form-card' : 'cc-edit-form'}
			noValidate
			onSubmit={handleSubmit(onValidSubmit)}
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

			{displayError && (
				<p className="cc-form-error" role="alert">
					{displayError}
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
						{...register('firstName')}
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
						{...register('lastName')}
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
						placeholder="+48600123456"
						{...register('phone')}
					/>
				</div>
			)}

			<AddressFields
				idPrefix={idPrefix}
				cities={cities}
				values={{
					cityId: effectiveCityId,
					districtId: watchedValues.districtId ?? '',
					street: watchedValues.street ?? '',
					houseNumber: watchedValues.houseNumber ?? '',
					apartmentNumber: watchedValues.apartmentNumber ?? '',
					postalCode: watchedValues.postalCode ?? '',
				}}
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
