import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Footer from './components/layout/Footer'
import Header from './components/layout/Header'
import AccessLinkPage from './pages/AccessLinkPage'
import DashboardPage from './pages/DashboardPage'
import HomePage from './pages/HomePage'
import InfoPage from './pages/InfoPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import { AuthProvider } from './context/AuthProvider'

function App() {
	return (
		<BrowserRouter>
			<AuthProvider>
				<div className="app-container">
					<Header />
					<main className="main-content">
						<Routes>
							<Route path="/" element={<HomePage />} />
							<Route path="/info/:slug" element={<InfoPage />} />
							<Route path="/login" element={<LoginPage />} />
							<Route path="/register" element={<RegisterPage />} />
							<Route path="/dashboard/*" element={<DashboardPage />} />
							<Route path="/l/:token" element={<AccessLinkPage />} />
						</Routes>
					</main>
					<Footer />
				</div>
			</AuthProvider>
		</BrowserRouter>
	)
}

export default App
