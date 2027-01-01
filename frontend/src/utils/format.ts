import type { City, ServiceCategory } from '@/api/generated/dictionaries-model';

export const CLIENT_PHONE_PATTERN = /^(\+48)?[0-9]{9}$/;
export const REGISTER_PHONE_PATTERN = /^\+?[0-9]{9,15}$/;
export const POSTAL_CODE_PATTERN = /^[0-9]{2}-[0-9]{3}$/;

export function formatPln(minor: number): string {
	const zl = minor / 100;
	return Number.isInteger(zl) ? `${zl} zł` : `${zl.toFixed(2).replace('.', ',')} zł`;
}

export function formatDateTime(iso: string): string {
	return new Intl.DateTimeFormat('pl-PL', {
		dateStyle: 'medium',
		timeStyle: 'short',
	}).format(new Date(iso));
}

export function formatClientName(client: { firstName: string; lastName: string }): string {
	return `${client.firstName} ${client.lastName}`.trim();
}

export function formatClientAddress(
	client: {
		street: string;
		houseNumber: string;
		apartmentNumber?: string;
		postalCode: string;
	},
	location?: string
): string {
	const housePart = client.apartmentNumber
		? `${client.houseNumber}/${client.apartmentNumber}`
		: client.houseNumber;
	const base = `${client.street} ${housePart}, ${client.postalCode}`;
	return location ? `${base} ${location}` : base;
}

export function findCityIdByDistrictId(cities: readonly City[], districtId: number): string {
	for (const city of cities) {
		if (city.districts.some((district) => district.id === districtId)) {
			return String(city.id);
		}
	}
	return '';
}

export function formatDistrictLocation(
	cities: readonly City[],
	districtId: number
): string | undefined {
	for (const city of cities) {
		const district = city.districts.find((d) => d.id === districtId);
		if (district) {
			return `${city.name} (${district.name})`;
		}
	}
	return undefined;
}

export function resolveCategoryName(
	categories: readonly ServiceCategory[],
	categoryId: number
): string {
	return categories.find((cat) => cat.id === categoryId)?.name ?? `Kategoria #${categoryId}`;
}

export function getClientPersonKey(client: {
	firstName: string;
	lastName: string;
	phone: string;
}): string {
	return `${formatClientName(client).toLowerCase()}|${client.phone.trim()}`;
}

export function buildClientFilterOptions(
	clients: readonly { firstName: string; lastName: string; phone: string }[]
): { key: string; label: string }[] {
	const personEntries: { key: string; name: string; phone: string }[] = [];
	const seenPersonKeys = new Set<string>();
	const nameCounts = new Map<string, number>();

	for (const client of clients) {
		const key = getClientPersonKey(client);
		if (!seenPersonKeys.has(key)) {
			seenPersonKeys.add(key);
			const name = formatClientName(client);
			const normalizedName = name.toLowerCase();
			nameCounts.set(normalizedName, (nameCounts.get(normalizedName) ?? 0) + 1);
			personEntries.push({ key, name, phone: client.phone });
		}
	}

	return personEntries.map((entry) => ({
		key: entry.key,
		label:
			(nameCounts.get(entry.name.toLowerCase()) ?? 0) > 1
				? `${entry.name} (${entry.phone})`
				: entry.name,
	}));
}

export function formatDurationMinutes(minutes: number): string {
	const hours = Math.floor(minutes / 60);
	const remainingMinutes = minutes % 60;
	if (hours === 0) {
		return `${remainingMinutes} min`;
	}
	if (remainingMinutes === 0) {
		return `${hours} godz.`;
	}
	return `${hours} godz. ${remainingMinutes} min`;
}

export function parsePlnToMinor(value: string): number | null {
	const normalized = value.trim().replace(/\s+/g, '').replace(',', '.');
	if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
		return null;
	}
	const amount = Number(normalized);
	if (!Number.isFinite(amount) || amount <= 0) {
		return null;
	}
	return Math.round(amount * 100);
}

export function formatMinorToPlnInput(minor: number): string {
	const zl = minor / 100;
	return Number.isInteger(zl) ? String(zl) : zl.toFixed(2);
}

export function toLocalDateTimePickerValue(iso: string): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return '';
	}
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	const hours = String(date.getHours()).padStart(2, '0');
	const minutes = String(date.getMinutes()).padStart(2, '0');
	return `${year}-${month}-${day}T${hours}:${minutes}`;
}
