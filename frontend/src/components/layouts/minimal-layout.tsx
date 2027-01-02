import { Outlet } from 'react-router-dom';
import '@/styles/access-link.css';
import { Footer } from './footer';
import { Topbar } from './topbar';

export function MinimalLayout() {
	return (
		<div className="app-container">
			<header>
				<Topbar variant="minimal" />
			</header>
			<main className="main-content">
				<Outlet />
			</main>
			<Footer />
		</div>
	);
}
