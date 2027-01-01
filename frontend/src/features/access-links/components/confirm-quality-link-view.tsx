import { useState } from 'react';
import type { FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { confirmQualityThroughLink } from '@/api/generated/assignments';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getCsrfHeaders } from '@/lib/api-client';
import { resolveCategoryName } from '@/utils/format';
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

export interface ConfirmQualityLinkViewProps {
	token: string;
	onLinkExpired: () => void;
}

export function ConfirmQualityLinkView({ token, onLinkExpired }: ConfirmQualityLinkViewProps) {
	const queryClient = useQueryClient();
	const {
		data,
		isLoading,
		error: loadError,
		reload,
	} = useLinkAssignmentData(token, onLinkExpired);

	const [actionError, setActionError] = useState<string | null>(null);
	const [isConfirmOkOpen, setIsConfirmOkOpen] = useState(false);
	const [isComplaintOpen, setIsComplaintOpen] = useState(false);
	const [complaintDescription, setComplaintDescription] = useState('');
	const [submittedOutcome, setSubmittedOutcome] = useState<'ok' | 'complaint' | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const submitQuality = async (qualityOk: boolean, description?: string) => {
		setActionError(null);
		setIsSubmitting(true);

		await runLinkMutation(
			() =>
				confirmQualityThroughLink(
					token,
					{
						qualityOk,
						...(description ? { complaintDescription: description } : {}),
					},
					{ headers: getCsrfHeaders() }
				),
			{
				fallbackError: 'Nie udało się zapisać oceny jakości.',
				onExpired: () => {
					setIsConfirmOkOpen(false);
					onLinkExpired();
				},
				onSuccess: (updatedAssignment) => {
					queryClient.setQueryData<LinkAssignmentBundle>(
						accessLinksKeys.assignment(token),
						(prev) => (prev ? { ...prev, assignment: updatedAssignment } : prev)
					);
					setIsConfirmOkOpen(false);
					setSubmittedOutcome(qualityOk ? 'ok' : 'complaint');
				},
				onError: (message) => {
					setIsConfirmOkOpen(false);
					setActionError(message);
				},
			}
		);
		setIsSubmitting(false);
	};

	const handleComplaintSubmit = (event: FormEvent) => {
		event.preventDefault();
		const trimmed = complaintDescription.trim();
		if (trimmed.length < 10) {
			setActionError('Opisz krótko problem (przynajmniej 10 znaków).');
			return;
		}
		void submitQuality(false, trimmed);
	};

	if (isLoading) {
		return <LinkLoadingCard message="Ładowanie szczegółów usługi..." />;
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

	if (submittedOutcome !== null) {
		return (
			<section
				className={`al-card ${submittedOutcome === 'ok' ? 'al-card-success' : 'al-card-warning'}`}
				role="status"
			>
				<p className="al-eyebrow">Ocena zapisana</p>
				<h1 className="al-title">
					{submittedOutcome === 'ok'
						? 'Dziękujemy! Zlecenie zostało zakończone'
						: 'Reklamacja została zgłoszona'}
				</h1>
				<p className="al-subtitle">
					{submittedOutcome === 'ok'
						? 'Cieszymy się, że usługa została wykonana dobrze. Zapraszamy ponownie w razie potrzeby!'
						: 'Nasz konsultant zapozna się z opisem problemu i poinformuje Cię SMS-em o kolejnych krokach.'}
				</p>
			</section>
		);
	}

	const { assignment, categories } = data;
	const categoryName = resolveCategoryName(categories, assignment.categoryId);

	return (
		<section className="al-card">
			<div>
				<p className="al-eyebrow">Ocena jakości usługi (krok 2 z 2)</p>
				<h1 className="al-title">{categoryName}</h1>
			</div>

			<LinkAssignmentSummary assignment={assignment} />

			{actionError && (
				<p className="al-alert al-alert-error" role="alert">
					{actionError}
				</p>
			)}

			<div className="al-question-box">
				<h2 className="al-question-title">
					Czy usługa została wykonana dobrze i bez zastrzeżeń?
				</h2>

				<div className="al-actions-stack">
					<button
						type="button"
						className="al-btn al-btn-primary"
						onClick={() => {
							setIsComplaintOpen(false);
							setActionError(null);
							setIsConfirmOkOpen(true);
						}}
						disabled={isSubmitting}
					>
						Tak, wszystko w porządku
					</button>
					<button
						type="button"
						className="al-btn al-btn-danger"
						onClick={() => {
							setActionError(null);
							setIsComplaintOpen((prev) => !prev);
						}}
						disabled={isSubmitting}
					>
						Zgłoś zastrzeżenia (reklamacja)
					</button>
				</div>

				{isComplaintOpen && (
					<form className="al-complaint-form" onSubmit={handleComplaintSubmit}>
						<label className="al-textarea-label" htmlFor="al-complaint-description">
							Opisz, co zostało wykonane nieprawidłowo:
						</label>
						<textarea
							id="al-complaint-description"
							className="al-textarea"
							rows={4}
							value={complaintDescription}
							onChange={(e) => setComplaintDescription(e.target.value)}
							placeholder="Opisz zastrzeżenia do wykonanej pracy (min. 10 znaków)..."
						/>
						<div className="al-actions">
							<button
								type="button"
								className="al-btn al-btn-secondary"
								onClick={() => {
									setIsComplaintOpen(false);
									setActionError(null);
								}}
								disabled={isSubmitting}
							>
								Anuluj
							</button>
							<button
								type="submit"
								className="al-btn al-btn-danger"
								disabled={isSubmitting}
							>
								{isSubmitting ? 'Wysyłanie reklamacji...' : 'Wyślij reklamację'}
							</button>
						</div>
					</form>
				)}
			</div>

			<ConfirmModal
				isOpen={isConfirmOkOpen}
				title="Zakończyć zlecenie jako wykonane dobrze?"
				description="Po potwierdzeniu zlecenie zostanie oznaczone jako zakończone."
				confirmLabel={isSubmitting ? 'Zapisywanie...' : 'Tak, wszystko w porządku'}
				tone="primary"
				isSubmitting={isSubmitting}
				onConfirm={() => void submitQuality(true)}
				onCancel={() => setIsConfirmOkOpen(false)}
			/>
		</section>
	);
}
