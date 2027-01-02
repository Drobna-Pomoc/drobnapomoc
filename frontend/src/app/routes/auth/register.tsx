import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { isSafeRedirectPath, paths } from '@/config/paths';
import { RegisterForm } from '@/features/auth/components/register-form';
import { useUser } from '@/lib/auth';

export function RegisterRoute() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const userQuery = useUser();
	const rawRedirectTo = searchParams.get('redirectTo');
	const safeRedirectTo = isSafeRedirectPath(rawRedirectTo) ? rawRedirectTo : null;

	if (userQuery.data) {
		return <Navigate to={safeRedirectTo || paths.app.root.getHref()} replace />;
	}

	return (
		<div className="register-page-wrapper">
			<section className="register-card">
				<h1 className="register-heading">Załóż konto</h1>
				<p className="register-lead">
					Wypełnij poniższe dane, aby korzystać z pomocy lub oferować wsparcie.
				</p>
				<RegisterForm
					onSuccess={() =>
						navigate(safeRedirectTo || paths.app.root.getHref(), { replace: true })
					}
				/>
				<footer className="register-card-footer">
					<span>Masz już konto? </span>
					<Link
						to={paths.auth.login.getHref(safeRedirectTo)}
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
