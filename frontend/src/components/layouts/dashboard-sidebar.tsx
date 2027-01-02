import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { CurrentUser } from '@/api/generated/model';
import { paths } from '@/config/paths';
import { useLogout } from '@/lib/auth';
import {
	buildDashboardTabs,
	resolveActiveDashboardSection,
} from './dashboard-navigation';

interface DashboardSidebarProps {
	user: CurrentUser;
}

export function DashboardSidebar({ user }: DashboardSidebarProps) {
	const location = useLocation();
	const navigate = useNavigate();
	const logoutMutation = useLogout({
		onSuccess: () => navigate(paths.home.getHref(), { replace: true }),
	});

	const roleTabs = buildDashboardTabs(user);
	const resolvedSection = resolveActiveDashboardSection(location.pathname);
	const activeSection = resolvedSection ?? roleTabs[0]?.id ?? 'settings';

	const handleLogout = () => {
		logoutMutation.mutate();
	};

	return (
		<aside className="dashboard-sidebar" aria-label="Nawigacja panelu">
			<div className="dashboard-sidebar-top">
				<p className="dashboard-sidebar-title">Widok roli</p>
				<div className="dashboard-tabs" role="tablist" aria-label="Role użytkownika">
					{roleTabs.map((tab) => {
						const hasSubmenu = tab.submenuItems.length > 0;
						const isActive = activeSection === tab.id;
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
									onClick={() => navigate(tab.defaultTo)}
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
												aria-label={tab.submenuAriaLabel}
											>
												{tab.submenuItems.map((item) => (
													<NavLink
														key={item.to}
														to={item.to}
														end
														tabIndex={isExpanded ? 0 : -1}
														className={({ isActive: isItemActive }) =>
															`dashboard-submenu-btn${isExpanded && isItemActive ? ' dashboard-submenu-btn-active' : ''}`
														}
													>
														{item.label}
													</NavLink>
												))}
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
				<NavLink
					to={paths.app.settings.getHref()}
					className={({ isActive }) =>
						`dashboard-sidebar-action${isActive ? ' dashboard-tab-btn-active' : ''}`
					}
				>
					Ustawienia konta
				</NavLink>
				<button
					type="button"
					className="dashboard-sidebar-logout"
					onClick={handleLogout}
				>
					Wyloguj się
				</button>
			</div>
		</aside>
	);
}
