import type { ReactNode } from 'react';
import type { CurrentUser } from '@/api/generated/model';
import { formatClientName } from '@/utils/format';
import { ACCOUNT_ROLE_LABELS } from '../utils/constants';

interface AccountSettingsShellProps {
	children: ReactNode;
}

export function AccountSettingsShell({ children }: AccountSettingsShellProps) {
	return (
		<div className="account-settings-panel">
			<div className="account-settings-header">
				<h2 className="dashboard-panel-heading">Ustawienia konta</h2>
				<p className="dashboard-panel-lead client-panel-lead">
					Przegląd danych Twojego konta oraz historii udzielonych zgód RODO.
				</p>
			</div>
			{children}
		</div>
	);
}

interface AccountProfileSectionProps {
	user: CurrentUser;
}

export function AccountProfileSection({ user }: AccountProfileSectionProps) {
	return (
		<section className="account-section" aria-labelledby="account-profile-heading">
			<h3 id="account-profile-heading" className="account-section-heading">
				Dane konta
			</h3>
			<div className="account-profile-card">
				<dl className="account-profile-grid">
					<div className="account-profile-item">
						<dt>Imię i nazwisko:</dt>
						<dd>{formatClientName(user)}</dd>
					</div>
					<div className="account-profile-item">
						<dt>Adres e-mail:</dt>
						<dd>{user.email}</dd>
					</div>
					<div className="account-profile-item">
						<dt>Numer telefonu:</dt>
						<dd>{user.phone}</dd>
					</div>
					<div className="account-profile-item">
						<dt>Przypisane role:</dt>
						<dd>
							<ul className="account-roles-list" aria-label="Przypisane role">
								{user.roles.map((role) => (
									<li key={role} className="account-role-badge">
										{ACCOUNT_ROLE_LABELS[role]}
									</li>
								))}
							</ul>
						</dd>
					</div>
				</dl>
			</div>
		</section>
	);
}
