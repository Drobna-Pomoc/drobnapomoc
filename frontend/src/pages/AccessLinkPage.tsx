import { useEffect, useState, useCallback } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { getLink } from '../api/generated/links';
import type { Link } from '../api/generated/links-model';
import TrackRequestLinkView from '../components/links/TrackRequestLinkView';
import ReviewOffersLinkView from '../components/links/ReviewOffersLinkView';
import ConfirmWorkLinkView from '../components/links/ConfirmWorkLinkView';
import ConfirmQualityLinkView from '../components/links/ConfirmQualityLinkView';
import ConfirmCaregiverLinkView from '../components/links/ConfirmCaregiverLinkView';
import { LINK_SERVER_ERROR } from '../components/links/linkApiUtils';
import './AccessLinkPage.css';

type ResolveState =
	| { status: 'loading' }
	| { status: 'ready'; link: Link }
	| { status: 'expired' }
	| { status: 'not_found' }
	| { status: 'error'; message: string };

function AccessLinkPage() {
	const { token } = useParams<{ token: string }>();
	const [state, setState] = useState<ResolveState>(() =>
		token ? { status: 'loading' } : { status: 'not_found' }
	);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		if (!token) {
			return;
		}
		let cancelled = false;

		void getLink(token)
			.then((res) => {
				if (cancelled) {
					return;
				}
				if (res.status === 200) {
					setState({ status: 'ready', link: res.data });
				} else if (res.status === 410) {
					setState({ status: 'expired' });
				} else if (res.status === 404 || res.status === 400) {
					setState({ status: 'not_found' });
				} else {
					setState({ status: 'error', message: LINK_SERVER_ERROR });
				}
			})
			.catch(() => {
				if (!cancelled) {
					setState({ status: 'error', message: LINK_SERVER_ERROR });
				}
			});

		return () => {
			cancelled = true;
		};
	}, [token, reloadKey]);

	const handleRetry = () => {
		if (!token) {
			return;
		}
		setState({ status: 'loading' });
		setReloadKey((prev) => prev + 1);
	};

	const handleLinkExpired = useCallback(() => {
		setState({ status: 'expired' });
	}, []);

	const renderContent = () => {
		if (!token || state.status === 'not_found') {
			return (
				<section className="al-card al-card-error" role="alert">
					<h1 className="al-title">Nie znaleziono linku</h1>
					<p className="al-subtitle">
						Ten adres jest nieprawidłowy lub niepełny. Sprawdź, czy otworzyłeś cały link
						otrzymany w wiadomości SMS.
					</p>
					<div className="al-help-box">
						Potrzebujesz pomocy? Zadzwoń do nas: <strong>22 112 17 17</strong>.
					</div>
				</section>
			);
		}

		if (state.status === 'loading') {
			return (
				<section className="al-card">
					<p className="al-loading">Sprawdzanie linku...</p>
				</section>
			);
		}

		if (state.status === 'expired') {
			return (
				<section className="al-card al-card-warning" role="status">
					<h1 className="al-title">Ten link wygasł lub został już użyty</h1>
					<p className="al-subtitle">
						Decyzja mogła zostać już podjęta wcześniej albo minął termin ważności tego
						linku z wiadomości SMS.
					</p>
					<div className="al-help-box">
						Jeśli masz pytania dotyczące zlecenia lub potrzebujesz nowego linku, zadzwoń
						do naszego konsultanta: <strong>22 112 17 17</strong>.
					</div>
				</section>
			);
		}

		if (state.status === 'error') {
			return (
				<section className="al-card al-card-error" role="alert">
					<h1 className="al-title">Wystąpił problem z połączeniem</h1>
					<p className="al-subtitle">{state.message}</p>
					<div className="al-actions">
						<button type="button" className="al-btn al-btn-secondary" onClick={handleRetry}>
							Spróbuj ponownie
						</button>
					</div>
				</section>
			);
		}

		switch (state.link.purpose) {
			case 'TRACK_REQUEST':
				return (
					<TrackRequestLinkView token={token} onLinkExpired={handleLinkExpired} />
				);
			case 'REVIEW_OFFERS':
				return (
					<ReviewOffersLinkView token={token} onLinkExpired={handleLinkExpired} />
				);
			case 'CONFIRM_WORK':
				return (
					<ConfirmWorkLinkView token={token} onLinkExpired={handleLinkExpired} />
				);
			case 'CONFIRM_QUALITY':
				return (
					<ConfirmQualityLinkView token={token} onLinkExpired={handleLinkExpired} />
				);
			case 'CONFIRM_CAREGIVER':
				return (
					<ConfirmCaregiverLinkView token={token} onLinkExpired={handleLinkExpired} />
				);
		}
	};

	return (
		<div className="access-link-page">
			{renderContent()}
			<nav className="al-footer-links" aria-label="Dodatkowe linki">
				<RouterLink to="/" className="al-footer-link">
					Strona główna Drobnej Pomocy
				</RouterLink>
				<RouterLink to="/login" className="al-footer-link">
					Zaloguj się do panelu
				</RouterLink>
			</nav>
		</div>
	);
}

export default AccessLinkPage;
