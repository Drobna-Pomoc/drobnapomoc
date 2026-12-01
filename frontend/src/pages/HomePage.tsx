import './HomePage.css';
import ServiceRequestForm from '../components/forms/ServiceRequestForm';
import { useAuth } from '../hooks/useAuth';

function HomePage() {
	const { user } = useAuth();

	const handleCallClick = () => {
		console.log('Kliknięto przycisk Zadzwoń teraz');
	};

	return (
		<div className="home-container">
			<section className="hero-header">
				<h1 className="hero-title">
					Pomoc dla seniorów, która ułatwia codzienne życie
				</h1>
				<p className="hero-subtitle">
					Zakupy, drobne naprawy i codzienne wsparcie dla seniora lub bliskiej osoby.
				</p>
				<p className="hero-subtitle">
					To daje spokój - Tobie i Twoim bliskim.
				</p>
			</section>

			<section className="hero-contact" aria-label="Kontakt telefoniczny">
				<p className="hero-phone-info">
					Masz pełną kontrolę - wszystko ustalamy przez telefon
				</p>
				<div className="hero-phone-big">📞 22 112 17 17</div>
				<button
					type="button"
					className="hero-cta-btn"
					onClick={handleCallClick}
				>
					Zadzwoń teraz
				</button>
			</section>

			<section className="home-request-section" aria-labelledby="home-request-heading">
				<h2 id="home-request-heading" className="home-request-heading">
					Zgłoś potrzebę pomocy online
				</h2>
				<p className="home-request-lead">
					{user
						? 'Wypełnij poniższy formularz, aby zgłosić potrzebną pomoc.'
						: 'Nie musisz zakładać konta — wypełnij krótki formularz, a informacje o ofertach otrzymasz SMS-em.'}
				</p>
				<ServiceRequestForm showDashboardLinkOnSuccess />
			</section>
		</div>
	);
}

export default HomePage;
