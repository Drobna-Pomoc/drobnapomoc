import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ConsentCheckbox, getFirstFormError } from '@/components/ui/form';
import { registerInputSchema, useRegister, type RegisterFormInput } from '@/lib/auth';
import { DEFAULT_DATA_PROCESSING_CLAUSE, useConsentPolicy } from '@/lib/consent-policy';

export interface RegisterFormProps {
	onSuccess?: () => void;
}

const REGISTER_FIELD_ORDER = [
	'email',
	'firstName',
	'lastName',
	'phone',
	'password',
	'confirmPassword',
	'dataProcessingConsent',
] as const;

const REGISTER_FIELDS: readonly {
	id: Exclude<keyof RegisterFormInput, 'dataProcessingConsent'>;
	label: string;
	type: string;
}[] = [
	{ id: 'email', label: 'E-mail: ', type: 'email' },
	{ id: 'firstName', label: 'Imię: ', type: 'text' },
	{ id: 'lastName', label: 'Nazwisko: ', type: 'text' },
	{ id: 'phone', label: 'Nr telefonu: ', type: 'tel' },
	{ id: 'password', label: 'Hasło: ', type: 'password' },
	{ id: 'confirmPassword', label: 'Powtórz hasło: ', type: 'password' },
];

export function RegisterForm({ onSuccess }: RegisterFormProps) {
	const registerMutation = useRegister();
	const { policy } = useConsentPolicy();
	const [serverError, setServerError] = useState<string | null>(null);

	const {
		register,
		control,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<RegisterFormInput>({
		resolver: zodResolver(registerInputSchema),
		defaultValues: {
			email: '',
			firstName: '',
			lastName: '',
			phone: '',
			password: '',
			confirmPassword: '',
			dataProcessingConsent: false,
		},
	});

	const onSubmit = async (values: RegisterFormInput) => {
		setServerError(null);
		try {
			await registerMutation.mutateAsync({
				email: values.email.trim(),
				password: values.password,
				firstName: values.firstName.trim(),
				lastName: values.lastName.trim(),
				phone: values.phone.replace(/\s+/g, ''),
				dataProcessingConsent: values.dataProcessingConsent,
			});
			onSuccess?.();
		} catch (err) {
			if (err instanceof Error) {
				setServerError(err.message);
			} else {
				setServerError('Wystąpił nieoczekiwany błąd podczas rejestracji');
			}
		}
	};

	const validationError = getFirstFormError(errors, REGISTER_FIELD_ORDER);
	const displayError = serverError ?? validationError;
	const busy = isSubmitting || registerMutation.isPending;

	return (
		<form className="register-form" noValidate onSubmit={handleSubmit(onSubmit)}>
			{displayError && (
				<p className="register-error" role="alert">
					{displayError}
				</p>
			)}
			<div className="register-fields-grid">
				{REGISTER_FIELDS.map(({ id, label, type }) => (
					<div className="register-field" key={id}>
						<label className="register-label" htmlFor={id}>
							{label}
						</label>
						<input
							className="register-input"
							type={type}
							id={id}
							{...register(id)}
						/>
					</div>
				))}
			</div>
			<Controller
				control={control}
				name="dataProcessingConsent"
				render={({ field }) => (
					<ConsentCheckbox
						id="register-consent"
						checked={field.value}
						onChange={field.onChange}
						clause={policy?.dataProcessingClause ?? DEFAULT_DATA_PROCESSING_CLAUSE}
						policyVersion={policy?.policyVersion}
						disabled={busy}
					/>
				)}
			/>
			<button className="register-submit-btn" type="submit" disabled={busy}>
				{busy ? 'Rejestracja...' : 'Zarejestruj się'}
			</button>
		</form>
	);
}
