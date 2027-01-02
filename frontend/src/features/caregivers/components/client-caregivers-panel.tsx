import { useState } from 'react';
import type {
	CaregiverLinkStatus,
	ClientCaregiverLink,
} from '@/api/generated/caregivers-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { getErrorMessage } from '@/lib/api-client';
import {
	DEFAULT_CAREGIVER_REPRESENTATION_CLAUSE,
	useConsentPolicy,
} from '@/lib/consent-policy';
import { formatClientName } from '@/utils/format';
import {
	useAcceptCaregiverLink,
	useMyCaregivers,
	useRejectCaregiverLink,
	useRevokeMyCaregiverLink,
} from '../api/caregivers-api';
import { CAREGIVER_LINK_STATUSES, CAREGIVER_LINK_STATUS_LABELS } from '../utils/constants';
import {
	ClientCaregiverCard,
	type ClientCaregiverAction,
} from './client-caregiver-card';

interface PendingActionState {
	type: ClientCaregiverAction;
	link: ClientCaregiverLink;
}

const LOAD_ERROR_MESSAGE = 'Nie udało się pobrać listy opiekunów. Spróbuj ponownie.';

function getActionSuccessMessage(action: ClientCaregiverAction, caregiverName: string): string {
	switch (action) {
		case 'accept':
			return `${caregiverName} jest teraz Twoim opiekunem.`;
		case 'reject':
			return `Zaproszenie od ${caregiverName} zostało odrzucone.`;
		case 'revoke':
			return `Dostęp opiekuna ${caregiverName} został odwołany.`;
	}
}

function getActionModalConfig(
	pendingAction: PendingActionState | null,
	representationClause: string,
	isSubmitting: boolean
) {
	if (!pendingAction) {
		return {
			title: '',
			description: undefined,
			confirmLabel: '',
			tone: 'primary' as const,
		};
	}

	const caregiverName = formatClientName(pendingAction.link.caregiver);

	switch (pendingAction.type) {
		case 'accept':
			return {
				title: 'Potwierdzić dodanie opiekuna?',
				description: `Czy na pewno chcesz dodać ${caregiverName} jako swojego opiekuna? ${representationClause}`,
				confirmLabel: isSubmitting ? 'Zapisywanie...' : 'Tak, potwierdzam',
				tone: 'primary' as const,
			};
		case 'reject':
			return {
				title: 'Odrzucić zaproszenie?',
				description: `Czy na pewno chcesz odrzucić zaproszenie od ${caregiverName}? Ta osoba nie otrzyma dostępu do Twoich zleceń.`,
				confirmLabel: isSubmitting ? 'Zapisywanie...' : 'Tak, odrzuć zaproszenie',
				tone: 'danger' as const,
			};
		case 'revoke':
			return {
				title: 'Odebrać dostęp opiekunowi?',
				description: `Czy na pewno chcesz odebrać dostęp opiekunowi ${caregiverName}? Wycofa to zgodę na reprezentację — opiekun nie będzie mógł składać ani obsługiwać zleceń w Twoim imieniu.`,
				confirmLabel: isSubmitting ? 'Zapisywanie...' : 'Tak, odbierz dostęp',
				tone: 'danger' as const,
			};
	}
}

export function ClientCaregiversPanel() {
	const [statusFilter, setStatusFilter] = useState<'ALL' | CaregiverLinkStatus>('ALL');
	const { links, isLoading, error: loadError, forceReload } = useMyCaregivers({
		status: statusFilter === 'ALL' ? undefined : statusFilter,
	});
	const acceptMutation = useAcceptCaregiverLink();
	const rejectMutation = useRejectCaregiverLink();
	const revokeMutation = useRevokeMyCaregiverLink();
	const { policy: consentPolicy } = useConsentPolicy();

	const [actionFeedback, setActionFeedback] = useState<{
		tone: 'success' | 'error';
		message: string;
	} | null>(null);
	const [pendingAction, setPendingAction] = useState<PendingActionState | null>(null);

	const isSubmitting =
		acceptMutation.isPending || rejectMutation.isPending || revokeMutation.isPending;

	const filteredLinks =
		statusFilter === 'ALL' ? links : links.filter((link) => link.status === statusFilter);
	const showFilterBar = links.length > 1 || statusFilter !== 'ALL';

	const handleSelectAction = (type: ClientCaregiverAction, link: ClientCaregiverLink) => {
		setActionFeedback(null);
		setPendingAction({ type, link });
	};

	const handleConfirmAction = async () => {
		if (!pendingAction) {
			return;
		}
		const { type, link } = pendingAction;
		setActionFeedback(null);

		try {
			let updated: ClientCaregiverLink;
			if (type === 'accept') {
				updated = await acceptMutation.mutateAsync(link.id);
			} else if (type === 'reject') {
				updated = await rejectMutation.mutateAsync(link.id);
			} else {
				updated = await revokeMutation.mutateAsync(link.id);
			}
			setActionFeedback({
				tone: 'success',
				message: getActionSuccessMessage(type, formatClientName(updated.caregiver)),
			});
		} catch (err) {
			setActionFeedback({ tone: 'error', message: getErrorMessage(err) });
		} finally {
			setPendingAction(null);
		}
	};

	const representationClause =
		consentPolicy?.caregiverRepresentationClause ?? DEFAULT_CAREGIVER_REPRESENTATION_CLAUSE;
	const modalConfig = getActionModalConfig(pendingAction, representationClause, isSubmitting);

	return (
		<div className="caregiver-clients-panel">
			<div className="client-panel-header">
				<div>
					<h2 className="dashboard-panel-heading">Moi opiekunowie</h2>
					<p className="dashboard-panel-lead client-panel-lead">
						Sprawdź zaproszenia od osób, które chcą pomagać Ci w składaniu i obsłudze
						zleceń, oraz zarządzaj aktywnymi opiekunami.
					</p>
				</div>
				<div className="client-panel-header-actions">
					{!isLoading && (
						<button type="button" className="client-refresh-btn" onClick={forceReload}>
							Odśwież
						</button>
					)}
				</div>
			</div>

			{actionFeedback && (
				<div
					className={`cc-feedback cc-feedback-${actionFeedback.tone}`}
					role={actionFeedback.tone === 'error' ? 'alert' : 'status'}
				>
					{actionFeedback.message}
				</div>
			)}

			{isLoading && <p className="client-panel-state">Ładowanie listy opiekunów...</p>}

			{!isLoading && loadError && (
				<div className="client-panel-error" role="alert">
					<p>{LOAD_ERROR_MESSAGE}</p>
					<button type="button" className="client-action-btn" onClick={forceReload}>
						Spróbuj ponownie
					</button>
				</div>
			)}

			{!isLoading && !loadError && links.length === 0 && statusFilter === 'ALL' && (
				<div className="client-panel-empty">
					<p>Nie masz obecnie żadnych zaproszeń ani przypisanych opiekunów.</p>
				</div>
			)}

			{!isLoading && !loadError && (links.length > 0 || statusFilter !== 'ALL') && (
				<>
					{showFilterBar && (
						<div
							className="client-filters"
							role="region"
							aria-label="Filtry opiekunów"
						>
							<div className="client-filter-field">
								<label
									className="client-filter-label"
									htmlFor="my-caregivers-status-filter"
								>
									Status powiązania:
								</label>
								<select
									id="my-caregivers-status-filter"
									className="client-filter-select"
									value={statusFilter}
									onChange={(e) =>
										setStatusFilter(e.target.value as 'ALL' | CaregiverLinkStatus)
									}
								>
									<option value="ALL">Wszystkie statusy</option>
									{CAREGIVER_LINK_STATUSES.map((status) => (
										<option key={status} value={status}>
											{CAREGIVER_LINK_STATUS_LABELS[status]}
										</option>
									))}
								</select>
							</div>
						</div>
					)}

					{filteredLinks.length === 0 ? (
						<div className="client-panel-empty">
							<p>Brak opiekunów o wybranym statusie.</p>
							<button
								type="button"
								className="client-action-btn"
								onClick={() => setStatusFilter('ALL')}
							>
								Pokaż wszystkich
							</button>
						</div>
					) : (
						<ul className="cc-list">
							{filteredLinks.map((link) => (
								<ClientCaregiverCard
									key={link.id}
									link={link}
									onSelectAction={handleSelectAction}
								/>
							))}
						</ul>
					)}
				</>
			)}

			<ConfirmModal
				isOpen={pendingAction != null}
				title={modalConfig.title}
				description={modalConfig.description}
				confirmLabel={modalConfig.confirmLabel}
				tone={modalConfig.tone}
				isSubmitting={isSubmitting}
				onConfirm={handleConfirmAction}
				onCancel={() => setPendingAction(null)}
			/>
		</div>
	);
}
