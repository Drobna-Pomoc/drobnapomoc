import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { isSafeRedirectPath, paths } from '@/config/paths';
import { LoginForm } from '@/features/auth/components/login-form';
import { useUser } from '@/lib/auth';

export function LoginRoute() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const userQuery = useUser();
	const rawRedirectTo = searchParams.get('redirectTo');
	const safeRedirectTo = isSafeRedirectPath(rawRedirectTo) ? rawRedirectTo : null;

	if (userQuery.data) {
		return <Navigate to={safeRedirectTo || paths.app.root.getHref()} replace />;
	}

	return (
		<div className="login-page-container">
			<div className="login-card">
				<h1 className="login-title">Zaloguj się</h1>
				<p className="login-subtitle">
					Wpisz swój adres e-mail i hasło, aby przejść do panelu.
				</p>
				<LoginForm
					onSuccess={() =>
						navigate(safeRedirectTo || paths.app.root.getHref(), { replace: true })
					}
				/>
				<div className="login-footer">
					<span>Nie masz jeszcze konta? </span>
					<Link
						to={paths.auth.register.getHref(safeRedirectTo)}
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
