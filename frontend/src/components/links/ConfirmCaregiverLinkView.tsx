import { useEffect, useState } from 'react';
import {
	acceptCaregiverLinkThroughLink,
	getLinkCaregiverInvitation,
	rejectCaregiverLinkThroughLink,
} from '../../api/generated/caregivers';
import type { LinkCaregiverInvitation } from '../../api/generated/caregivers-model';
import { formatDateTime } from '../../utils/serviceRequests';
import ConfirmModal from '../common/ConfirmModal';
import {
	LINK_SERVER_ERROR,
	extractLinkErrorMessage,
	getCsrfHeaders,
} from './linkApiUtils';

interface ConfirmCaregiverLinkViewProps {
	token: string;
	onLinkExpired: () => void;
}

function ConfirmCaregiverLinkView({ token, onLinkExpired }: ConfirmCaregiverLinkViewProps) {
	const [invitation, setInvitation] = useState<LinkCaregiverInvitation | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [actionError, setActionError] = useState<string | null>(null);
	const [pendingAction, setPendingAction] = useState<'accept' | 'reject' | null>(null);
	const [submittedOutcome, setSubmittedOutcome] = useState<'accepted' | 'rejected' | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		let cancelled = false;

		void getLinkCaregiverInvitation(token)
			.then((res) => {
				if (cancelled) {
					return;
				}
				if (res.status === 410) {
					onLinkExpired();
					return;
				}
				if (res.status === 200) {
					setInvitation(res.data);
				} else {
					setLoadError('Nie udało się wczytać zaproszenia od opiekuna.');
				}
			})
			.catch(() => {
				if (!cancelled) {
					setLoadError(LINK_SERVER_ERROR);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setIsLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [token, reloadKey, onLinkExpired]);

	const handleReload = () => {
		setIsLoading(true);
		setLoadError(null);
		setReloadKey((prev) => prev + 1);
	};

	const handleConfirmAction = async () => {
		if (!pendingAction) {
			return;
		}
		const action = pendingAction;
		setActionError(null);
		setIsSubmitting(true);

		try {
			const headers = getCsrfHeaders();
			const res =
				action === 'accept'
					? await acceptCaregiverLinkThroughLink(token, { headers })
					: await rejectCaregiverLinkThroughLink(token, { headers });

			if (res.status === 410) {
				setPendingAction(null);
				onLinkExpired();
				return;
			}
			if (res.status === 200) {
				setInvitation(res.data);
				setPendingAction(null);
				setSubmittedOutcome(action === 'accept' ? 'accepted' : 'rejected');
			} else if (res.status >= 500) {
				setPendingAction(null);
				setActionError(LINK_SERVER_ERROR);
			} else {
				setPendingAction(null);
				setActionError(
					extractLinkErrorMessage(
						res.data,
						action === 'accept'
							? 'Nie udało się potwierdzić opiekuna.'
							: 'Nie udało się odrzucić zaproszenia.'
					)
				);
			}
		} catch {
			setPendingAction(null);
			setActionError(LINK_SERVER_ERROR);
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isLoading) {
		return (
			<section className="al-card">
				<p className="al-loading">Ładowanie zaproszenia od opiekuna...</p>
			</section>
		);
	}

	if (loadError || !invitation) {
		return (
			<section className="al-card al-card-error" role="alert">
				<h1 className="al-title">Nie udało się wczytać zaproszenia</h1>
				<p className="al-subtitle">{loadError ?? LINK_SERVER_ERROR}</p>
				<div className="al-actions">
					<button type="button" className="al-btn al-btn-secondary" onClick={handleReload}>
						Spróbuj ponownie
					</button>
				</div>
			</section>
		);
	}

	const caregiverName = `${invitation.caregiverFirstName} ${invitation.caregiverLastName}`.trim();

	if (submittedOutcome !== null) {
		return (
			<section
				className={`al-card ${submittedOutcome === 'accepted' ? 'al-card-success' : 'al-card-warning'}`}
				role="status"
			>
				<p className="al-eyebrow">Decyzja zapisana</p>
				<h1 className="al-title">
					{submittedOutcome === 'accepted'
						? `${caregiverName} jest teraz Twoim opiekunem`
						: 'Zaproszenie zostało odrzucone'}
				</h1>
				<p className="al-subtitle">
					{submittedOutcome === 'accepted'
						? 'Opiekun może teraz składać zlecenia i pomagać Ci w śledzeniu ich realizacji w Drobnej Pomocy.'
						: `Osoba ${caregiverName} nie otrzymała dostępu do Twoich zleceń.`}
				</p>
			</section>
		);
	}

	return (
		<section className="al-card">
			<div>
				<p className="al-eyebrow">Zaproszenie od opiekuna</p>
				<h1 className="al-title">
					{caregiverName} chce zostać Twoim opiekunem w Drobnej Pomocy
				</h1>
				<p className="al-subtitle">
					Jeśli potwierdzisz, ta osoba będzie mogła składać zlecenia oraz sprawdzać ich
					status w Twoim imieniu. Zgodę możesz w każdej chwili wycofać.
				</p>
			</div>

			<dl className="al-meta-grid">
				<div className="al-meta-item">
					<dt>Imię i nazwisko opiekuna</dt>
					<dd>{caregiverName}</dd>
				</div>
				<div className="al-meta-item">
					<dt>Data wysłania zaproszenia</dt>
					<dd>{formatDateTime(invitation.createdAt)}</dd>
				</div>
			</dl>

			{actionError && (
				<p className="al-alert al-alert-error" role="alert">
					{actionError}
				</p>
			)}

			<div className="al-question-box">
				<h2 className="al-question-title">Czy zgadzasz się na dodanie tego opiekuna?</h2>
				<div className="al-actions-stack">
					<button
						type="button"
						className="al-btn al-btn-primary"
						onClick={() => setPendingAction('accept')}
					>
						Potwierdzam — dodaj opiekuna
					</button>
					<button
						type="button"
						className="al-btn al-btn-danger"
						onClick={() => setPendingAction('reject')}
					>
						Odrzuć zaproszenie
					</button>
				</div>
			</div>

			<ConfirmModal
				isOpen={pendingAction != null}
				title={
					pendingAction === 'accept'
						? 'Potwierdzić dodanie opiekuna?'
						: 'Odrzucić zaproszenie?'
				}
				description={
					pendingAction === 'accept'
						? `Czy na pewno chcesz wyrazić zgodę, aby ${caregiverName} reprezentował(a) Cię przy zleceniach w Drobnej Pomocy?`
						: `Czy na pewno chcesz odrzucić zaproszenie od ${caregiverName}?`
				}
				confirmLabel={
					isSubmitting
						? 'Zapisywanie...'
						: pendingAction === 'accept'
							? 'Tak, potwierdzam'
							: 'Tak, odrzuć zaproszenie'
				}
				tone={pendingAction === 'accept' ? 'primary' : 'danger'}
				isSubmitting={isSubmitting}
				onConfirm={handleConfirmAction}
				onCancel={() => setPendingAction(null)}
			/>
		</section>
	);
}

export default ConfirmCaregiverLinkView;
