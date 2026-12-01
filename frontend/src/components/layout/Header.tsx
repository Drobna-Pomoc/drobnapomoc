import { useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Topbar from './Topbar'

const Header = () => {
	const location = useLocation();
	const hideNavbar =
		location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/l/');

	return (
		<header>
			<Topbar />
			{!hideNavbar && <Navbar />}
		</header>
	)
}

export default Header
