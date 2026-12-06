import type { ClientSubView } from '../panels/ClientPanel';
import type { DashboardTabId } from '../../pages/DashboardPage';

export interface DashboardTab {
	id: DashboardTabId;
	label: string;
}

export interface ClientSubmenuItem {
	id: ClientSubView;
	label: string;
}

interface DashboardSidebarProps {
	roleTabs: readonly DashboardTab[];
	activeTab: DashboardTabId;
	clientSubmenuItems: readonly ClientSubmenuItem[];
	effectiveClientSubView: ClientSubView;
	isRequestDetailsRoute: boolean;
	onSelectTab: (tabId: DashboardTabId) => void;
	onSelectClientSubView: (view: ClientSubView) => void;
	onLogout: () => void;
}

function DashboardSidebar({
	roleTabs,
	activeTab,
	clientSubmenuItems,
	effectiveClientSubView,
	isRequestDetailsRoute,
	onSelectTab,
	onSelectClientSubView,
	onLogout,
}: DashboardSidebarProps) {
	return (
		<aside className="dashboard-sidebar" aria-label="Nawigacja panelu">
			<div className="dashboard-sidebar-top">
				<p className="dashboard-sidebar-title">Widok roli</p>
				<div className="dashboard-tabs" role="tablist" aria-label="Role użytkownika">
					{roleTabs.map((tab) => {
						const hasSubmenu = tab.id === 'client';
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

								{hasSubmenu && (
									<div
										className={`dashboard-submenu-collapse${isExpanded ? ' dashboard-submenu-collapse-open' : ''}`}
										aria-hidden={!isExpanded}
									>
										<div className="dashboard-submenu-inner">
											<div
												className="dashboard-submenu"
												aria-label="Sekcje zleceniodawcy"
											>
												{clientSubmenuItems.map((item) => {
													const isCurrentSubView =
														isExpanded &&
														!isRequestDetailsRoute &&
														effectiveClientSubView === item.id;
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
															onClick={() =>
																onSelectClientSubView(item.id)
															}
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
