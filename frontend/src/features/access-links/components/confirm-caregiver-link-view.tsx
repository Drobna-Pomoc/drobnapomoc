import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
	acceptCaregiverLinkThroughLink,
	rejectCaregiverLinkThroughLink,
} from '@/api/generated/caregivers';
import type { LinkCaregiverInvitation } from '@/api/generated/caregivers-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getCsrfHeaders } from '@/lib/api-client';
import {
	DEFAULT_CAREGIVER_REPRESENTATION_CLAUSE,
	useConsentPolicy,
} from '@/lib/consent-policy';
import { formatDateTime } from '@/utils/format';
import {
	LINK_SERVER_ERROR,
	accessLinksKeys,
	runLinkMutation,
	useLinkCaregiverInvitation,
} from '../api/access-links-api';
import { LinkErrorCard, LinkLoadingCard } from './link-state-cards';

export interface ConfirmCaregiverLinkViewProps {
	token: string;
	onLinkExpired: () => void;
}

export function ConfirmCaregiverLinkView({
	token,
	onLinkExpired,
}: ConfirmCaregiverLinkViewProps) {
	const queryClient = useQueryClient();
	const {
		data: invitation,
		isLoading,
		error: loadError,
		reload,
	} = useLinkCaregiverInvitation(token, onLinkExpired);

	const { policy: consentPolicy } = useConsentPolicy();
	const [actionError, setActionError] = useState<string | null>(null);
	const [pendingAction, setPendingAction] = useState<'accept' | 'reject' | null>(null);
	const [submittedOutcome, setSubmittedOutcome] = useState<'accepted' | 'rejected' | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleConfirmAction = async () => {
		if (!pendingAction) {
			return;
		}
		const action = pendingAction;
		setActionError(null);
		setIsSubmitting(true);

		await runLinkMutation(
			() => {
				const headers = getCsrfHeaders();
				return action === 'accept'
					? acceptCaregiverLinkThroughLink(token, { headers })
					: rejectCaregiverLinkThroughLink(token, { headers });
			},
			{
				fallbackError:
					action === 'accept'
						? 'Nie udało się potwierdzić opiekuna.'
						: 'Nie udało się odrzucić zaproszenia.',
				onExpired: () => {
					setPendingAction(null);
					onLinkExpired();
				},
				onSuccess: (updatedInvitation) => {
					queryClient.setQueryData<LinkCaregiverInvitation>(
						accessLinksKeys.caregiverInvitation(token),
						updatedInvitation
					);
					setPendingAction(null);
					setSubmittedOutcome(action === 'accept' ? 'accepted' : 'rejected');
				},
				onError: (message) => {
					setPendingAction(null);
					setActionError(message);
				},
			}
		);
		setIsSubmitting(false);
	};

	if (isLoading) {
		return <LinkLoadingCard message="Ładowanie zaproszenia od opiekuna..." />;
	}

	if (loadError || !invitation) {
		return (
			<LinkErrorCard
				title="Nie udało się wczytać zaproszenia"
				message={loadError ?? LINK_SERVER_ERROR}
				onRetry={reload}
			/>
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

			<div className="al-consent-box">
				<h2 className="al-consent-title">Treść zgody na reprezentowanie</h2>
				<p className="al-consent-text">
					{consentPolicy?.caregiverRepresentationClause ??
						DEFAULT_CAREGIVER_REPRESENTATION_CLAUSE}
				</p>
				{consentPolicy?.policyVersion && (
					<p className="al-consent-meta">
						Polityka prywatności — wersja {consentPolicy.policyVersion}
					</p>
				)}
			</div>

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
