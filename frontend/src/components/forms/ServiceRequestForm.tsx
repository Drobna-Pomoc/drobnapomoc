import { useState, useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getCsrfToken } from '../../api/csrf';
import { listCities, listServiceCategories } from '../../api/generated/dictionaries';
import type { City, ServiceCategory } from '../../api/generated/dictionaries-model';
import { createServiceRequest } from '../../api/generated/service-requests';
import type {
	CreateServiceRequestInput,
	NotifyTarget,
	ServiceRequest,
} from '../../api/generated/service-requests-model';
import DateTimePicker from './DateTimePicker';
import './ServiceRequestForm.css';

const CLIENT_PHONE_PATTERN = /^(\+48)?[0-9]{9}$/;
const POSTAL_CODE_PATTERN = /^[0-9]{2}-[0-9]{3}$/;
const SERVER_CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';

interface ServiceRequestValidationInput {
	categoryId: string;
	description: string;
	firstName: string;
	lastName: string;
	phone: string;
	street: string;
	houseNumber: string;
	postalCode: string;
	districtId: string;
	preferredFrom: string;
	preferredTo: string;
}

function validateServiceRequestForm(input: ServiceRequestValidationInput): string | null {
	if (!input.categoryId) {
		return 'Wybierz kategorię usługi';
	}
	if (input.description.length < 10) {
		return 'Opis zlecenia musi mieć przynajmniej 10 znaków';
	}
	if (!input.firstName) {
		return 'Podaj imię osoby, dla której jest zlecenie';
	}
	if (!input.lastName) {
		return 'Podaj nazwisko osoby, dla której jest zlecenie';
	}
	if (!CLIENT_PHONE_PATTERN.test(input.phone)) {
		return 'Podaj poprawny numer telefonu (9 cyfr, opcjonalnie z +48)';
	}
	if (!input.street) {
		return 'Podaj ulicę';
	}
	if (!input.houseNumber) {
		return 'Podaj numer domu';
	}
	if (!POSTAL_CODE_PATTERN.test(input.postalCode)) {
		return 'Podaj kod pocztowy w formacie XX-XXX';
	}
	if (!input.districtId) {
		return 'Wybierz dzielnicę';
	}
	if (
		input.preferredFrom &&
		input.preferredTo &&
		new Date(input.preferredTo) < new Date(input.preferredFrom)
	) {
		return 'Koniec preferowanego terminu nie może być wcześniej niż jego początek';
	}
	return null;
}

function formatPln(minor: number): string {
	const zl = minor / 100;
	return Number.isInteger(zl) ? `${zl} zł` : `${zl.toFixed(2).replace('.', ',')} zł`;
}

interface ServiceRequestFormProps {
	showDashboardLinkOnSuccess?: boolean;
	onCreated?: (request: ServiceRequest) => void;
}

function ServiceRequestForm({
	showDashboardLinkOnSuccess = false,
	onCreated,
}: ServiceRequestFormProps) {
	const { user } = useAuth();
	const formRef = useRef<HTMLFormElement>(null);

	const defaultNotifyTarget: NotifyTarget =
		user?.roles.includes('CAREGIVER') && !user.roles.includes('CLIENT')
			? 'CAREGIVER'
			: 'CLIENT';

	const [categories, setCategories] = useState<ServiceCategory[]>([]);
	const [cities, setCities] = useState<City[]>([]);
	const [isLoadingDictionaries, setIsLoadingDictionaries] = useState(true);
	const [dictionariesError, setDictionariesError] = useState<string | null>(null);

	const [categoryId, setCategoryId] = useState('');
	const [description, setDescription] = useState('');
	const [firstNameInput, setFirstNameInput] = useState<string | null>(null);
	const [lastNameInput, setLastNameInput] = useState<string | null>(null);
	const [phoneInput, setPhoneInput] = useState<string | null>(null);
	const [street, setStreet] = useState('');
	const [houseNumber, setHouseNumber] = useState('');
	const [apartmentNumber, setApartmentNumber] = useState('');
	const [postalCode, setPostalCode] = useState('');
	const [cityId, setCityId] = useState('');
	const [districtId, setDistrictId] = useState('');
	const [preferredFrom, setPreferredFrom] = useState('');
	const [preferredTo, setPreferredTo] = useState('');
	const [notifyTargetOverride, setNotifyTargetOverride] = useState<NotifyTarget | null>(null);

	const firstName = firstNameInput ?? user?.firstName ?? '';
	const lastName = lastNameInput ?? user?.lastName ?? '';
	const phone = phoneInput ?? user?.phone ?? '';
	const notifyTarget: NotifyTarget = user
		? (notifyTargetOverride ?? defaultNotifyTarget)
		: 'CLIENT';

	const [error, setError] = useState<string | null>(null);
	const [createdRequest, setCreatedRequest] = useState<ServiceRequest | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const scrollToFormTop = () => {
		formRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
	};

	useEffect(() => {
		let cancelled = false;

		void Promise.all([listServiceCategories(), listCities()])
			.then(([categoriesRes, citiesRes]) => {
				if (cancelled) {
					return;
				}
				if (categoriesRes.status === 200 && citiesRes.status === 200) {
					const loadedCities = citiesRes.data.data;
					setCategories(categoriesRes.data.data);
					setCities(loadedCities);
					if (loadedCities.length === 1) {
						setCityId(String(loadedCities[0].id));
					}
				} else {
					setDictionariesError('Nie udało się pobrać listy kategorii i lokalizacji.');
				}
			})
			.catch(() => {
				if (!cancelled) {
					setDictionariesError('Nie udało się połączyć z serwerem, aby pobrać słowniki.');
				}
			})
			.finally(() => {
				if (!cancelled) {
					setIsLoadingDictionaries(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, []);

	const selectedCity = cities.find((city) => String(city.id) === cityId);
	const districts = selectedCity?.districts ?? [];

	const handleCityChange = (nextCityId: string) => {
		setCityId(nextCityId);
		setDistrictId('');
	};

	const resetRequestFields = () => {
		setCategoryId('');
		setDescription('');
		setStreet('');
		setHouseNumber('');
		setApartmentNumber('');
		setPostalCode('');
		setDistrictId('');
		setPreferredFrom('');
		setPreferredTo('');
	};

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setError(null);
		setCreatedRequest(null);

		const trimmedDescription = description.trim();
		const trimmedFirstName = firstName.trim();
		const trimmedLastName = lastName.trim();
		const normalizedPhone = phone.replace(/\s+/g, '');
		const trimmedStreet = street.trim();
		const trimmedHouseNumber = houseNumber.trim();
		const trimmedApartmentNumber = apartmentNumber.trim();
		const trimmedPostalCode = postalCode.trim();

		const validationError = validateServiceRequestForm({
			categoryId,
			description: trimmedDescription,
			firstName: trimmedFirstName,
			lastName: trimmedLastName,
			phone: normalizedPhone,
			street: trimmedStreet,
			houseNumber: trimmedHouseNumber,
			postalCode: trimmedPostalCode,
			districtId,
			preferredFrom,
			preferredTo,
		});

		if (validationError) {
			setError(validationError);
			scrollToFormTop();
			return;
		}

		const payload: CreateServiceRequestInput = {
			categoryId: Number(categoryId),
			description: trimmedDescription,
			dataProcessingConsent: true,
			notifyTarget,
			client: {
				firstName: trimmedFirstName,
				lastName: trimmedLastName,
				phone: normalizedPhone,
				street: trimmedStreet,
				houseNumber: trimmedHouseNumber,
				postalCode: trimmedPostalCode,
				districtId: Number(districtId),
				...(trimmedApartmentNumber ? { apartmentNumber: trimmedApartmentNumber } : {}),
			},
			...(preferredFrom ? { preferredFrom: new Date(preferredFrom).toISOString() } : {}),
			...(preferredTo ? { preferredTo: new Date(preferredTo).toISOString() } : {}),
		};

		const csrfToken = getCsrfToken();
		const headers: Record<string, string> = csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};

		setIsSubmitting(true);
		try {
			const response = await createServiceRequest(payload, { headers });
			if (response.status === 201) {
				setCreatedRequest(response.data);
				resetRequestFields();
				onCreated?.(response.data);
			} else if (response.status >= 500) {
				setError(SERVER_CONNECTION_ERROR);
			} else {
				const firstFieldError =
					'errors' in response.data ? response.data.errors?.[0]?.message : undefined;
				setError(firstFieldError || response.data.message || 'Nie udało się wysłać zlecenia');
			}
		} catch {
			setError(SERVER_CONNECTION_ERROR);
		} finally {
			setIsSubmitting(false);
			scrollToFormTop();
		}
	};

	if (isLoadingDictionaries) {
		return <p className="sr-form-loading">Ładowanie formularza...</p>;
	}

	if (dictionariesError) {
		return (
			<p className="sr-form-error" role="alert">
				{dictionariesError}
			</p>
		);
	}

	return (
		<form ref={formRef} className="sr-form" onSubmit={handleSubmit}>
			{error && (
				<p className="sr-form-error" role="alert">
					{error}
				</p>
			)}

			{createdRequest && (
				<div className="sr-form-success" role="status">
					<p>Zlecenie #{createdRequest.id} zostało przyjęte!</p>
					{createdRequest.estimateMinMinor != null &&
						createdRequest.estimateMaxMinor != null && (
							<p className="sr-form-estimate">
								Szacunkowy koszt usługi:{' '}
								<strong>
									{formatPln(createdRequest.estimateMinMinor)} –{' '}
									{formatPln(createdRequest.estimateMaxMinor)}
								</strong>
							</p>
						)}
					{!user && (
						<div className="sr-form-success-info">
							<p>
								Informacje o ofertach wykonawców oraz dalsze kroki wyślemy SMS-em na podany numer telefonu.
							</p>
							<p className="sr-form-success-actions">
								Chcesz wygodnie śledzić swoje zlecenia w jednym miejscu?{' '}
								<Link to="/register" className="sr-form-success-link">
									Załóż konto
								</Link>{' '}
								lub{' '}
								<Link to="/login" className="sr-form-success-link">
									Zaloguj się
								</Link>
								.
							</p>
						</div>
					)}
					{user && showDashboardLinkOnSuccess && (
						<p className="sr-form-success-actions">
							<Link to="/dashboard" className="sr-form-success-link">
								Przejdź do panelu użytkownika
							</Link>
						</p>
					)}
				</div>
			)}

			<fieldset className="sr-form-section">
				<legend className="sr-form-legend">Szczegóły zlecenia</legend>

				<div className="sr-field">
					<label className="sr-label" htmlFor="sr-category">
						Kategoria usługi:
					</label>
					<select
						className="sr-input"
						id="sr-category"
						name="categoryId"
						value={categoryId}
						onChange={(e) => setCategoryId(e.target.value)}
					>
						<option value="">-- Wybierz kategorię --</option>
						{categories.map((category) => (
							<option key={category.id} value={String(category.id)}>
								{category.name}
							</option>
						))}
					</select>
				</div>

				<div className="sr-field">
					<label className="sr-label" htmlFor="sr-description">
						Opis problemu:
					</label>
					<textarea
						className="sr-input sr-textarea"
						id="sr-description"
						name="description"
						rows={4}
						value={description}
						onChange={(e) => setDescription(e.target.value)}
						placeholder="Opisz krótko, jakiej pomocy potrzebujesz (min. 10 znaków)..."
					/>
				</div>
			</fieldset>

			<fieldset className="sr-form-section">
				<legend className="sr-form-legend">Osoba, dla której jest zlecenie</legend>

				<div className="sr-grid-2">
					<div className="sr-field">
						<label className="sr-label" htmlFor="sr-firstName">
							Imię:
						</label>
						<input
							className="sr-input"
							type="text"
							id="sr-firstName"
							name="firstName"
							value={firstName}
							onChange={(e) => setFirstNameInput(e.target.value)}
						/>
					</div>

					<div className="sr-field">
						<label className="sr-label" htmlFor="sr-lastName">
							Nazwisko:
						</label>
						<input
							className="sr-input"
							type="text"
							id="sr-lastName"
							name="lastName"
							value={lastName}
							onChange={(e) => setLastNameInput(e.target.value)}
						/>
					</div>
				</div>

				<div className="sr-field">
					<label className="sr-label" htmlFor="sr-phone">
						Nr telefonu:
					</label>
					<input
						className="sr-input"
						type="tel"
						id="sr-phone"
						name="phone"
						value={phone}
						onChange={(e) => setPhoneInput(e.target.value)}
						placeholder="+48600123456"
					/>
				</div>
			</fieldset>

			<fieldset className="sr-form-section">
				<legend className="sr-form-legend">Adres wykonania usługi</legend>

				<div className="sr-grid-2">
					<div className="sr-field">
						<label className="sr-label" htmlFor="sr-city">
							Miasto:
						</label>
						<select
							className="sr-input"
							id="sr-city"
							name="cityId"
							value={cityId}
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
						<label className="sr-label" htmlFor="sr-district">
							Dzielnica:
						</label>
						<select
							className="sr-input"
							id="sr-district"
							name="districtId"
							value={districtId}
							onChange={(e) => setDistrictId(e.target.value)}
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
					<label className="sr-label" htmlFor="sr-street">
						Ulica:
					</label>
					<input
						className="sr-input"
						type="text"
						id="sr-street"
						name="street"
						value={street}
						onChange={(e) => setStreet(e.target.value)}
						placeholder="ul. Lipowa"
					/>
				</div>

				<div className="sr-grid-3">
					<div className="sr-field">
						<label className="sr-label" htmlFor="sr-houseNumber">
							Nr domu:
						</label>
						<input
							className="sr-input"
							type="text"
							id="sr-houseNumber"
							name="houseNumber"
							value={houseNumber}
							onChange={(e) => setHouseNumber(e.target.value)}
						/>
					</div>

					<div className="sr-field">
						<label className="sr-label" htmlFor="sr-apartmentNumber">
							Nr mieszkania:
						</label>
						<input
							className="sr-input"
							type="text"
							id="sr-apartmentNumber"
							name="apartmentNumber"
							value={apartmentNumber}
							onChange={(e) => setApartmentNumber(e.target.value)}
							placeholder="opcjonalnie"
						/>
					</div>

					<div className="sr-field">
						<label className="sr-label" htmlFor="sr-postalCode">
							Kod pocztowy:
						</label>
						<input
							className="sr-input"
							type="text"
							id="sr-postalCode"
							name="postalCode"
							value={postalCode}
							onChange={(e) => setPostalCode(e.target.value)}
							placeholder="00-001"
						/>
					</div>
				</div>
			</fieldset>

			<fieldset className="sr-form-section">
				<legend className="sr-form-legend">
					{user
						? 'Preferowany termin i powiadomienia (opcjonalnie)'
						: 'Preferowany termin (opcjonalnie)'}
				</legend>

				<div className="sr-grid-2">
					<DateTimePicker
						id="sr-preferredFrom"
						label="Termin od:"
						value={preferredFrom}
						onChange={setPreferredFrom}
					/>

					<DateTimePicker
						id="sr-preferredTo"
						label="Termin do:"
						value={preferredTo}
						onChange={setPreferredTo}
					/>
				</div>

				{user && (
					<div className="sr-field">
						<label className="sr-label" htmlFor="sr-notifyTarget">
							Kto ma otrzymywać powiadomienia o ofertach?
						</label>
						<select
							className="sr-input"
							id="sr-notifyTarget"
							name="notifyTarget"
							value={notifyTarget}
							onChange={(e) => setNotifyTargetOverride(e.target.value as NotifyTarget)}
						>
							<option value="CLIENT">Klient (osoba z formularza)</option>
							<option value="CAREGIVER">Opiekun (moje konto)</option>
						</select>
					</div>
				)}
			</fieldset>

			<button
				className="sr-submit-btn"
				type="submit"
				disabled={isSubmitting}
			>
				{isSubmitting ? 'Wysyłanie zlecenia...' : 'Wyślij zlecenie'}
			</button>
		</form>
	);
}

export default ServiceRequestForm;
