import type { AdminSubView } from '../panels/AdminPanel';
import type { ClientSubView } from '../panels/ClientPanel';
import type { ConsultantSubView } from '../panels/ConsultantPanel';
import type { ContractorSubView } from '../panels/ContractorPanel';
import type { DashboardTabId } from '../../pages/DashboardPage';

export interface DashboardTab {
	id: DashboardTabId;
	label: string;
}

export interface SubmenuItem<T extends string = string> {
	id: T;
	label: string;
}

export type ClientSubmenuItem = SubmenuItem<ClientSubView>;
export type ContractorSubmenuItem = SubmenuItem<ContractorSubView>;
export type ConsultantSubmenuItem = SubmenuItem<ConsultantSubView>;
export type AdminSubmenuItem = SubmenuItem<AdminSubView>;

interface DashboardSidebarProps {
	roleTabs: readonly DashboardTab[];
	activeTab: DashboardTabId;
	clientSubmenuItems: readonly ClientSubmenuItem[];
	effectiveClientSubView: ClientSubView;
	contractorSubmenuItems: readonly ContractorSubmenuItem[];
	contractorSubView: ContractorSubView;
	consultantSubmenuItems: readonly ConsultantSubmenuItem[];
	consultantSubView: ConsultantSubView;
	adminSubmenuItems: readonly AdminSubmenuItem[];
	adminSubView: AdminSubView;
	isRequestDetailsRoute: boolean;
	onSelectTab: (tabId: DashboardTabId) => void;
	onSelectClientSubView: (view: ClientSubView) => void;
	onSelectContractorSubView: (view: ContractorSubView) => void;
	onSelectConsultantSubView: (view: ConsultantSubView) => void;
	onSelectAdminSubView: (view: AdminSubView) => void;
	onLogout: () => void;
}

function DashboardSidebar({
	roleTabs,
	activeTab,
	clientSubmenuItems,
	effectiveClientSubView,
	contractorSubmenuItems,
	contractorSubView,
	consultantSubmenuItems,
	consultantSubView,
	adminSubmenuItems,
	adminSubView,
	isRequestDetailsRoute,
	onSelectTab,
	onSelectClientSubView,
	onSelectContractorSubView,
	onSelectConsultantSubView,
	onSelectAdminSubView,
	onLogout,
}: DashboardSidebarProps) {
	const getSubmenuConfig = (tabId: DashboardTabId) => {
		if (tabId === 'client') {
			return {
				items: clientSubmenuItems as readonly SubmenuItem[],
				activeSubView: isRequestDetailsRoute ? null : effectiveClientSubView,
				onSelect: (id: string) => onSelectClientSubView(id as ClientSubView),
				ariaLabel: 'Sekcje zleceniodawcy',
			};
		}
		if (tabId === 'contractor' && contractorSubmenuItems.length > 0) {
			return {
				items: contractorSubmenuItems as readonly SubmenuItem[],
				activeSubView: contractorSubView,
				onSelect: (id: string) => onSelectContractorSubView(id as ContractorSubView),
				ariaLabel: 'Sekcje wykonawcy',
			};
		}
		if (tabId === 'consultant' && consultantSubmenuItems.length > 0) {
			return {
				items: consultantSubmenuItems as readonly SubmenuItem[],
				activeSubView: consultantSubView,
				onSelect: (id: string) => onSelectConsultantSubView(id as ConsultantSubView),
				ariaLabel: 'Sekcje konsultanta',
			};
		}
		if (tabId === 'admin' && adminSubmenuItems.length > 0) {
			return {
				items: adminSubmenuItems as readonly SubmenuItem[],
				activeSubView: adminSubView,
				onSelect: (id: string) => onSelectAdminSubView(id as AdminSubView),
				ariaLabel: 'Sekcje administratora',
			};
		}
		return null;
	};

	return (
		<aside className="dashboard-sidebar" aria-label="Nawigacja panelu">
			<div className="dashboard-sidebar-top">
				<p className="dashboard-sidebar-title">Widok roli</p>
				<div className="dashboard-tabs" role="tablist" aria-label="Role użytkownika">
					{roleTabs.map((tab) => {
						const submenu = getSubmenuConfig(tab.id);
						const hasSubmenu = submenu != null;
						const isActive = activeTab === tab.id;
						const isExpanded = hasSubmenu && isActive;

						return (
							<div
								key={tab.id}
								className={`dashboard-tab-item${isExpanded ? ' dashboard-tab-item-expanded' : ''}`}
								role="presentation"
							>
								<button
									type="button"
									role="tab"
									aria-selected={isActive}
									aria-expanded={hasSubmenu ? isExpanded : undefined}
									className={`dashboard-tab-btn${isActive ? ' dashboard-tab-btn-active' : ''}`}
									onClick={() => onSelectTab(tab.id)}
								>
									<span>{tab.label}</span>
									{hasSubmenu && (
										<svg
											className={`dashboard-tab-chevron${isExpanded ? ' dashboard-tab-chevron-open' : ''}`}
											width="18"
											height="18"
											viewBox="0 0 20 20"
											fill="none"
											aria-hidden="true"
										>
											<path
												d="M5 7.5L10 12.5L15 7.5"
												stroke="currentColor"
												strokeWidth="2"
												strokeLinecap="round"
												strokeLinejoin="round"
											/>
										</svg>
									)}
								</button>

								{submenu && (
									<div
										className={`dashboard-submenu-collapse${isExpanded ? ' dashboard-submenu-collapse-open' : ''}`}
										aria-hidden={!isExpanded}
									>
										<div className="dashboard-submenu-inner">
											<div
												className="dashboard-submenu"
												aria-label={submenu.ariaLabel}
											>
												{submenu.items.map((item) => {
													const isCurrentSubView =
														isExpanded && submenu.activeSubView === item.id;
													return (
														<button
															key={item.id}
															type="button"
															tabIndex={isExpanded ? 0 : -1}
															aria-current={
																isCurrentSubView
																	? 'page'
																	: undefined
															}
															className={`dashboard-submenu-btn${isCurrentSubView ? ' dashboard-submenu-btn-active' : ''}`}
															onClick={() => submenu.onSelect(item.id)}
														>
															{item.label}
														</button>
													);
												})}
											</div>
										</div>
									</div>
								)}
							</div>
						);
					})}
				</div>
			</div>

			<div className="dashboard-sidebar-bottom">
				<button
					type="button"
					className={`dashboard-sidebar-action${activeTab === 'settings' ? ' dashboard-tab-btn-active' : ''}`}
					onClick={() => onSelectTab('settings')}
				>
					Ustawienia konta
				</button>
				<button type="button" className="dashboard-sidebar-logout" onClick={onLogout}>
					Wyloguj się
				</button>
			</div>
		</aside>
	);
}

export default DashboardSidebar;
