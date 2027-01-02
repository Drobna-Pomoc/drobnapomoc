import { Link } from 'react-router-dom';
import { paths } from '@/config/paths';

export function NotFoundRoute() {
	return (
		<section className="not-found-page">
			<h1 className="not-found-title">404 — Nie znaleziono strony</h1>
			<p className="not-found-description">
				Strona, której szukasz, nie istnieje lub została przeniesiona.
			</p>
			<Link to={paths.home.getHref()} className="topbar-btn topbar-btn-register">
				Wróć na stronę główną
			</Link>
		</section>
	);
}

export default NotFoundRoute;
