import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { getFirstFormError } from '@/components/ui/form';
import { loginInputSchema, useLogin, type LoginFormInput } from '@/lib/auth';

export interface LoginFormProps {
	onSuccess?: () => void;
}

const LOGIN_FIELD_ORDER = ['email', 'password'] as const;

export function LoginForm({ onSuccess }: LoginFormProps) {
	const loginMutation = useLogin();
	const [serverError, setServerError] = useState<string | null>(null);

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<LoginFormInput>({
		resolver: zodResolver(loginInputSchema),
		defaultValues: {
			email: '',
			password: '',
		},
	});

	const onSubmit = async (values: LoginFormInput) => {
		setServerError(null);
		try {
			await loginMutation.mutateAsync({
				email: values.email.trim(),
				password: values.password,
			});
			onSuccess?.();
		} catch (err) {
			if (err instanceof Error) {
				setServerError(err.message);
			} else {
				setServerError('Wystąpił nieoczekiwany błąd');
			}
		}
	};

	const validationError = getFirstFormError(errors, LOGIN_FIELD_ORDER);
	const displayError = serverError ?? validationError;
	const busy = isSubmitting || loginMutation.isPending;

	return (
		<form className="login-form" noValidate onSubmit={handleSubmit(onSubmit)}>
			{displayError && (
				<p className="login-error" role="alert">
					{displayError}
				</p>
			)}
			<div className="form-group">
				<label className="form-label" htmlFor="email">
					E-mail:{' '}
				</label>
				<input
					className="form-input"
					type="email"
					id="email"
					{...register('email')}
				/>
			</div>
			<div className="form-group">
				<label className="form-label" htmlFor="password">
					Hasło:{' '}
				</label>
				<input
					className="form-input"
					type="password"
					id="password"
					{...register('password')}
				/>
			</div>
			<button className="login-submit-btn" type="submit" disabled={busy}>
				{busy ? 'Logowanie...' : 'Zaloguj się'}
			</button>
		</form>
	);
}
