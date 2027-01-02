import { Link } from 'react-router-dom';
import type { CaregiverClientLink } from '@/api/generated/caregivers-model';
import { paths } from '@/config/paths';
import { formatClientAddress, formatClientName } from '@/utils/format';

export type ClientEntryMode = 'manual' | 'caregiver_client';

export interface LinkedClientSelectorProps {
	mode: ClientEntryMode;
	onModeChange: (mode: ClientEntryMode) => void;
	activeClients: readonly CaregiverClientLink[];
	isLoadingClients: boolean;
	selectedClientId: string;
	selectedClientLink: CaregiverClientLink | null;
	onSelectClientId: (clientId: string) => void;
	locationByDistrictId: ReadonlyMap<number, string>;
	onNavigateToClients?: () => void;
	showDashboardLinkOnSuccess: boolean;
}

export function LinkedClientSelector({
	mode,
	onModeChange,
	activeClients,
	isLoadingClients,
	selectedClientId,
	selectedClientLink,
	onSelectClientId,
	locationByDistrictId,
	onNavigateToClients,
	showDashboardLinkOnSuccess,
}: LinkedClientSelectorProps) {
	const useLinkedClient = mode === 'caregiver_client';

	return (
		<fieldset className="sr-form-section sr-mode-section">
			<legend className="sr-form-legend">Dla kogo składasz zlecenie?</legend>

			<div
				className="sr-mode-toggle"
				role="radiogroup"
				aria-label="Dla kogo składasz zlecenie?"
			>
				<button
					type="button"
					role="radio"
					aria-checked={!useLinkedClient}
					className={`sr-mode-option${!useLinkedClient ? ' sr-mode-option-active' : ''}`}
					onClick={() => onModeChange('manual')}
				>
					Dla siebie / wpiszę dane ręcznie
				</button>
				<button
					type="button"
					role="radio"
					aria-checked={useLinkedClient}
					className={`sr-mode-option${useLinkedClient ? ' sr-mode-option-active' : ''}`}
					onClick={() => onModeChange('caregiver_client')}
				>
					Dla mojego podopiecznego
				</button>
			</div>

			{useLinkedClient && (
				<div className="sr-linked-client-panel">
					{isLoadingClients && (
						<p className="sr-linked-client-hint">
							Ładowanie listy aktywnych podopiecznych...
						</p>
					)}

					{!isLoadingClients && activeClients.length === 0 && (
						<div className="sr-linked-client-empty">
							<p>
								Nie masz jeszcze aktywnych podopiecznych. Dodaj podopiecznego w
								sekcji „Moi podopieczni” i poczekaj na potwierdzenie SMS-em.
							</p>
							{onNavigateToClients ? (
								<button
									type="button"
									className="sr-linked-client-nav-btn"
									onClick={onNavigateToClients}
								>
									Przejdź do sekcji Moi podopieczni
								</button>
							) : (
								showDashboardLinkOnSuccess && (
									<Link
										to={paths.app.root.getHref()}
										className="sr-form-success-link"
									>
										Przejdź do panelu użytkownika
									</Link>
								)
							)}
						</div>
					)}

					{!isLoadingClients && activeClients.length > 0 && (
						<>
							<div className="sr-field">
								<label className="sr-label" htmlFor="sr-linked-client">
									Wybierz podopiecznego:
								</label>
								<select
									className="sr-input"
									id="sr-linked-client"
									name="clientId"
									value={selectedClientId}
									onChange={(e) => onSelectClientId(e.target.value)}
								>
									<option value="">-- Wybierz podopiecznego --</option>
									{activeClients.map((link) => {
										const location = locationByDistrictId.get(
											link.client.districtId
										);
										const shortAddress = location
											? `${link.client.street} ${link.client.houseNumber}, ${location}`
											: `${link.client.street} ${link.client.houseNumber}`;
										return (
											<option key={link.id} value={String(link.clientId)}>
												{formatClientName(link.client)} — {shortAddress}
											</option>
										);
									})}
								</select>
							</div>

							{selectedClientLink && (
								<div
									className="sr-linked-client-summary"
									aria-label="Dane wybranego podopiecznego"
								>
									<p className="sr-linked-client-summary-title">
										{formatClientName(selectedClientLink.client)}
									</p>
									<p className="sr-linked-client-summary-line">
										<strong>Telefon:</strong> {selectedClientLink.client.phone}
									</p>
									<p className="sr-linked-client-summary-line">
										<strong>Adres:</strong>{' '}
										{formatClientAddress(
											selectedClientLink.client,
											locationByDistrictId.get(
												selectedClientLink.client.districtId
											)
										)}
									</p>
								</div>
							)}
						</>
					)}
				</div>
			)}
		</fieldset>
	);
}
