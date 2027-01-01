import { Outlet } from 'react-router-dom';
import '@/styles/public.css';
import { Footer } from './footer';
import { Navbar } from './navbar';
import { Topbar } from './topbar';

export function PublicLayout() {
	return (
		<div className="app-container">
			<header>
				<Topbar variant="public" />
				<Navbar />
			</header>
			<main className="main-content">
				<Outlet />
			</main>
			<Footer />
		</div>
	);
}
