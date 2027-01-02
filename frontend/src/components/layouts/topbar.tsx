import { Link, useNavigate } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import { env } from '@/config/env';
import { paths } from '@/config/paths';
import { useLogout, useUser } from '@/lib/auth';

export type TopbarVariant = 'public' | 'dashboard' | 'minimal';

interface TopbarProps {
	variant?: TopbarVariant;
}

export function Topbar({ variant = 'public' }: TopbarProps) {
	const userQuery = useUser({ enabled: variant !== 'minimal' });
	const user = variant === 'minimal' ? null : (userQuery.data ?? null);
	const navigate = useNavigate();
	const logoutMutation = useLogout({
		onSuccess: () => navigate(paths.home.getHref()),
	});

	const handleLogout = () => {
		logoutMutation.mutate();
	};

	return (
		<div className="topbar">
			<div className="topbar-left">
				<Link to={paths.home.getHref()}>
					<img src={logoImg} alt="Logo Drobna Pomoc" className="topbar-logo" />
				</Link>
			</div>
			<div className="topbar-center">
				<span className="topbar-phone-label"> Zadzwoń - pomożemy od razu</span>
				<span className="topbar-phone-number">📞 {env.SUPPORT_PHONE}</span>
			</div>
			{variant !== 'minimal' && (
				<div className="topbar-right">
					{user ? (
						<>
							<span className="topbar-user-greeting">Witaj, {user.firstName}!</span>
							{variant === 'dashboard' ? (
								<Link
									to={paths.home.getHref()}
									className="topbar-btn topbar-btn-login"
								>
									Strona główna
								</Link>
							) : (
								<>
									<Link
										to={paths.app.root.getHref()}
										className="topbar-btn topbar-btn-panel"
									>
										Przejdź do panelu
									</Link>
									<button
										type="button"
										onClick={handleLogout}
										disabled={logoutMutation.isPending}
										className="topbar-btn topbar-btn-login"
									>
										Wyloguj się
									</button>
								</>
							)}
						</>
					) : (
						<>
							<Link
								to={paths.auth.login.getHref()}
								className="topbar-btn topbar-btn-login"
							>
								Zaloguj się
							</Link>
							<Link
								to={paths.auth.register.getHref()}
								className="topbar-btn topbar-btn-register"
							>
								Zarejestruj się
							</Link>
						</>
					)}
				</div>
			)}
		</div>
	);
}
