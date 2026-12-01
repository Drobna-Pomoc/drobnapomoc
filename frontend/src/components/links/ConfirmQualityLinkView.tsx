import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
	confirmQualityThroughLink,
	getLinkAssignment,
} from '../../api/generated/assignments';
import type { LinkAssignment } from '../../api/generated/assignments-model';
import { listServiceCategories } from '../../api/generated/dictionaries';
import type { ServiceCategory } from '../../api/generated/dictionaries-model';
import { formatDateTime, formatPln } from '../../utils/serviceRequests';
import ConfirmModal from '../common/ConfirmModal';
import {
	LINK_SERVER_ERROR,
	extractLinkErrorMessage,
	getCsrfHeaders,
} from './linkApiUtils';

interface ConfirmQualityLinkViewProps {
	token: string;
	onLinkExpired: () => void;
}

function ConfirmQualityLinkView({ token, onLinkExpired }: ConfirmQualityLinkViewProps) {
	const [assignment, setAssignment] = useState<LinkAssignment | null>(null);
	const [categories, setCategories] = useState<ServiceCategory[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [actionError, setActionError] = useState<string | null>(null);
	const [isConfirmOkOpen, setIsConfirmOkOpen] = useState(false);
	const [isComplaintOpen, setIsComplaintOpen] = useState(false);
	const [complaintDescription, setComplaintDescription] = useState('');
	const [submittedOutcome, setSubmittedOutcome] = useState<'ok' | 'complaint' | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		let cancelled = false;

		void Promise.all([
			getLinkAssignment(token),
			listServiceCategories().catch(() => null),
		])
			.then(([assignmentRes, categoriesRes]) => {
				if (cancelled) {
					return;
				}
				if (assignmentRes.status === 410) {
					onLinkExpired();
					return;
				}
				if (assignmentRes.status === 200) {
					setAssignment(assignmentRes.data);
				} else {
					setLoadError('Nie udało się pobrać danych realizacji.');
				}
				if (categoriesRes && categoriesRes.status === 200) {
					setCategories(categoriesRes.data.data);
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

	const submitQuality = async (qualityOk: boolean, description?: string) => {
		setActionError(null);
		setIsSubmitting(true);
		try {
			const res = await confirmQualityThroughLink(
				token,
				{
					qualityOk,
					...(description ? { complaintDescription: description } : {}),
				},
				{ headers: getCsrfHeaders() }
			);
			if (res.status === 410) {
				setIsConfirmOkOpen(false);
				onLinkExpired();
				return;
			}
			if (res.status === 200) {
				setAssignment(res.data);
				setIsConfirmOkOpen(false);
				setSubmittedOutcome(qualityOk ? 'ok' : 'complaint');
			} else if (res.status >= 500) {
				setIsConfirmOkOpen(false);
				setActionError(LINK_SERVER_ERROR);
			} else {
				setIsConfirmOkOpen(false);
				setActionError(
					extractLinkErrorMessage(res.data, 'Nie udało się zapisać oceny jakości.')
				);
			}
		} catch {
			setIsConfirmOkOpen(false);
			setActionError(LINK_SERVER_ERROR);
		} finally {
			setIsSubmitting(false);
		}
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
		return (
			<section className="al-card">
				<p className="al-loading">Ładowanie szczegółów usługi...</p>
			</section>
		);
	}

	if (loadError || !assignment) {
		return (
			<section className="al-card al-card-error" role="alert">
				<h1 className="al-title">Nie udało się wczytać wizyty</h1>
				<p className="al-subtitle">{loadError ?? LINK_SERVER_ERROR}</p>
				<div className="al-actions">
					<button type="button" className="al-btn al-btn-secondary" onClick={handleReload}>
						Spróbuj ponownie
					</button>
				</div>
			</section>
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

	const categoryName =
		categories.find((cat) => cat.id === assignment.categoryId)?.name ??
		`Kategoria #${assignment.categoryId}`;

	return (
		<section className="al-card">
			<div>
				<p className="al-eyebrow">Ocena jakości usługi (krok 2 z 2)</p>
				<h1 className="al-title">{categoryName}</h1>
			</div>

			<dl className="al-meta-grid">
				<div className="al-meta-item">
					<dt>Wykonawca</dt>
					<dd>{assignment.contractor.firstName}</dd>
				</div>
				<div className="al-meta-item">
					<dt>Ustalona cena</dt>
					<dd>{formatPln(assignment.priceMinor)}</dd>
				</div>
				<div className="al-meta-item">
					<dt>Termin wizyty</dt>
					<dd>{formatDateTime(assignment.scheduledStart)}</dd>
				</div>
			</dl>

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

export default ConfirmQualityLinkView;
