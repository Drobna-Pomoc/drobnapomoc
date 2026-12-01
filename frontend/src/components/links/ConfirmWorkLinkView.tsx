import { useEffect, useState } from 'react';
import {
	confirmWorkThroughLink,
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

interface ConfirmWorkLinkViewProps {
	token: string;
	onLinkExpired: () => void;
}

function ConfirmWorkLinkView({ token, onLinkExpired }: ConfirmWorkLinkViewProps) {
	const [assignment, setAssignment] = useState<LinkAssignment | null>(null);
	const [categories, setCategories] = useState<ServiceCategory[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [actionError, setActionError] = useState<string | null>(null);
	const [pendingDecision, setPendingDecision] = useState<boolean | null>(null);
	const [submittedDecision, setSubmittedDecision] = useState<boolean | null>(null);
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

	const handleConfirmWork = async () => {
		if (pendingDecision === null) {
			return;
		}
		const workDone = pendingDecision;
		setActionError(null);
		setIsSubmitting(true);

		try {
			const res = await confirmWorkThroughLink(
				token,
				{ workDone },
				{ headers: getCsrfHeaders() }
			);
			if (res.status === 410) {
				setPendingDecision(null);
				onLinkExpired();
				return;
			}
			if (res.status === 200) {
				setAssignment(res.data);
				setSubmittedDecision(workDone);
				setPendingDecision(null);
			} else if (res.status >= 500) {
				setPendingDecision(null);
				setActionError(LINK_SERVER_ERROR);
			} else {
				setPendingDecision(null);
				setActionError(
					extractLinkErrorMessage(res.data, 'Nie udało się zapisać potwierdzenia.')
				);
			}
		} catch {
			setPendingDecision(null);
			setActionError(LINK_SERVER_ERROR);
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isLoading) {
		return (
			<section className="al-card">
				<p className="al-loading">Ładowanie szczegółów wizyty...</p>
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

	const categoryName =
		categories.find((cat) => cat.id === assignment.categoryId)?.name ??
		`Kategoria #${assignment.categoryId}`;

	return (
		<section className="al-card">
			<div>
				<p className="al-eyebrow">Potwierdzenie wykonania pracy (krok 1 z 2)</p>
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
				{assignment.finishedAt && (
					<div className="al-meta-item">
						<dt>Zgłoszone zakończenie</dt>
						<dd>{formatDateTime(assignment.finishedAt)}</dd>
					</div>
				)}
			</dl>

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

export default ConfirmWorkLinkView;
