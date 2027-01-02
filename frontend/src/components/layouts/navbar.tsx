import { NavLink } from 'react-router-dom';
import { paths } from '@/config/paths';

const NAV_ITEMS = [
	{ label: 'Jak to działa', to: paths.info.getHref('jak-to-dziala') },
	{ label: 'Bezpieczeństwo', to: paths.info.getHref('bezpieczenstwo') },
	{ label: 'Pomoc dla Ciebie', to: paths.info.getHref('pomoc-dla-ciebie') },
	{ label: 'Dla bliskiej osoby', to: paths.info.getHref('dla-bliskiej-osoby') },
	{ label: 'Dla wykonawców', to: paths.info.getHref('dla-wykonawcow') },
	{ label: 'Zadzwoń teraz', to: paths.info.getHref('zadzwon-teraz') },
] as const;

export function Navbar() {
	return (
		<nav className="navbar">
			{NAV_ITEMS.map((item) => (
				<NavLink key={item.to} to={item.to} className="navbar-link">
					{item.label}
				</NavLink>
			))}
		</nav>
	);
}
