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
	getProgressStepperState,
} from '../../utils/serviceRequests';
import {
	LINK_SERVER_ERROR,
	resolveCategoryName,
	useLinkResource,
} from './linkApiUtils';
import type { LinkFetchResult } from './linkApiUtils';
import {
	LinkAssignmentSummary,
	LinkErrorCard,
	LinkLoadingCard,
} from './LinkStateCards';

interface TrackRequestLinkViewProps {
	token: string;
	onLinkExpired: () => void;
}

interface TrackRequestBundle {
	request: LinkServiceRequest;
	assignment: LinkAssignment | null;
	categories: ServiceCategory[];
}

async function fetchTrackRequestBundle(
	token: string
): Promise<LinkFetchResult<TrackRequestBundle>> {
	const [reqRes, assignmentRes, categoriesRes] = await Promise.all([
		getLinkServiceRequest(token),
		getLinkAssignment(token).catch(() => null),
		listServiceCategories().catch(() => null),
	]);
	if (reqRes.status !== 200) {
		return { status: reqRes.status };
	}
	return {
		status: 200,
		data: {
			request: reqRes.data,
			assignment: assignmentRes && assignmentRes.status === 200 ? assignmentRes.data : null,
			categories:
				categoriesRes && categoriesRes.status === 200 ? categoriesRes.data.data : [],
		},
	};
}

function TrackRequestLinkView({ token, onLinkExpired }: TrackRequestLinkViewProps) {
	const { data, isLoading, error, reload } = useLinkResource(
		token,
		fetchTrackRequestBundle,
		onLinkExpired,
		'Nie udało się pobrać informacji o zleceniu.'
	);

	if (isLoading) {
		return <LinkLoadingCard message="Ładowanie statusu zlecenia..." />;
	}

	if (error || !data) {
		return (
			<LinkErrorCard
				title="Nie udało się wczytać zlecenia"
				message={error ?? LINK_SERVER_ERROR}
				onRetry={reload}
			/>
		);
	}

	const { request, assignment, categories } = data;
	const categoryName = resolveCategoryName(categories, request.categoryId);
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
					<button type="button" className="al-btn al-btn-secondary" onClick={reload}>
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

					<LinkAssignmentSummary
						assignment={assignment}
						showFinishedAt
						finishedLabel="Zakończenie pracy"
					/>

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
