import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { confirmWorkThroughLink } from '@/api/generated/assignments';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getCsrfHeaders } from '@/lib/api-client';
import { resolveCategoryName } from '@/lib/dictionaries';
import {
	LINK_SERVER_ERROR,
	accessLinksKeys,
	runLinkMutation,
	useLinkAssignmentData,
	type LinkAssignmentBundle,
} from '../api/access-links-api';
import {
	LinkAssignmentSummary,
	LinkErrorCard,
	LinkLoadingCard,
} from './link-state-cards';

export interface ConfirmWorkLinkViewProps {
	token: string;
	onLinkExpired: () => void;
}

export function ConfirmWorkLinkView({ token, onLinkExpired }: ConfirmWorkLinkViewProps) {
	const queryClient = useQueryClient();
	const {
		data,
		isLoading,
		error: loadError,
		reload,
	} = useLinkAssignmentData(token, onLinkExpired);

	const [actionError, setActionError] = useState<string | null>(null);
	const [pendingDecision, setPendingDecision] = useState<boolean | null>(null);
	const [submittedDecision, setSubmittedDecision] = useState<boolean | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleConfirmWork = async () => {
		if (pendingDecision === null) {
			return;
		}
		const workDone = pendingDecision;
		setActionError(null);
		setIsSubmitting(true);

		await runLinkMutation(
			() => confirmWorkThroughLink(token, { workDone }, { headers: getCsrfHeaders() }),
			{
				fallbackError: 'Nie udało się zapisać potwierdzenia.',
				onExpired: () => {
					setPendingDecision(null);
					onLinkExpired();
				},
				onSuccess: (updatedAssignment) => {
					queryClient.setQueryData<LinkAssignmentBundle>(
						accessLinksKeys.assignment(token),
						(prev) => (prev ? { ...prev, assignment: updatedAssignment } : prev)
					);
					setSubmittedDecision(workDone);
					setPendingDecision(null);
				},
				onError: (message) => {
					setPendingDecision(null);
					setActionError(message);
				},
			}
		);
		setIsSubmitting(false);
	};

	if (isLoading) {
		return <LinkLoadingCard message="Ładowanie szczegółów wizyty..." />;
	}

	if (loadError || !data) {
		return (
			<LinkErrorCard
				title="Nie udało się wczytać wizyty"
				message={loadError ?? LINK_SERVER_ERROR}
				onRetry={reload}
			/>
		);
	}

	if (submittedDecision !== null) {
		return (
			<section
				className={`al-card ${submittedDecision ? 'al-card-success' : 'al-card-warning'}`}
				role="status"
			>
				<p className="al-eyebrow">Potwierdzenie zapisane</p>
				<h1 className="al-title">
					{submittedDecision
						? 'Dziękujemy za potwierdzenie wykonania pracy'
						: 'Zgłoszenie przekazano do konsultanta'}
				</h1>
				<p className="al-subtitle">
					{submittedDecision
						? 'Za chwilę wyślemy osobny SMS z prośbą o ocenę jakości wykonanej usługi.'
						: 'Nasz konsultant skontaktuje się z Tobą, aby wyjaśnić sytuację i pomóc rozwiązać problem.'}
				</p>
			</section>
		);
	}

	const { assignment, categories } = data;
	const categoryName = resolveCategoryName(categories, assignment.categoryId);

	return (
		<section className="al-card">
			<div>
				<p className="al-eyebrow">Potwierdzenie wykonania pracy (krok 1 z 2)</p>
				<h1 className="al-title">{categoryName}</h1>
			</div>

			<LinkAssignmentSummary assignment={assignment} showFinishedAt />

			{actionError && (
				<p className="al-alert al-alert-error" role="alert">
					{actionError}
				</p>
			)}

			<div className="al-question-box">
				<h2 className="al-question-title">Czy wykonawca wykonał umówioną pracę?</h2>
				<div className="al-actions-stack">
					<button
						type="button"
						className="al-btn al-btn-primary"
						onClick={() => setPendingDecision(true)}
					>
						Tak, praca została wykonana
					</button>
					<button
						type="button"
						className="al-btn al-btn-danger"
						onClick={() => setPendingDecision(false)}
					>
						Nie, praca nie została wykonana
					</button>
				</div>
			</div>

			<ConfirmModal
				isOpen={pendingDecision !== null}
				title={
					pendingDecision
						? 'Potwierdzić wykonanie pracy?'
						: 'Zgłosić niewykonanie pracy?'
				}
				description={
					pendingDecision
						? 'Po potwierdzeniu otrzymasz kolejną wiadomość SMS z prośbą o ocenę jakości usługi.'
						: 'Zlecenie zostanie przekazane do weryfikacji naszego konsultanta.'
				}
				confirmLabel={
					isSubmitting
						? 'Zapisywanie...'
						: pendingDecision
							? 'Tak, potwierdzam'
							: 'Tak, przekaż konsultantowi'
				}
				tone={pendingDecision ? 'primary' : 'danger'}
				isSubmitting={isSubmitting}
				onConfirm={handleConfirmWork}
				onCancel={() => setPendingDecision(null)}
			/>
		</section>
	);
}
