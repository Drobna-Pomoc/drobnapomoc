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
