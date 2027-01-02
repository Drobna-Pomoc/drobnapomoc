import { create } from 'zustand';

export type NotificationType = 'info' | 'warning' | 'success' | 'error';

export interface Notification {
	id: string;
	type: NotificationType;
	title: string;
	message?: string;
}

interface NotificationsStore {
	notifications: Notification[];
	addNotification: (notification: Omit<Notification, 'id'>) => void;
	dismissNotification: (id: string) => void;
	clearNotifications: () => void;
}

let notificationSeq = 0;

function createNotificationId(): string {
	notificationSeq += 1;
	return `notif-${Date.now()}-${notificationSeq}`;
}

export const useNotifications = create<NotificationsStore>((set) => ({
	notifications: [],
	addNotification: (notification) =>
		set((state) => ({
			notifications: [
				...state.notifications,
				{ id: createNotificationId(), ...notification },
			],
		})),
	dismissNotification: (id) =>
		set((state) => ({
			notifications: state.notifications.filter((item) => item.id !== id),
		})),
	clearNotifications: () => set({ notifications: [] }),
}));
