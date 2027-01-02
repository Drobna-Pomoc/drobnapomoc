import {
	AccountProfileSection,
	AccountSettingsShell,
} from '@/features/auth/components/account-profile-section';
import { MyConsentsSection } from '@/features/consents/components/my-consents-section';
import { useUser } from '@/lib/auth';

export function SettingsRoute() {
	const userQuery = useUser();
	const user = userQuery.data;

	if (!user) {
		return null;
	}

	return (
		<AccountSettingsShell>
			<AccountProfileSection user={user} />
			<MyConsentsSection enabled={Boolean(user)} />
		</AccountSettingsShell>
	);
}

export default SettingsRoute;
