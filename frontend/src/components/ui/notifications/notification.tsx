import { useEffect } from 'react';
import type { Notification as NotificationItem } from '@/stores/notifications';

interface NotificationProps {
	notification: NotificationItem;
	onDismiss: (id: string) => void;
	autoDismissMs?: number;
}

export function Notification({
	notification: { id, type, title, message },
	onDismiss,
	autoDismissMs = 5000,
}: NotificationProps) {
	useEffect(() => {
		if (autoDismissMs <= 0) {
			return;
		}
		const timer = window.setTimeout(() => {
			onDismiss(id);
		}, autoDismissMs);
		return () => window.clearTimeout(timer);
	}, [id, onDismiss, autoDismissMs]);

	return (
		<div
			className={`notification-card notification-card-${type}`}
			role={type === 'error' ? 'alert' : 'status'}
		>
			<div className="notification-body">
				<p className="notification-title">{title}</p>
				{message && <p className="notification-message">{message}</p>}
			</div>
			<button
				type="button"
				className="notification-close"
				onClick={() => onDismiss(id)}
				aria-label="Zamknij powiadomienie"
			>
				×
			</button>
		</div>
	);
}
