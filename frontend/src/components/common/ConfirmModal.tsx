import { useEffect, useId } from 'react';
import type { ReactNode } from 'react';
import './ConfirmModal.css';

interface ConfirmModalProps {
	isOpen: boolean;
	title: string;
	description?: string;
	confirmLabel: string;
	cancelLabel?: string;
	tone?: 'primary' | 'danger';
	isSubmitting?: boolean;
	onConfirm: () => void;
	onCancel: () => void;
	children?: ReactNode;
}

function ConfirmModal({
	isOpen,
	title,
	description,
	confirmLabel,
	cancelLabel = 'Wróć',
	tone = 'primary',
	isSubmitting = false,
	onConfirm,
	onCancel,
	children,
}: ConfirmModalProps) {
	const titleId = useId();

	useEffect(() => {
		if (!isOpen) {
			return;
		}
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape' && !isSubmitting) {
				onCancel();
			}
		};
		document.addEventListener('keydown', handleKeyDown);
		return () => {
			document.removeEventListener('keydown', handleKeyDown);
		};
	}, [isOpen, isSubmitting, onCancel]);

	if (!isOpen) {
		return null;
	}

	return (
		<div className="confirm-modal-backdrop">
			<div
				className="confirm-modal"
				role="dialog"
				aria-modal="true"
				aria-labelledby={titleId}
			>
				<h3 id={titleId} className="confirm-modal-title">
					{title}
				</h3>
				{description && <p className="confirm-modal-description">{description}</p>}
				{children && <div className="confirm-modal-body">{children}</div>}
				<div className="confirm-modal-actions">
					<button
						type="button"
						className="confirm-modal-cancel"
						onClick={onCancel}
						disabled={isSubmitting}
					>
						{cancelLabel}
					</button>
					<button
						type="button"
						className={`confirm-modal-confirm confirm-modal-confirm-${tone}`}
						onClick={onConfirm}
						disabled={isSubmitting}
					>
						{confirmLabel}
					</button>
				</div>
			</div>
		</div>
	);
}

export default ConfirmModal;
