import { useEffect, useState } from 'react';
import { getLinkAssignment } from '../../api/generated/assignments';
import type { LinkAssignment } from '../../api/generated/assignments-model';
import { listServiceCategories } from '../../api/generated/dictionaries';
import type { ServiceCategory } from '../../api/generated/dictionaries-model';
import { getLinkServiceRequest } from '../../api/generated/service-requests';
import type { LinkServiceRequest } from '../../api/generated/service-requests-model';
import {
	ASSIGNMENT_STATUS_LABELS,
	ASSIGNMENT_STATUS_TONES,
	SERVICE_REQUEST_PROGRESS_STEPS,
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
	formatDateTime,
	formatPln,
	getProgressStepperState,
} from '../../utils/serviceRequests';
import { LINK_SERVER_ERROR } from './linkApiUtils';

interface TrackRequestLinkViewProps {
	token: string;
	onLinkExpired: () => void;
}

function TrackRequestLinkView({ token, onLinkExpired }: TrackRequestLinkViewProps) {
	const [request, setRequest] = useState<LinkServiceRequest | null>(null);
	const [assignment, setAssignment] = useState<LinkAssignment | null>(null);
	const [categories, setCategories] = useState<ServiceCategory[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		let cancelled = false;

		void Promise.all([
			getLinkServiceRequest(token),
			getLinkAssignment(token).catch(() => null),
			listServiceCategories().catch(() => null),
		])
			.then(([reqRes, assignmentRes, categoriesRes]) => {
				if (cancelled) {
					return;
				}
				if (reqRes.status === 410) {
					onLinkExpired();
					return;
				}
				if (reqRes.status !== 200) {
					setError('Nie udało się pobrać informacji o zleceniu.');
					return;
				}
				setRequest(reqRes.data);
				if (assignmentRes && assignmentRes.status === 200) {
					setAssignment(assignmentRes.data);
				} else {
					setAssignment(null);
				}
				if (categoriesRes && categoriesRes.status === 200) {
					setCategories(categoriesRes.data.data);
				}
			})
			.catch(() => {
				if (!cancelled) {
					setError(LINK_SERVER_ERROR);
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
		setError(null);
		setReloadKey((prev) => prev + 1);
	};

	if (isLoading) {
		return (
			<section className="al-card">
				<p className="al-loading">Ładowanie statusu zlecenia...</p>
			</section>
		);
	}

	if (error || !request) {
		return (
			<section className="al-card al-card-error" role="alert">
				<h1 className="al-title">Nie udało się wczytać zlecenia</h1>
				<p className="al-subtitle">{error ?? LINK_SERVER_ERROR}</p>
				<div className="al-actions">
					<button type="button" className="al-btn al-btn-secondary" onClick={handleReload}>
						Spróbuj ponownie
					</button>
				</div>
			</section>
		);
	}

	const categoryName =
		categories.find((cat) => cat.id === request.categoryId)?.name ??
		`Kategoria #${request.categoryId}`;
	const statusLabel = SERVICE_REQUEST_STATUS_LABELS[request.status];
	const statusTone = SERVICE_REQUEST_STATUS_TONES[request.status];
	const stepperState = getProgressStepperState(request.status);

	return (
		<>
			<section className="al-card">
				<div className="al-header-row">
					<div>
						<p className="al-eyebrow">Zlecenie #{request.id}</p>
						<h1 className="al-title">{categoryName}</h1>
					</div>
					<span className={`al-badge al-badge-${statusTone}`}>{statusLabel}</span>
				</div>

				{stepperState && (
					<ol className="al-stepper" aria-label="Postęp realizacji zlecenia">
						{SERVICE_REQUEST_PROGRESS_STEPS.map((step, index) => {
							const isDone = index < stepperState.completedCount;
							const isCurrent = index === stepperState.currentIndex;
							return (
								<li
									key={step.status}
									className={`al-stepper-step${isDone ? ' al-stepper-step-done' : ''}${isCurrent ? ' al-stepper-step-current' : ''}`}
									aria-current={isCurrent ? 'step' : undefined}
								>
									<span className="al-stepper-dot" aria-hidden="true">
										{isDone ? '✓' : index + 1}
									</span>
									<span className="al-stepper-label">{step.label}</span>
								</li>
							);
						})}
					</ol>
				)}

				<dl className="al-meta-grid">
					<div className="al-meta-item al-meta-item-full">
						<dt>Opis zlecenia</dt>
						<dd>{request.description}</dd>
					</div>
					<div className="al-meta-item">
						<dt>Data zgłoszenia</dt>
						<dd>{formatDateTime(request.createdAt)}</dd>
					</div>
					{(request.preferredFrom || request.preferredTo) && (
						<div className="al-meta-item">
							<dt>Preferowany termin</dt>
							<dd>
								{request.preferredFrom ? formatDateTime(request.preferredFrom) : '—'}
								{request.preferredTo
									? ` – ${formatDateTime(request.preferredTo)}`
									: ''}
							</dd>
						</div>
					)}
				</dl>

				<div className="al-actions">
					<button type="button" className="al-btn al-btn-secondary" onClick={handleReload}>
						Odśwież status
					</button>
				</div>
			</section>

			{assignment && (
				<section className="al-card" aria-label="Szczegóły wizyty wykonawcy">
					<div className="al-header-row">
						<h2 className="al-section-title">Szczegóły wizyty</h2>
						<span
							className={`al-badge al-badge-${ASSIGNMENT_STATUS_TONES[assignment.status]}`}
						>
							{ASSIGNMENT_STATUS_LABELS[assignment.status]}
						</span>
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
							<dt>Planowany termin wizyty</dt>
							<dd>{formatDateTime(assignment.scheduledStart)}</dd>
						</div>
						{assignment.finishedAt && (
							<div className="al-meta-item">
								<dt>Zakończenie pracy</dt>
								<dd>{formatDateTime(assignment.finishedAt)}</dd>
							</div>
						)}
					</dl>

					<div className="al-help-box">
						Ze względów bezpieczeństwa 4-cyfrowy kod wizyty znajduje się wyłącznie w
						osobnej wiadomości SMS oraz w panelu po zalogowaniu.
					</div>
				</section>
			)}
		</>
	);
}

export default TrackRequestLinkView;
