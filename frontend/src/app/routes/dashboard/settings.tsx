import { AccountProfileSection, AccountSettingsShell } from '@/features/auth';
import { MyConsentsSection } from '@/features/consents';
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
