import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { useNotifications } from '@/stores/notifications';

afterEach(() => {
	useNotifications.getState().clearNotifications();
});
