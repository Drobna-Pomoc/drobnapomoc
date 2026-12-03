import type { AssignmentActionType } from '../../hooks/useAssignmentTracking';
import ConfirmModal from '../common/ConfirmModal';

interface AssignmentActionModalProps {
	action: AssignmentActionType | null;
	textInput: string;
	onTextInputChange: (value: string) => void;
	error: string | null;
	isSubmitting: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}

function getModalConfig(
	action: AssignmentActionType | null,
	isSubmitting: boolean
): {
	title: string;
	description: string;
	confirmLabel: string;
	tone: 'primary' | 'danger';
} {
	switch (action) {
		case 'work-yes':
			return {
				title: 'Potwierdzić wykonanie pracy?',
				description:
					'Potwierdzasz, że wykonawca wykonał umówioną pracę. Decyzja jest nieodwracalna — w kolejnym kroku będziesz mógł ocenić jakość usługi.',
				confirmLabel: isSubmitting ? 'Zapisywanie...' : 'Tak, potwierdzam',
				tone: 'primary',
			};
		case 'work-no':
			return {
				title: 'Zgłosić, że praca nie została wykonana?',
				description:
					'Sprawa zostanie przekazana do weryfikacji przez naszego konsultanta. Decyzji nie będzie można zmienić.',
				confirmLabel: isSubmitting ? 'Wysyłanie...' : 'Potwierdź zgłoszenie',
				tone: 'danger',
			};
		case 'quality-ok':
			return {
				title: 'Zakończyć zlecenie bez uwag?',
				description:
					'Potwierdzasz, że usługa została wykonana prawidłowo i nie wymaga poprawek. Zlecenie zostanie oznaczone jako zakończone.',
				confirmLabel: isSubmitting ? 'Zapisywanie...' : 'Potwierdź i zakończ',
				tone: 'primary',
			};
		case 'quality-dispute':
			return {
				title: 'Zgłosić reklamację do usługi?',
				description:
					'Opisz, co zostało wykonane nieprawidłowo. Na podstawie opisu automatycznie otworzymy reklamację, którą zajmie się nasz konsultant.',
				confirmLabel: isSubmitting ? 'Wysyłanie...' : 'Wyślij reklamację',
				tone: 'danger',
			};
		case 'cancel':
			return {
				title: 'Anulować wybraną realizację?',
				description:
					'Anulowanie realizacji odwoła wizytę tego wykonawcy. Twoje zlecenie wróci do puli otwartych zleceń, aby inni wykonawcy mogli złożyć oferty.',
				confirmLabel: isSubmitting ? 'Anulowanie...' : 'Potwierdź anulowanie',
				tone: 'danger',
			};
		default:
			return { title: '', description: '', confirmLabel: '', tone: 'primary' };
	}
}

function AssignmentActionModal({
	action,
	textInput,
	onTextInputChange,
	error,
	isSubmitting,
	onConfirm,
	onCancel,
}: AssignmentActionModalProps) {
	const modalConfig = getModalConfig(action, isSubmitting);

	return (
		<ConfirmModal
			isOpen={action !== null}
			title={modalConfig.title}
			description={modalConfig.description}
			confirmLabel={modalConfig.confirmLabel}
			cancelLabel="Wróć"
			tone={modalConfig.tone}
			isSubmitting={isSubmitting}
			onConfirm={onConfirm}
			onCancel={onCancel}
		>
			{error && (
				<p className="sr-assignment-modal-error" role="alert">
					{error}
				</p>
			)}
			{action === 'cancel' && (
				<div className="sr-assignment-modal-field">
					<label htmlFor="sr-assignment-reason" className="sr-assignment-modal-label">
						Powód anulowania realizacji:
					</label>
					<textarea
						id="sr-assignment-reason"
						className="sr-assignment-modal-textarea"
						rows={3}
						value={textInput}
						onChange={(e) => onTextInputChange(e.target.value)}
						placeholder="Np. wykonawca nie może przyjechać w umówionym terminie..."
						disabled={isSubmitting}
					/>
				</div>
			)}
			{action === 'quality-dispute' && (
				<div className="sr-assignment-modal-field">
					<label htmlFor="sr-complaint-description" className="sr-assignment-modal-label">
						Opis problemu / reklamacji:
					</label>
					<textarea
						id="sr-complaint-description"
						className="sr-assignment-modal-textarea"
						rows={4}
						value={textInput}
						onChange={(e) => onTextInputChange(e.target.value)}
						placeholder="Opisz dokładnie, co wymaga poprawy lub zostało wykonane nieprawidłowo..."
						disabled={isSubmitting}
					/>
				</div>
			)}
		</ConfirmModal>
	);
}

export default AssignmentActionModal;
