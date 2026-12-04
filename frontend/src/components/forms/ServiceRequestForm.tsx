import { useCallback, useRef } from 'react';
import type { NotifyTarget, ServiceRequest } from '../../api/generated/service-requests-model';
import { useServiceRequestForm } from '../../hooks/useServiceRequestForm';
import { DEFAULT_DATA_PROCESSING_CLAUSE } from '../../services/consentsService';
import AddressFields from './AddressFields';
import ConsentCheckbox from './ConsentCheckbox';
import DateTimePicker from './DateTimePicker';
import LinkedClientSelector from './LinkedClientSelector';
import ServiceRequestSuccessBanner from './ServiceRequestSuccessBanner';
import './ServiceRequestForm.css';

interface ServiceRequestFormProps {
	showDashboardLinkOnSuccess?: boolean;
	initialSelectedClientId?: number;
	onNavigateToClients?: () => void;
	onCreated?: (request: ServiceRequest) => void;
}

function ServiceRequestForm({
	showDashboardLinkOnSuccess = false,
	initialSelectedClientId,
	onNavigateToClients,
	onCreated,
}: ServiceRequestFormProps) {
	const formRef = useRef<HTMLFormElement>(null);

	const scrollToFormTop = useCallback(() => {
		formRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
	}, []);

	const form = useServiceRequestForm({
		initialSelectedClientId,
		onCreated,
		onScrollToTop: scrollToFormTop,
	});

	if (form.isLoadingDictionaries) {
		return <p className="sr-form-loading">Ładowanie formularza...</p>;
	}

	if (form.dictionariesErrorMessage) {
		return (
			<p className="sr-form-error" role="alert">
				{form.dictionariesErrorMessage}
			</p>
		);
	}

	return (
		<form ref={formRef} className="sr-form" onSubmit={form.handleSubmit}>
			{form.error && (
				<p className="sr-form-error" role="alert">
					{form.error}
				</p>
			)}

			{form.createdRequest && (
				<ServiceRequestSuccessBanner
					createdRequest={form.createdRequest}
					isAuthenticated={Boolean(form.user)}
					showDashboardLinkOnSuccess={showDashboardLinkOnSuccess}
				/>
			)}

			{form.hasCaregiverRole && (
				<LinkedClientSelector
					mode={form.effectiveClientMode}
					onModeChange={form.handleModeChange}
					activeClients={form.activeClients}
					isLoadingClients={form.isLoadingClients}
					selectedClientId={form.effectiveSelectedClientId}
					selectedClientLink={form.selectedClientLink}
					onSelectClientId={form.setSelectedClientId}
					locationByDistrictId={form.locationByDistrictId}
					onNavigateToClients={onNavigateToClients}
					showDashboardLinkOnSuccess={showDashboardLinkOnSuccess}
				/>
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
						value={form.categoryId}
						onChange={(e) => form.setCategoryId(e.target.value)}
					>
						<option value="">-- Wybierz kategorię --</option>
						{form.categories.map((category) => (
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
						value={form.description}
						onChange={(e) => form.setDescription(e.target.value)}
						placeholder="Opisz krótko, jakiej pomocy potrzebujesz (min. 10 znaków)..."
					/>
				</div>
			</fieldset>

			{!form.useLinkedClient && (
				<>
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
									value={form.firstName}
									onChange={(e) => form.setFirstName(e.target.value)}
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
									value={form.lastName}
									onChange={(e) => form.setLastName(e.target.value)}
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
								value={form.phone}
								onChange={(e) => form.setPhone(e.target.value)}
								placeholder="+48600123456"
							/>
						</div>
					</fieldset>

					<fieldset className="sr-form-section">
						<legend className="sr-form-legend">Adres wykonania usługi</legend>
						<AddressFields
							idPrefix="sr"
							cities={form.cities}
							values={form.address}
							onChange={form.handleAddressChange}
						/>
					</fieldset>
				</>
			)}

			<fieldset className="sr-form-section">
				<legend className="sr-form-legend">
					{form.user
						? 'Preferowany termin i powiadomienia (opcjonalnie)'
						: 'Preferowany termin (opcjonalnie)'}
				</legend>

				<div className="sr-grid-2">
					<DateTimePicker
						id="sr-preferredFrom"
						label="Termin od:"
						value={form.preferredFrom}
						onChange={form.setPreferredFrom}
					/>

					<DateTimePicker
						id="sr-preferredTo"
						label="Termin do:"
						value={form.preferredTo}
						onChange={form.setPreferredTo}
					/>
				</div>

				{form.user && (
					<div className="sr-field">
						<label className="sr-label" htmlFor="sr-notifyTarget">
							Kto ma otrzymywać powiadomienia o ofertach?
						</label>
						<select
							className="sr-input"
							id="sr-notifyTarget"
							name="notifyTarget"
							value={form.notifyTarget}
							onChange={(e) => form.setNotifyTarget(e.target.value as NotifyTarget)}
						>
							<option value="CLIENT">
								{form.useLinkedClient
									? 'Podopieczny (wybrany senior)'
									: 'Klient (osoba z formularza)'}
							</option>
							<option value="CAREGIVER">Opiekun (moje konto)</option>
						</select>
					</div>
				)}
			</fieldset>

			<ConsentCheckbox
				id="sr-dataProcessingConsent"
				checked={form.dataProcessingConsent}
				onChange={form.setDataProcessingConsent}
				clause={form.consentPolicy?.dataProcessingClause ?? DEFAULT_DATA_PROCESSING_CLAUSE}
				policyVersion={form.consentPolicy?.policyVersion}
				disabled={form.isSubmitting}
			/>

			<button className="sr-submit-btn" type="submit" disabled={form.isSubmitting}>
				{form.isSubmitting ? 'Wysyłanie zlecenia...' : 'Wyślij zlecenie'}
			</button>
		</form>
	);
}

export default ServiceRequestForm;
