import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { paths } from '@/config/paths';
import { LoginForm } from '@/features/auth';

export function LoginRoute() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const redirectTo = searchParams.get('redirectTo');

	return (
		<div className="login-page-container">
			<div className="login-card">
				<h1 className="login-title">Zaloguj się</h1>
				<p className="login-subtitle">
					Wpisz swój adres e-mail i hasło, aby przejść do panelu.
				</p>
				<LoginForm
					onSuccess={() =>
						navigate(redirectTo || paths.app.root.getHref(), { replace: true })
					}
				/>
				<div className="login-footer">
					<span>Nie masz jeszcze konta? </span>
					<Link
						to={paths.auth.register.getHref(redirectTo)}
						className="login-register-link"
					>
						Zarejestruj się
					</Link>
				</div>
			</div>
		</div>
	);
}

export default LoginRoute;
