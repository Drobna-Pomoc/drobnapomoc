import { Notification } from './notification';
import { useNotifications } from '@/stores/notifications';

export function Notifications() {
	const notifications = useNotifications((state) => state.notifications);
	const dismissNotification = useNotifications((state) => state.dismissNotification);

	if (notifications.length === 0) {
		return null;
	}

	return (
		<div
			aria-live="polite"
			aria-label="Powiadomienia"
			className="notifications-region"
		>
			{notifications.map((notification) => (
				<Notification
					key={notification.id}
					notification={notification}
					onDismiss={dismissNotification}
				/>
			))}
		</div>
	);
}
