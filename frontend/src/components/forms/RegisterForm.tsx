import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './RegisterForm.css';

const PHONE_PATTERN = /^\+?[0-9]{9,15}$/;

function validateRegisterForm(
	email: string,
	firstName: string,
	lastName: string,
	phone: string,
	password: string,
	confirmPassword: string,
): string | null {
	if (!email) {
		return 'Podaj adres e-mail';
	}
	if (!firstName) {
		return 'Podaj imię';
	}
	if (!lastName) {
		return 'Podaj nazwisko';
	}
	if (!PHONE_PATTERN.test(phone)) {
		return 'Podaj poprawny numer telefonu (9-15 cyfr, opcjonalnie z +)';
	}
	if (password.length < 8) {
		return 'Hasło musi mieć przynajmniej 8 znaków';
	}
	if (password !== confirmPassword) {
		return 'Hasła nie są zgodne';
	}
	return null;
}

function RegisterForm() {
	const { register } = useAuth();
	const [email, setEmail] = useState('');
	const [firstName, setFirstName] = useState('');
	const [lastName, setLastName] = useState('');
	const [phone, setPhone] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [password, setPassword] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const navigate = useNavigate();

	const fields = [
		{ id: 'email', label: 'E-mail: ', type: 'email', value: email, setter: setEmail },
		{ id: 'firstName', label: 'Imię: ', type: 'text', value: firstName, setter: setFirstName },
		{ id: 'lastName', label: 'Nazwisko: ', type: 'text', value: lastName, setter: setLastName },
		{ id: 'phone', label: 'Nr telefonu: ', type: 'tel', value: phone, setter: setPhone },
		{ id: 'password', label: 'Hasło: ', type: 'password', value: password, setter: setPassword },
		{ id: 'confirmPassword', label: 'Powtórz hasło: ', type: 'password', value: confirmPassword, setter: setConfirmPassword },
	];

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setError(null);

		const trimmedEmail = email.trim();
		const trimmedFirstName = firstName.trim();
		const trimmedLastName = lastName.trim();
		const normalizedPhone = phone.replace(/\s+/g, '');

		const validationError = validateRegisterForm(
			trimmedEmail,
			trimmedFirstName,
			trimmedLastName,
			normalizedPhone,
			password,
			confirmPassword,
		);
		if (validationError) {
			setError(validationError);
			return;
		}

		setIsSubmitting(true);
		try {
			await register({
				email: trimmedEmail,
				password,
				firstName: trimmedFirstName,
				lastName: trimmedLastName,
				phone: normalizedPhone,
			});
			navigate('/dashboard');
		} catch (err) {
			if (err instanceof Error) {
				setError(err.message);
			} else {
				setError('Wystąpił nieoczekiwany błąd podczas rejestracji');
			}
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<form className="register-form" onSubmit={handleSubmit}>
			{error && (
				<p className="register-error" role="alert">
					{error}
				</p>
			)}
			<div className="register-fields-grid">
				{fields.map(({ id, label, type, value, setter }) => (
					<div className="register-field" key={id}>
						<label className="register-label" htmlFor={id}>
							{label}
						</label>
						<input
							className="register-input"
							type={type}
							name={id}
							id={id}
							value={value}
							onChange={(e) => setter(e.target.value)}
						/>
					</div>
				))}
			</div>
			<button
				className="register-submit-btn"
				type="submit"
				disabled={isSubmitting}
			>
				{isSubmitting ? 'Rejestracja...' : 'Zarejestruj się'}
			</button>
		</form>
	);
}

export default RegisterForm;
