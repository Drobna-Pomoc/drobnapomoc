import { Link } from 'react-router-dom';
import RegisterForm from '../components/forms/RegisterForm';
import './RegisterPage.css';

const RegisterPage = () => {
	return (
		<div className="register-page-wrapper">
			<section className="register-card">
				<h1 className="register-heading">Załóż konto</h1>
				<p className="register-lead">
					Wypełnij poniższe dane, aby korzystać z pomocy lub oferować wsparcie.
				</p>
				<RegisterForm />
				<footer className="register-card-footer">
					<span>Masz już konto? </span>
					<Link to="../login" className="register-login-link">
						Zaloguj się
					</Link>
			    </footer>
			</section>
		</div>
	);
};

export default RegisterPage;