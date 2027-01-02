import { ProgressStepper } from '@/components/ui/progress-stepper';
import { resolveCategoryName } from '@/lib/dictionaries';
import { formatDateTime } from '@/utils/format';
import { LINK_SERVER_ERROR, useLinkTrackRequest } from '../api/access-links-api';
import {
	LINK_ASSIGNMENT_STATUS_LABELS,
	LINK_ASSIGNMENT_STATUS_TONES,
	LINK_REQUEST_STATUS_LABELS,
	LINK_REQUEST_STATUS_TONES,
} from '../utils/status-labels';
import {
	LinkAssignmentSummary,
	LinkErrorCard,
	LinkLoadingCard,
} from './link-state-cards';

export interface TrackRequestLinkViewProps {
	token: string;
	onLinkExpired: () => void;
}

export function TrackRequestLinkView({ token, onLinkExpired }: TrackRequestLinkViewProps) {
	const { data, isLoading, error, reload } = useLinkTrackRequest(token, onLinkExpired);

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
	const statusLabel = LINK_REQUEST_STATUS_LABELS[request.status];
	const statusTone = LINK_REQUEST_STATUS_TONES[request.status];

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

				<ProgressStepper status={request.status} variant="link" />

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
							className={`al-badge al-badge-${LINK_ASSIGNMENT_STATUS_TONES[assignment.status]}`}
						>
							{LINK_ASSIGNMENT_STATUS_LABELS[assignment.status]}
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
