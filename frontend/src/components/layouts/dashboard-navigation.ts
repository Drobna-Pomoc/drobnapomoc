import type { CurrentUser } from '@/api/generated/model';
import { paths } from '@/config/paths';
import { POLICIES } from '@/lib/authorization';

export type DashboardSectionId = 'client' | 'contractor' | 'consultant' | 'admin' | 'settings';

export interface DashboardSubmenuLink {
	to: string;
	label: string;
}

export interface DashboardTabConfig {
	id: Exclude<DashboardSectionId, 'settings'>;
	label: string;
	defaultTo: string;
	submenuAriaLabel?: string;
	submenuItems: readonly DashboardSubmenuLink[];
}

export function buildDashboardTabs(user: CurrentUser): DashboardTabConfig[] {
	const hasClientAccess = POLICIES['dashboard:client'](user);
	const hasCaregiverRole = POLICIES['dashboard:caregiver'](user);
	const hasContractorRole = POLICIES['dashboard:contractor'](user);
	const hasConsultantRole = POLICIES['dashboard:consultant'](user);
	const hasAdminRole = POLICIES['dashboard:admin'](user);

	const tabs: DashboardTabConfig[] = [];

	if (hasClientAccess) {
		const clientSubmenuItems: DashboardSubmenuLink[] = [
			{ to: paths.app.client.active.getHref(), label: 'Aktualne zlecenia' },
			{ to: paths.app.client.history.getHref(), label: 'Historia zleceń' },
			{ to: paths.app.client.new.getHref(), label: 'Nowe zlecenie' },
			...(hasCaregiverRole
				? [{ to: paths.app.client.clients.getHref(), label: 'Moi podopieczni' }]
				: []),
			{ to: paths.app.client.caregivers.getHref(), label: 'Moi opiekunowie' },
		];

		tabs.push({
			id: 'client',
			label: 'Zleceniodawca',
			defaultTo: paths.app.client.active.getHref(),
			submenuAriaLabel: 'Sekcje zleceniodawcy',
			submenuItems: clientSubmenuItems,
		});
	}

	if (hasContractorRole) {
		tabs.push({
			id: 'contractor',
			label: 'Wykonawca',
			defaultTo: paths.app.contractor.requests.getHref(),
			submenuAriaLabel: 'Sekcje wykonawcy',
			submenuItems: [
				{ to: paths.app.contractor.requests.getHref(), label: 'Dostępne zlecenia' },
				{ to: paths.app.contractor.offers.getHref(), label: 'Moje oferty' },
				{ to: paths.app.contractor.assignments.getHref(), label: 'Moje realizacje' },
				{ to: paths.app.contractor.history.getHref(), label: 'Historia realizacji' },
				{ to: paths.app.contractor.profile.getHref(), label: 'Profil wykonawcy' },
			],
		});
	}

	if (hasConsultantRole) {
		tabs.push({
			id: 'consultant',
			label: 'Konsultant',
			defaultTo: paths.app.consultant.overview.getHref(),
			submenuAriaLabel: 'Sekcje konsultanta',
			submenuItems: [
				{ to: paths.app.consultant.overview.getHref(), label: 'Przegląd kolejki' },
				{ to: paths.app.consultant.requests.getHref(), label: 'Zgłoszenia' },
				{ to: paths.app.consultant.newRequest.getHref(), label: 'Nowe zgłoszenie' },
				{ to: paths.app.consultant.offers.getHref(), label: 'Oferty' },
				{ to: paths.app.consultant.assignments.getHref(), label: 'Realizacje (P1/P2)' },
				{ to: paths.app.consultant.complaints.getHref(), label: 'Reklamacje' },
				{ to: paths.app.consultant.contractors.getHref(), label: 'Wykonawcy' },
				{ to: paths.app.consultant.consents.getHref(), label: 'Zgody RODO' },
			],
		});
	}

	if (hasAdminRole) {
		tabs.push({
			id: 'admin',
			label: 'Administrator',
			defaultTo: paths.app.admin.requests.getHref(),
			submenuAriaLabel: 'Sekcje administratora',
			submenuItems: [
				{ to: paths.app.admin.requests.getHref(), label: 'Zgłoszenia' },
				{ to: paths.app.admin.offers.getHref(), label: 'Oferty' },
				{ to: paths.app.admin.assignments.getHref(), label: 'Realizacje' },
				{ to: paths.app.admin.contractors.getHref(), label: 'Wykonawcy' },
				{ to: paths.app.admin.complaints.getHref(), label: 'Reklamacje' },
			],
		});
	}

	if (POLICIES['contractor:onboard'](user)) {
		tabs.push({
			id: 'contractor',
			label: 'Wykonawca',
			defaultTo: paths.app.contractor.profile.getHref(),
			submenuItems: [],
		});
	}

	return tabs;
}

export function getDefaultDashboardPath(user: CurrentUser): string {
	const tabs = buildDashboardTabs(user);
	return tabs[0]?.defaultTo ?? paths.app.settings.getHref();
}

export function resolveActiveDashboardSection(pathname: string): DashboardSectionId | null {
	const root = paths.app.root.path;
	if (pathname.startsWith(paths.app.settings.getHref())) {
		return 'settings';
	}
	if (pathname.startsWith(`${root}/client`) || pathname.startsWith(`${root}/requests/`)) {
		return 'client';
	}
	if (pathname.startsWith(`${root}/contractor`)) {
		return 'contractor';
	}
	if (pathname.startsWith(`${root}/consultant`)) {
		return 'consultant';
	}
	if (pathname.startsWith(`${root}/admin`)) {
		return 'admin';
	}
	return null;
}
