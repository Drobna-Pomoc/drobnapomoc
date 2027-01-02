import { useCallback, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { env } from '@/config/env';
import { paths } from '@/config/paths';
import { getErrorMessage } from '@/lib/api-client';
import { LINK_SERVER_ERROR, useAccessLink } from '../api/access-links-api';
import { ConfirmCaregiverLinkView } from './confirm-caregiver-link-view';
import { ConfirmQualityLinkView } from './confirm-quality-link-view';
import { ConfirmWorkLinkView } from './confirm-work-link-view';
import { ReviewOffersLinkView } from './review-offers-link-view';
import { TrackRequestLinkView } from './track-request-link-view';

export interface AccessLinkViewProps {
	token?: string;
}

export function AccessLinkView({ token }: AccessLinkViewProps) {
	const [expiredToken, setExpiredToken] = useState<string | null>(null);
	const linkQuery = useAccessLink(token);

	const handleLinkExpired = useCallback(() => {
		if (token) {
			setExpiredToken(token);
		}
	}, [token]);

	const isMarkedExpired = Boolean(token && expiredToken === token);

	const renderContent = () => {
		if (!token || linkQuery.data?.status === 'not_found') {
			return (
				<section className="al-card al-card-error" role="alert">
					<h1 className="al-title">Nie znaleziono linku</h1>
					<p className="al-subtitle">
						Ten adres jest nieprawidłowy lub niepełny. Sprawdź, czy otworzyłeś cały link
						otrzymany w wiadomości SMS.
					</p>
					<div className="al-help-box">
						Potrzebujesz pomocy? Zadzwoń do nas: <strong>{env.SUPPORT_PHONE}</strong>.
					</div>
				</section>
			);
		}

		if (isMarkedExpired || linkQuery.data?.status === 'expired') {
			return (
				<section className="al-card al-card-warning" role="status">
					<h1 className="al-title">Ten link wygasł lub został już użyty</h1>
					<p className="al-subtitle">
						Decyzja mogła zostać już podjęta wcześniej albo minął termin ważności tego
						linku z wiadomości SMS.
					</p>
					<div className="al-help-box">
						Jeśli masz pytania dotyczące zlecenia lub potrzebujesz nowego linku, zadzwoń
						do naszego konsultanta: <strong>{env.SUPPORT_PHONE}</strong>.
					</div>
				</section>
			);
		}

		if (linkQuery.isLoading) {
			return (
				<section className="al-card">
					<p className="al-loading">Sprawdzanie linku...</p>
				</section>
			);
		}

		if (linkQuery.error || !linkQuery.data) {
			return (
				<section className="al-card al-card-error" role="alert">
					<h1 className="al-title">Wystąpił problem z połączeniem</h1>
					<p className="al-subtitle">
						{getErrorMessage(linkQuery.error, LINK_SERVER_ERROR)}
					</p>
					<div className="al-actions">
						<button
							type="button"
							className="al-btn al-btn-secondary"
							onClick={() => void linkQuery.refetch()}
						>
							Spróbuj ponownie
						</button>
					</div>
				</section>
			);
		}

		switch (linkQuery.data.link.purpose) {
			case 'TRACK_REQUEST':
				return <TrackRequestLinkView token={token} onLinkExpired={handleLinkExpired} />;
			case 'REVIEW_OFFERS':
				return <ReviewOffersLinkView token={token} onLinkExpired={handleLinkExpired} />;
			case 'CONFIRM_WORK':
				return <ConfirmWorkLinkView token={token} onLinkExpired={handleLinkExpired} />;
			case 'CONFIRM_QUALITY':
				return <ConfirmQualityLinkView token={token} onLinkExpired={handleLinkExpired} />;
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
				<RouterLink to={paths.home.getHref()} className="al-footer-link">
					Strona główna Drobnej Pomocy
				</RouterLink>
				<RouterLink to={paths.auth.login.getHref()} className="al-footer-link">
					Zaloguj się do panelu
				</RouterLink>
			</nav>
		</div>
	);
}
