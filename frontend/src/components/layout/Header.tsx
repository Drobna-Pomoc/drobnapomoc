import { useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Topbar from './Topbar'

const Header = () => {
	const location = useLocation();
	const isDashboard = location.pathname.startsWith('/dashboard');

	return (
		<header>
			<Topbar />
			{!isDashboard && <Navbar />}
		</header>
	)
}

export default Header
