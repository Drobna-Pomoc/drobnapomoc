import type { FieldErrors, FieldValues } from 'react-hook-form';

export function getFirstFormError<TFieldValues extends FieldValues>(
	errors: FieldErrors<TFieldValues>,
	fieldOrder?: readonly (keyof TFieldValues & string)[]
): string | null {
	if (fieldOrder) {
		for (const key of fieldOrder) {
			const entry = errors[key];
			if (entry && typeof entry.message === 'string' && entry.message) {
				return entry.message;
			}
		}
	}
	for (const value of Object.values(errors)) {
		if (value && typeof value.message === 'string' && value.message) {
			return value.message;
		}
	}
	return null;
}
