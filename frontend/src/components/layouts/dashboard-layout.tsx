import type { ReactNode } from 'react';
import '@/styles/dashboard.css';
import { useUser } from '@/lib/auth';
import { DashboardSidebar } from './dashboard-sidebar';
import { Footer } from './footer';
import { Topbar } from './topbar';

interface DashboardLayoutProps {
	children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
	const userQuery = useUser();
	const user = userQuery.data;

	if (!user) {
		return null;
	}

	return (
		<div className="app-container">
			<header>
				<Topbar variant="dashboard" />
			</header>
			<main className="main-content">
				<div className="dashboard-layout">
					<DashboardSidebar user={user} />
					<div className="dashboard-main">
						<div className="dashboard-content">
							<header className="dashboard-header">
								<h1 className="dashboard-heading">Panel użytkownika</h1>
								<p className="dashboard-welcome">Witaj, {user.firstName}!</p>
							</header>
							<section className="dashboard-panel" role="tabpanel">
								{children}
							</section>
						</div>
					</div>
				</div>
			</main>
			<Footer />
		</div>
	);
}
