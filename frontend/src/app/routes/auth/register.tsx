import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { paths } from '@/config/paths';
import { RegisterForm } from '@/features/auth';

export function RegisterRoute() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const redirectTo = searchParams.get('redirectTo');

	return (
		<div className="register-page-wrapper">
			<section className="register-card">
				<h1 className="register-heading">Załóż konto</h1>
				<p className="register-lead">
					Wypełnij poniższe dane, aby korzystać z pomocy lub oferować wsparcie.
				</p>
				<RegisterForm
					onSuccess={() =>
						navigate(redirectTo || paths.app.root.getHref(), { replace: true })
					}
				/>
				<footer className="register-card-footer">
					<span>Masz już konto? </span>
					<Link
						to={paths.auth.login.getHref(redirectTo)}
						className="register-login-link"
					>
						Zaloguj się
					</Link>
				</footer>
			</section>
		</div>
	);
}

export default RegisterRoute;
