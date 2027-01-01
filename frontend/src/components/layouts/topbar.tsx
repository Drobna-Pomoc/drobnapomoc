import { Link, useNavigate } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import { paths } from '@/config/paths';
import { useLogout, useUser } from '@/lib/auth';

export type TopbarVariant = 'public' | 'dashboard' | 'minimal';

interface TopbarProps {
	variant?: TopbarVariant;
}

export function Topbar({ variant = 'public' }: TopbarProps) {
	const userQuery = useUser();
	const user = userQuery.data ?? null;
	const logoutMutation = useLogout();
	const navigate = useNavigate();

	const handleLogout = async () => {
		await logoutMutation.mutateAsync();
		navigate(paths.home.getHref());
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
				<span className="topbar-phone-number">📞 22 112 17 17</span>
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
